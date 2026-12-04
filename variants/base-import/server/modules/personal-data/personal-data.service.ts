import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DRIZZLE_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { and, count, desc, eq, gte, lt, ne } from 'drizzle-orm';
import {
  dailyReview,
  personalSyncConfig,
  personalSyncRun,
  trackedTodo,
  workRecord,
} from '@server/database/schema';
import {
  PERSONAL_TODO_DONE_STATUS,
  isPersonalSyncStatus,
  type PersonalDataOverview,
  type PersonalDataStats,
  type PersonalSyncRunItem,
  type PersonalSyncSummary,
  type PersonalSyncTrigger,
  type SyncPersonalDataResult,
} from '@shared/api.interface';
import { todayInBusinessTimeZone, weekStartInBusinessTimeZone } from './business-date';
import {
  PERSONAL_CONFIG_ID,
  REVIEW_LIMIT,
  SYNC_RUN_LIMIT,
  TRACKED_TODO_LIMIT,
  WORK_RECORD_LIMIT,
} from './personal-data.constants';
import {
  toDailyReviewItem,
  toIsoOrEmpty,
  toTrackedTodoItem,
  toWorkRecordItem,
} from './personal-data.mapper';
import { PersonalSyncService, type SyncCounts } from './personal-sync.service';

type SyncConfigRow = typeof personalSyncConfig.$inferSelect;

@Injectable()
export class PersonalDataService {
  private readonly logger = new Logger(PersonalDataService.name);

  constructor(
    @Inject(DRIZZLE_DATABASE) private readonly db: PostgresJsDatabase,
    private readonly syncService: PersonalSyncService
  ) {}

  async getConfig(): Promise<SyncConfigRow | null> {
    const rows = await this.db
      .select()
      .from(personalSyncConfig)
      .where(eq(personalSyncConfig.id, PERSONAL_CONFIG_ID))
      .limit(1);
    return rows[0] ?? null;
  }

  private async ensureOwnerConfig(userId: string): Promise<{ config: SyncConfigRow; ownerId: string }> {
    let config = await this.getConfig();
    if (!config) {
      await this.db
        .insert(personalSyncConfig)
        .values({
          id: PERSONAL_CONFIG_ID,
          baseToken: '',
          baseUrl: '',
          ownerUserId: userId,
          autoSync: true,
          updatedAt: new Date(),
          updatedBy: userId,
        })
        .onConflictDoNothing();
      config = await this.getConfig();
    } else if (!config.ownerUserId || (config.ownerUserId === 'huili_owner' && userId !== 'huili_owner')) {
      await this.db
        .update(personalSyncConfig)
        .set({ ownerUserId: userId, updatedAt: new Date(), updatedBy: userId })
        .where(eq(personalSyncConfig.id, PERSONAL_CONFIG_ID));
      config = await this.getConfig();
    }
    if (!config) {
      throw new NotFoundException('个人数据同步配置缺失');
    }
    const ownerId = config.ownerUserId || userId || 'huili_owner';
    return { config, ownerId };
  }

  async getOverview(userId: string): Promise<PersonalDataOverview> {
    let { config, ownerId } = await this.ensureOwnerConfig(userId);

    // 首次打开且尚未同步过数据时，自动执行首次多维表格拉取
    if (!config.lastSyncAt) {
      try {
        await this.syncService.run(ownerId, 'manual');
        const refreshed = await this.getConfig();
        if (refreshed) config = refreshed;
      } catch (err) {
        this.logger.warn(`首次自动同步多维表格失败: ${err instanceof Error ? err.message : String(err)}`);
        const refreshed = await this.getConfig();
        if (refreshed) config = refreshed;
      }
    }

    const sync = this.buildSummary(config, true);

    const [reviewRows, workRows, todoRows, runRows, stats] = await Promise.all([
      this.db
        .select()
        .from(dailyReview)
        .where(eq(dailyReview.ownerUserId, ownerId))
        .orderBy(desc(dailyReview.reviewDate))
        .limit(REVIEW_LIMIT),
      this.db
        .select()
        .from(workRecord)
        .where(eq(workRecord.ownerUserId, ownerId))
        .orderBy(desc(workRecord.recordDate), desc(workRecord.timeText))
        .limit(WORK_RECORD_LIMIT),
      this.db
        .select()
        .from(trackedTodo)
        .where(eq(trackedTodo.ownerUserId, ownerId))
        .orderBy(desc(trackedTodo.overdueDays))
        .limit(TRACKED_TODO_LIMIT),
      this.db
        .select()
        .from(personalSyncRun)
        .where(eq(personalSyncRun.ownerUserId, ownerId))
        .orderBy(desc(personalSyncRun.startedAt))
        .limit(SYNC_RUN_LIMIT),
      this.getStats(ownerId),
    ]);

    return {
      sync,
      stats,
      reviews: reviewRows.map(toDailyReviewItem),
      workRecords: workRows.map(toWorkRecordItem),
      todos: todoRows.map(toTrackedTodoItem),
      recentRuns: runRows.map((row) => this.toRunItem(row)),
    };
  }

  async bind(userId: string): Promise<SyncPersonalDataResult> {
    const { ownerId } = await this.ensureOwnerConfig(userId);
    const counts = await this.syncService.run(ownerId, 'manual');
    return this.buildSyncResult(ownerId, counts);
  }

  async manualSync(userId: string): Promise<SyncPersonalDataResult> {
    const { ownerId } = await this.ensureOwnerConfig(userId);
    const counts = await this.syncService.run(ownerId, 'manual');
    return this.buildSyncResult(ownerId, counts);
  }

  async setAutoSync(userId: string, enabled: boolean): Promise<PersonalSyncSummary> {
    const { ownerId } = await this.ensureOwnerConfig(userId);
    const rows = await this.db
      .update(personalSyncConfig)
      .set({ autoSync: enabled, updatedAt: new Date(), updatedBy: ownerId })
      .where(eq(personalSyncConfig.id, PERSONAL_CONFIG_ID))
      .returning({ id: personalSyncConfig.id });
    if (rows.length === 0) {
      throw new NotFoundException('个人数据同步配置缺失');
    }
    const config = await this.getConfig();
    return this.buildSummary(config, true);
  }

  async runScheduledSync(): Promise<void> {
    const config = await this.getConfig();
    if (!config?.ownerUserId) {
      this.logger.log('个人数据尚未绑定，跳过定时同步');
      return;
    }
    if (!config.autoSync) {
      this.logger.log('自动同步已关闭，跳过定时同步');
      return;
    }
    await this.syncService.run(config.ownerUserId, 'cron');
  }

  private async getStats(userId: string): Promise<PersonalDataStats> {
    const today = todayInBusinessTimeZone();
    const weekStart = weekStartInBusinessTimeZone();
    const [reviewCountRow, openTodoRow, overdueRow, weekWorkRow] = await Promise.all([
      this.db
        .select({ value: count() })
        .from(dailyReview)
        .where(eq(dailyReview.ownerUserId, userId)),
      this.db
        .select({ value: count() })
        .from(trackedTodo)
        .where(
          and(
            eq(trackedTodo.ownerUserId, userId),
            ne(trackedTodo.status, PERSONAL_TODO_DONE_STATUS)
          )
        ),
      this.db
        .select({ value: count() })
        .from(trackedTodo)
        .where(
          and(
            eq(trackedTodo.ownerUserId, userId),
            ne(trackedTodo.status, PERSONAL_TODO_DONE_STATUS),
            lt(trackedTodo.dueDate, today)
          )
        ),
      this.db
        .select({ value: count() })
        .from(workRecord)
        .where(
          and(
            eq(workRecord.ownerUserId, userId),
            gte(workRecord.recordDate, weekStart)
          )
        ),
    ]);

    return {
      reviewDays: Number(reviewCountRow[0]?.value ?? 0),
      openTodos: Number(openTodoRow[0]?.value ?? 0),
      overdueTodos: Number(overdueRow[0]?.value ?? 0),
      weekWorkRecords: Number(weekWorkRow[0]?.value ?? 0),
    };
  }

  private async buildSyncResult(
    userId: string,
    counts: SyncCounts
  ): Promise<SyncPersonalDataResult> {
    const [config, stats] = await Promise.all([this.getConfig(), this.getStats(userId)]);
    return {
      sync: this.buildSummary(config, true),
      stats,
      result: counts,
    };
  }

  private buildSummary(
    config: SyncConfigRow | null,
    boundToMe: boolean
  ): PersonalSyncSummary {
    const status =
      config?.lastSyncStatus && isPersonalSyncStatus(config.lastSyncStatus)
        ? config.lastSyncStatus
        : 'idle';
    const trigger: PersonalSyncTrigger | '' =
      config?.lastSyncTrigger === 'manual' || config?.lastSyncTrigger === 'cron'
        ? config.lastSyncTrigger
        : '';
    return {
      bound: Boolean(config?.ownerUserId),
      boundToMe,
      autoSync: config?.autoSync ?? true,
      lastSyncAt: toIsoOrEmpty(config?.lastSyncAt ?? null),
      lastSyncStatus: status,
      lastSyncMessage: config?.lastSyncMessage ?? '',
      lastSyncTrigger: trigger,
    };
  }

  private toRunItem(row: typeof personalSyncRun.$inferSelect): PersonalSyncRunItem {
    return {
      id: row.id,
      triggerType: row.triggerType === 'cron' ? 'cron' : 'manual',
      status: isPersonalSyncStatus(row.status) ? row.status : 'failed',
      reviewCount: row.reviewCount,
      workCount: row.workCount,
      todoCount: row.todoCount,
      message: row.message ?? '',
      startedAt: row.startedAt.toISOString(),
      finishedAt: toIsoOrEmpty(row.finishedAt),
    };
  }
}
