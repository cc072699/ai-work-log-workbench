import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DRIZZLE_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { eq, and, gte, lt, ilike, desc, count, sql } from 'drizzle-orm';
import { workLog } from '@server/database/schema';
import type {
  WorkLog,
  WorkLogStatus,
  WorkLogPriority,
  WorkLogListResponse,
  DailyOverview,
  AnalysisReport,
  StatusDistributionItem,
  PriorityDistributionItem,
} from '@shared/api.interface';
import {
  WORK_LOG_STATUSES,
  WORK_LOG_PRIORITIES,
  WORK_LOG_STATUS_LABELS,
  WORK_LOG_PRIORITY_LABELS,
} from '@shared/api.interface';
import type {
  CreateWorkLogDto,
  UpdateWorkLogDto,
  WorkLogListQueryDto,
} from './dto/work-log.dto';

type WorkLogRow = typeof workLog.$inferSelect;

function rowToWorkLog(row: WorkLogRow): WorkLog {
  return {
    id: row.id,
    title: row.title,
    workDate: row.workDate.toISOString(),
    status: row.status as WorkLogStatus,
    priority: row.priority as WorkLogPriority,
    durationHours: Number(row.durationHours),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function getDayRange(dateStr: string): { start: Date; end: Date } {
  // dateStr format: YYYY-MM-DD, treat as Asia/Shanghai day boundary
  const start = new Date(`${dateStr}T00:00:00+08:00`);
  const end = new Date(`${dateStr}T00:00:00+08:00`);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

function getTodayStr(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00+08:00`);
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

@Injectable()
export class WorkLogService {
  constructor(
    @Inject(DRIZZLE_DATABASE) private readonly db: PostgresJsDatabase,
  ) {}

  async getList(query: WorkLogListQueryDto): Promise<WorkLogListResponse> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const offset = (page - 1) * pageSize;

    const conditions = this.buildConditions(query);

    const baseQuery =
      conditions.length > 0
        ? this.db.select().from(workLog).where(and(...conditions))
        : this.db.select().from(workLog);

    const [rows, totalResult] = await Promise.all([
      baseQuery
        .orderBy(desc(workLog.workDate), desc(workLog.createdAt))
        .limit(pageSize)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(workLog)
        .where(conditions.length > 0 ? and(...conditions) : undefined),
    ]);

    return {
      items: rows.map((row: WorkLogRow) => rowToWorkLog(row)),
      total: Number(totalResult[0]?.count ?? 0),
      page,
      pageSize,
    };
  }

  async getById(id: string): Promise<WorkLog> {
    const rows: WorkLogRow[] = await this.db
      .select()
      .from(workLog)
      .where(eq(workLog.id, id));
    if (rows.length === 0) {
      throw new NotFoundException('工作日志不存在');
    }
    return rowToWorkLog(rows[0]);
  }

  async create(dto: CreateWorkLogDto, userId: string): Promise<WorkLog> {
    const rows: WorkLogRow[] = await this.db
      .insert(workLog)
      .values({
        title: dto.title,
        workDate: new Date(dto.workDate),
        status: dto.status,
        priority: dto.priority,
        durationHours: String(dto.durationHours),
      })
      .returning();
    return rowToWorkLog(rows[0]);
  }

  async update(id: string, dto: UpdateWorkLogDto, userId: string): Promise<WorkLog> {
    const patch: Partial<typeof workLog.$inferInsert> = {};
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.workDate !== undefined) patch.workDate = new Date(dto.workDate);
    if (dto.status !== undefined) patch.status = dto.status;
    if (dto.priority !== undefined) patch.priority = dto.priority;
    if (dto.durationHours !== undefined)
      patch.durationHours = String(dto.durationHours);

    if (Object.keys(patch).length === 0) {
      return this.getById(id);
    }

    patch.updatedAt = new Date();

    const updated: WorkLogRow[] = await this.db
      .update(workLog)
      .set(patch)
      .where(eq(workLog.id, id))
      .returning();

    if (updated.length === 0) {
      throw new NotFoundException('工作日志不存在');
    }
    return rowToWorkLog(updated[0]);
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.db
      .delete(workLog)
      .where(eq(workLog.id, id))
      .returning({ id: workLog.id });
    if (deleted.length === 0) {
      throw new NotFoundException('工作日志不存在');
    }
  }

  async getDailyOverview(dateStr?: string): Promise<DailyOverview> {
    const date = dateStr ?? getTodayStr();
    const { start, end } = getDayRange(date);
    const startIso = start.toISOString();
    const endIso = end.toISOString();

    const result = await this.db.execute(sql<{
      total_count: string;
      completed_count: string;
      in_progress_count: string;
      not_started_count: string;
      total_duration: string | null;
      avg_duration: string | null;
      high_priority_count: string;
      high_priority_pending_count: string;
    }>`
      SELECT
        COUNT(*) AS total_count,
        COUNT(*) FILTER (WHERE ${workLog.status} = 'completed') AS completed_count,
        COUNT(*) FILTER (WHERE ${workLog.status} = 'in_progress') AS in_progress_count,
        COUNT(*) FILTER (WHERE ${workLog.status} = 'not_started') AS not_started_count,
        SUM(${workLog.durationHours}::numeric) AS total_duration,
        AVG(${workLog.durationHours}::numeric) AS avg_duration,
        COUNT(*) FILTER (WHERE ${workLog.priority} = 'high') AS high_priority_count,
        COUNT(*) FILTER (WHERE ${workLog.priority} = 'high' AND ${workLog.status} IN ('not_started', 'in_progress')) AS high_priority_pending_count
      FROM ${workLog}
      WHERE ${workLog.workDate} >= ${startIso}::timestamptz
        AND ${workLog.workDate} < ${endIso}::timestamptz
    `);

    const row = result[0] ?? {
      total_count: '0',
      completed_count: '0',
      in_progress_count: '0',
      not_started_count: '0',
      total_duration: null,
      avg_duration: null,
      high_priority_count: '0',
      high_priority_pending_count: '0',
    };

    return {
      date,
      totalCount: Number(row.total_count),
      completedCount: Number(row.completed_count),
      inProgressCount: Number(row.in_progress_count),
      notStartedCount: Number(row.not_started_count),
      totalDuration: Number(row.total_duration ?? 0),
      avgDuration: Number(row.avg_duration ?? 0),
      highPriorityCount: Number(row.high_priority_count),
      highPriorityPendingCount: Number(row.high_priority_pending_count),
    };
  }

  async getAnalysisReport(
    dateFrom?: string,
    dateTo?: string,
  ): Promise<AnalysisReport> {
    const endDate = dateTo ?? getTodayStr();
    const startDate = dateFrom ?? addDays(endDate, -29);
    const { start: rangeStart, end: rangeEnd } = getDayRange(startDate);
    const endDayEnd = getDayRange(endDate).end;
    const rangeEndIso = endDayEnd.toISOString();
    const rangeStartIso = rangeStart.toISOString();

    // 用更晚的那个作为 rangeEnd（保证 dateFrom<=dateTo 时区间是 [startDate, endDate+1天)）
    const actualEnd = rangeEnd > endDayEnd ? rangeEnd : endDayEnd;
    const actualEndIso = actualEnd.toISOString();

    const [statusRows, priorityRows, summaryRows, keyRecordsRows, pendingRows] =
      await Promise.all([
        this.db.execute(sql<{ status: string; count: string }>`
          SELECT ${workLog.status} AS status, COUNT(*) AS count
          FROM ${workLog}
          WHERE ${workLog.workDate} >= ${rangeStartIso}::timestamptz
            AND ${workLog.workDate} < ${actualEndIso}::timestamptz
          GROUP BY ${workLog.status}
        `),
        this.db.execute(sql<{ priority: string; count: string }>`
          SELECT ${workLog.priority} AS priority, COUNT(*) AS count
          FROM ${workLog}
          WHERE ${workLog.workDate} >= ${rangeStartIso}::timestamptz
            AND ${workLog.workDate} < ${actualEndIso}::timestamptz
          GROUP BY ${workLog.priority}
        `),
        this.db.execute(sql<{
          total_records: string;
          total_duration: string | null;
          avg_duration: string | null;
        }>`
          SELECT
            COUNT(*) AS total_records,
            SUM(${workLog.durationHours}::numeric) AS total_duration,
            AVG(${workLog.durationHours}::numeric) AS avg_duration
          FROM ${workLog}
          WHERE ${workLog.workDate} >= ${rangeStartIso}::timestamptz
            AND ${workLog.workDate} < ${actualEndIso}::timestamptz
        `),
        this.db
          .select()
          .from(workLog)
          .where(
            and(
              gte(workLog.workDate, rangeStart),
              lt(workLog.workDate, actualEnd),
              eq(workLog.priority, 'high'),
            ),
          )
          .orderBy(desc(workLog.workDate), desc(workLog.createdAt))
          .limit(10),
        this.db
          .select()
          .from(workLog)
          .where(
            and(
              gte(workLog.workDate, rangeStart),
              lt(workLog.workDate, actualEnd),
              sql`${workLog.status} IN ('not_started', 'in_progress')`,
            ),
          )
          .orderBy(desc(workLog.workDate), desc(workLog.createdAt))
          .limit(10),
      ]);

    const summary = summaryRows[0] ?? {
      total_records: '0',
      total_duration: null,
      avg_duration: null,
    };
    const totalRecords = Number(summary.total_records);

    const statusDistribution: StatusDistributionItem[] =
      WORK_LOG_STATUSES.map((s: WorkLogStatus) => {
        const found = statusRows.find(
          (r: { status: string; count: string }) => r.status === s,
        );
        const cnt = found ? Number(found.count) : 0;
        return {
          status: s,
          label: WORK_LOG_STATUS_LABELS[s],
          count: cnt,
          percentage: totalRecords > 0 ? (cnt / totalRecords) * 100 : 0,
        };
      });

    const priorityDistribution: PriorityDistributionItem[] =
      WORK_LOG_PRIORITIES.map((p: WorkLogPriority) => {
        const found = priorityRows.find(
          (r: { priority: string; count: string }) => r.priority === p,
        );
        const cnt = found ? Number(found.count) : 0;
        return {
          priority: p,
          label: WORK_LOG_PRIORITY_LABELS[p],
          count: cnt,
          percentage: totalRecords > 0 ? (cnt / totalRecords) * 100 : 0,
        };
      });

    return {
      dateRange: `${startDate} ~ ${endDate}`,
      totalRecords,
      statusDistribution,
      priorityDistribution,
      totalDuration: Number(summary.total_duration ?? 0),
      avgDuration: Number(summary.avg_duration ?? 0),
      keyRecords: keyRecordsRows.map((row: WorkLogRow) => rowToWorkLog(row)),
      pendingItems: pendingRows.map((row: WorkLogRow) => rowToWorkLog(row)),
      generatedAt: new Date().toISOString(),
    };
  }

  private buildConditions(query: WorkLogListQueryDto) {
    const conditions = [];
    if (query.status) {
      conditions.push(eq(workLog.status, query.status));
    }
    if (query.priority) {
      conditions.push(eq(workLog.priority, query.priority));
    }
    if (query.keyword) {
      conditions.push(ilike(workLog.title, `%${query.keyword}%`));
    }
    if (query.dateFrom) {
      conditions.push(gte(workLog.workDate, new Date(query.dateFrom)));
    }
    if (query.dateTo) {
      const end = new Date(query.dateTo);
      end.setDate(end.getDate() + 1);
      conditions.push(lt(workLog.workDate, end));
    }
    return conditions;
  }
}
