import { Inject, Injectable } from '@nestjs/common';
import {
  CapabilityService,
  DRIZZLE_DATABASE,
  type PostgresJsDatabase,
} from '@lark-apaas/fullstack-nestjs-core';
import type { Response } from 'express';
import { desc, and, gte, lt } from 'drizzle-orm';
import { workLog } from '@server/database/schema';
import {
  WORK_LOG_STATUS_LABELS,
  WORK_LOG_PRIORITY_LABELS,
} from '@shared/api.interface';
import type {
  WorkLogStatus,
  WorkLogPriority,
} from '@shared/api.interface';

const PLUGIN_INSTANCE_ID = 'huili_smart_workbench_ai_assistant_1';
const ACTION_KEY = 'textGenerate';
const MAX_RECORDS = 200;

type WorkLogRow = typeof workLog.$inferSelect;

function getDayRange(dateStr: string): { start: Date; end: Date } {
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
export class AiAssistantService {
  constructor(
    @Inject(DRIZZLE_DATABASE) private readonly db: PostgresJsDatabase,
    @Inject(CapabilityService)
    private readonly capabilityService: CapabilityService,
  ) {}

  async chat(message: string, res: Response): Promise<void> {
    try {
      const workLogData = await this.fetchWorkLogData();
      const workLogJson = this.formatWorkLogData(workLogData);

      const stream = this.capabilityService
        .load(PLUGIN_INSTANCE_ID)
        .callStream(ACTION_KEY, {
          scene_type: 'ai_assistant',
          user_question: message,
          workbench_context: '汇黎智能工作台 - 个人工作日志助手',
          work_log_data: workLogJson,
          additional_requirements: '',
        });

      await this.streamResponse(stream, res);
    } catch (error: unknown) {
      this.writeError(res, error);
      res.end();
    }
  }

  async generateReport(
    dateFrom: string | undefined,
    dateTo: string | undefined,
    res: Response,
  ): Promise<void> {
    try {
      const workLogData = await this.fetchWorkLogData(dateFrom, dateTo);
      const workLogJson = this.formatWorkLogData(workLogData);

      const rangeLabel = this.getRangeLabel(dateFrom, dateTo);
      const additionalReq =
        `请基于以下工作日志数据，生成一份专业的工作分析报告。` +
        `时间范围：${rangeLabel}。` +
        `报告应包含：整体概览、状态分布分析、优先级分析、时间投入分析、` +
        `重点工作回顾、待办事项梳理、改进建议等内容。` +
        `请用清晰的结构和流畅的中文表达。`;

      const stream = this.capabilityService
        .load(PLUGIN_INSTANCE_ID)
        .callStream(ACTION_KEY, {
          scene_type: 'report_generation',
          user_question: '生成工作分析报告',
          workbench_context: '汇黎智能工作台 - 工作分析报告生成',
          work_log_data: workLogJson,
          additional_requirements: additionalReq,
        });

      await this.streamResponse(stream, res);
    } catch (error: unknown) {
      this.writeError(res, error);
      res.end();
    }
  }

  private async fetchWorkLogData(
    dateFrom?: string,
    dateTo?: string,
  ): Promise<WorkLogRow[]> {
    if (dateFrom && dateTo) {
      const { start } = getDayRange(dateFrom);
      const { end } = getDayRange(dateTo);
      return this.db
        .select()
        .from(workLog)
        .where(and(gte(workLog.workDate, start), lt(workLog.workDate, end)))
        .orderBy(desc(workLog.workDate), desc(workLog.createdAt))
        .limit(MAX_RECORDS);
    }

    return this.db
      .select()
      .from(workLog)
      .orderBy(desc(workLog.workDate), desc(workLog.createdAt))
      .limit(MAX_RECORDS);
  }

  private formatWorkLogData(rows: WorkLogRow[]): string {
    const items = rows.map((row: WorkLogRow) => ({
      title: row.title,
      date: this.formatDate(row.workDate),
      status: WORK_LOG_STATUS_LABELS[row.status as WorkLogStatus] ?? row.status,
      priority:
        WORK_LOG_PRIORITY_LABELS[row.priority as WorkLogPriority] ??
        row.priority,
      durationHours: Number(row.durationHours),
    }));

    return JSON.stringify(items, null, 2);
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private getRangeLabel(
    dateFrom: string | undefined,
    dateTo: string | undefined,
  ): string {
    const end = dateTo ?? getTodayStr();
    const start = dateFrom ?? addDays(end, -29);
    return `${start} 至 ${end}`;
  }

  private async streamResponse(
    stream: AsyncIterable<unknown>,
    res: Response,
  ): Promise<void> {
    res.setHeader('Content-Type', 'application/x-ndjson');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
      for await (const chunk of stream) {
        const content = this.extractContent(chunk);
        if (content) {
          res.write(JSON.stringify({ content }) + '\n');
        }
      }
      res.write(JSON.stringify({ done: true }) + '\n');
    } catch (error: unknown) {
      this.writeError(res, error);
    } finally {
      res.end();
    }
  }

  private extractContent(chunk: unknown): string {
    if (
      chunk &&
      typeof chunk === 'object' &&
      'content' in chunk &&
      typeof (chunk as { content: unknown }).content === 'string'
    ) {
      return (chunk as { content: string }).content;
    }
    return '';
  }

  private writeError(res: Response, error: unknown): void {
    const message =
      error instanceof Error ? error.message : '未知错误';
    try {
      res.write(JSON.stringify({ error: message }) + '\n');
    } catch {
      // connection may already be closed
    }
  }
}
