import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  CapabilityService,
  DRIZZLE_DATABASE,
  type CapabilityExecutor,
  type PostgresJsDatabase,
} from '@lark-apaas/fullstack-nestjs-core';
import { eq } from 'drizzle-orm';
import {
  dailyReview,
  personalSyncConfig,
  personalSyncRun,
  trackedTodo,
  workRecord,
} from '@server/database/schema';
import type { PersonalSyncTrigger } from '@shared/api.interface';
import {
  CAPABILITY_DAILY_REVIEW,
  CAPABILITY_TRACKED_TODO,
  CAPABILITY_WORK_RECORD,
  DAILY_REVIEW_FIELDS,
  PERSONAL_CONFIG_ID,
  SYNC_MAX_PAGES,
  SYNC_PAGE_SIZE,
  TRACKED_TODO_FIELDS,
  WORK_RECORD_FIELDS,
} from './personal-data.constants';
import {
  buildAutoAnalysisReportFromRecords,
  isStructuredDailyReviewRecord,
  mapDailyReviewRow,
  mapTrackedTodoRow,
  mapWorkRecordRow,
  parseSearchRecords,
  type BitableRecordItem,
} from './personal-data.mapper';

export interface SyncCounts {
  reviewCount: number;
  workCount: number;
  todoCount: number;
}

@Injectable()
export class PersonalSyncService {
  private readonly logger = new Logger(PersonalSyncService.name);
  private readonly executors = new Map<string, CapabilityExecutor>();

  constructor(
    @Inject(DRIZZLE_DATABASE) private readonly db: PostgresJsDatabase,
    @Inject(CapabilityService) private readonly capabilityService: CapabilityService
  ) {}

  async run(ownerUserId: string, trigger: PersonalSyncTrigger): Promise<SyncCounts> {
    const [runRow] = await this.db
      .insert(personalSyncRun)
      .values({ ownerUserId, triggerType: trigger, status: 'running' })
      .returning({ id: personalSyncRun.id });
    const runId: string | undefined = runRow?.id;

    try {
      const [reviewSource, workSource, todoSource] = await Promise.all([
        this.fetchAllSafe(CAPABILITY_DAILY_REVIEW, DAILY_REVIEW_FIELDS, true),
        this.fetchAllSafe(CAPABILITY_WORK_RECORD, WORK_RECORD_FIELDS, false),
        this.fetchAllSafe(CAPABILITY_TRACKED_TODO, TRACKED_TODO_FIELDS, false),
      ]);

      const hasStructuredReviews = reviewSource.some((item) =>
        isStructuredDailyReviewRecord(item.record)
      );

      let reviewRows = reviewSource.map((item: BitableRecordItem) =>
        mapDailyReviewRow(item, ownerUserId)
      );
      let workRows = workSource.map((item: BitableRecordItem) =>
        mapWorkRecordRow(item, ownerUserId)
      );
      const todoRows = todoSource.map((item: BitableRecordItem) =>
        mapTrackedTodoRow(item, ownerUserId)
      );

      // 若客户绑定的是任意性质的通用多维表格（非「每日复盘」固定字段表），
      // 自动将该表全量记录纳入数据明细，并自动聚合生成一篇「多维表格数据分析报告」
      if (!hasStructuredReviews && reviewSource.length > 0) {
        const autoReport = buildAutoAnalysisReportFromRecords(reviewSource, ownerUserId);
        if (workRows.length === 0) {
          workRows = reviewSource.map((item: BitableRecordItem) =>
            mapWorkRecordRow(item, ownerUserId)
          );
        }
        if (autoReport) {
          reviewRows = [autoReport, ...reviewRows];
        }
      } else if (reviewRows.length === 0 && (workSource.length > 0 || todoSource.length > 0)) {
        const combined = [...workSource, ...todoSource];
        const autoReport = buildAutoAnalysisReportFromRecords(combined, ownerUserId);
        if (autoReport) {
          reviewRows = [autoReport];
        }
      }

      await this.db.transaction(async (tx) => {
        await tx.delete(dailyReview).where(eq(dailyReview.ownerUserId, ownerUserId));
        if (reviewRows.length > 0) {
          await tx.insert(dailyReview).values(reviewRows);
        }
        await tx.delete(workRecord).where(eq(workRecord.ownerUserId, ownerUserId));
        if (workRows.length > 0) {
          await tx.insert(workRecord).values(workRows);
        }
        await tx.delete(trackedTodo).where(eq(trackedTodo.ownerUserId, ownerUserId));
        if (todoRows.length > 0) {
          await tx.insert(trackedTodo).values(todoRows);
        }
      });

      const counts: SyncCounts = {
        reviewCount: reviewRows.length,
        workCount: workRows.length,
        todoCount: todoRows.length,
      };

      if (runId) {
        await this.finishRun(runId, {
          status: 'success',
          ...counts,
          message: '',
          finishedAt: new Date(),
          updatedAt: new Date(),
          updatedBy: ownerUserId,
        });
      }

      await this.updateConfig({
        lastSyncAt: new Date(),
        lastSyncStatus: 'success',
        lastSyncMessage: '',
        lastSyncTrigger: trigger,
        updatedAt: new Date(),
        updatedBy: ownerUserId,
      });

      this.logger.log(
        `多维表格数据同步完成 owner=${ownerUserId} trigger=${trigger} reviews=${counts.reviewCount} works=${counts.workCount} todos=${counts.todoCount}`
      );
      return counts;
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误';
      this.logger.error(`多维表格数据同步失败 owner=${ownerUserId} trigger=${trigger}: ${message}`);

      if (runId) {
        await this.finishRun(runId, {
          status: 'failed',
          message,
          finishedAt: new Date(),
          updatedAt: new Date(),
          updatedBy: ownerUserId,
        });
      }
      await this.updateConfig({
        lastSyncStatus: 'failed',
        lastSyncMessage: message,
        lastSyncTrigger: trigger,
        updatedAt: new Date(),
        updatedBy: ownerUserId,
      });

      throw error;
    }
  }

  private getExecutor(capabilityId: string): CapabilityExecutor {
    const cached = this.executors.get(capabilityId);
    if (cached) {
      return cached;
    }
    const executor = this.capabilityService.load(capabilityId);
    this.executors.set(capabilityId, executor);
    return executor;
  }

  /**
   * 通用多维表格拉取：优先不传固定 fieldNames 以拉取任意表结构的全量字段；
   * 若只绑定了主表、未配置附属子表（required=false），则优雅降级返回空数组，不阻断整体同步。
   */
  private async fetchAllSafe(
    capabilityId: string,
    fallbackFieldNames: string[],
    required: boolean
  ): Promise<BitableRecordItem[]> {
    try {
      return await this.fetchAll(capabilityId, undefined);
    } catch (firstErr) {
      try {
        return await this.fetchAll(capabilityId, fallbackFieldNames);
      } catch (secondErr) {
        if (!required) {
          this.logger.warn(
            `可选多维表格数据源 ${capabilityId} 未绑定或结构不同，已跳过: ${
              secondErr instanceof Error ? secondErr.message : String(secondErr)
            }`
          );
          return [];
        }
        throw firstErr;
      }
    }
  }

  private async fetchAll(
    capabilityId: string,
    fieldNames?: string[]
  ): Promise<BitableRecordItem[]> {
    const executor = this.getExecutor(capabilityId);
    const collected: BitableRecordItem[] = [];
    let pageToken = '';

    for (let page = 0; page < SYNC_MAX_PAGES; page += 1) {
      const input: Record<string, unknown> = {
        pageSize: SYNC_PAGE_SIZE,
      };
      if (fieldNames && fieldNames.length > 0) {
        input.fieldNames = fieldNames;
      }
      if (pageToken) {
        input.pageToken = pageToken;
      }
      const raw = await executor.call('searchRecords', input);
      const parsed = parseSearchRecords(raw);
      collected.push(...parsed.records);
      if (!parsed.hasMore || !parsed.pageToken) {
        break;
      }
      pageToken = parsed.pageToken;
    }

    return collected;
  }

  private async finishRun(
    runId: string,
    patch: Partial<typeof personalSyncRun.$inferInsert>
  ): Promise<void> {
    const rows = await this.db
      .update(personalSyncRun)
      .set(patch)
      .where(eq(personalSyncRun.id, runId))
      .returning({ id: personalSyncRun.id });
    if (rows.length === 0) {
      this.logger.warn(`同步运行记录 ${runId} 未更新`);
    }
  }

  private async updateConfig(
    patch: Partial<typeof personalSyncConfig.$inferInsert>
  ): Promise<void> {
    const rows = await this.db
      .update(personalSyncConfig)
      .set(patch)
      .where(eq(personalSyncConfig.id, PERSONAL_CONFIG_ID))
      .returning({ id: personalSyncConfig.id });
    if (rows.length === 0) {
      this.logger.warn('同步配置行不存在，状态未写入');
    }
  }
}
