import React from 'react';
import { CalendarClock, RefreshCw } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { Switch } from '@client/src/components/ui/switch';
import {
  PERSONAL_SYNC_STATUS_LABELS,
  type PersonalSyncRunItem,
  type PersonalSyncSummary,
} from '@shared/api.interface';
import { formatDateTime } from './format';

interface SyncHeaderProps {
  summary: PersonalSyncSummary;
  lastRun: PersonalSyncRunItem | null;
  syncing: boolean;
  togglingAutoSync: boolean;
  syncError: string;
  onSync: () => void;
  onToggleAutoSync: (enabled: boolean) => void;
}

const STATUS_DOT_CLASS: Record<string, string> = {
  success: 'bg-status-done',
  failed: 'bg-status-overdue',
  running: 'bg-status-warning',
  idle: 'bg-stone-300',
};

export const SyncHeader: React.FC<SyncHeaderProps> = ({
  summary,
  lastRun,
  syncing,
  togglingAutoSync,
  syncError,
  onSync,
  onToggleAutoSync,
}) => {
  const lastSyncText = summary.lastSyncAt
    ? formatDateTime(summary.lastSyncAt)
    : '尚未同步';
  const lastRunText = lastRun
    ? `${lastRun.reviewCount} 篇复盘 · ${lastRun.workCount} 条记录 · ${lastRun.todoCount} 项待办`
    : '';

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 space-y-1.5">
          <h2 className="text-lg font-semibold text-stone-900">多维表格分析报告与数据同步</h2>
          <p className="text-[13px] leading-relaxed text-stone-600">
            自动识别并解析你绑定的飞书多维表格（支持任意表结构与字段），每天 07:00 自动更新，也可随时点击右侧「立即同步」手动刷新。
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASS[summary.lastSyncStatus] ?? 'bg-stone-300'}`}
                aria-hidden
              />
              {PERSONAL_SYNC_STATUS_LABELS[summary.lastSyncStatus]} · {lastSyncText}
            </span>
            {lastRunText && <span>最近一次：{lastRunText}</span>}
          </div>
          {summary.lastSyncStatus === 'failed' && summary.lastSyncMessage && (
            <p className="text-[11px] text-status-overdue">{summary.lastSyncMessage}</p>
          )}
          {syncError && <p className="text-[11px] text-status-overdue">{syncError}</p>}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[11px] text-stone-500">
            <Switch
              checked={summary.autoSync}
              disabled={togglingAutoSync}
              onCheckedChange={onToggleAutoSync}
              aria-label="每天自动同步"
            />
            自动同步
          </label>
          <Button
            type="button"
            size="sm"
            onClick={onSync}
            disabled={syncing}
            className="cursor-pointer bg-stone-900 text-white hover:bg-stone-800"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? '同步中…' : '立即同步'}
          </Button>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-1.5 border-t border-stone-100 pt-3 text-[11px] text-stone-400">
        <CalendarClock className="h-3.5 w-3.5" />
        定时同步在应用发布后的线上版本按每天 07:00 执行，预览时可用「立即同步」。
      </div>
    </section>
  );
};
