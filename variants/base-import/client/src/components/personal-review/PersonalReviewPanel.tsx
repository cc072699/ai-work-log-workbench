import React, { useState } from 'react';
import { AlertCircle, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import type { PersonalDataStats } from '@shared/api.interface';
import {
  useBindPersonalData,
  usePersonalDataOverview,
  useSetAutoSync,
  useSyncPersonalData,
} from '@client/src/api/personal-data';
import { PersonalReviewSkeleton } from './PersonalReviewSkeleton';
import { ReviewTimeline } from './ReviewTimeline';
import { SyncHeader } from './SyncHeader';
import { TrackedTodoList } from './TrackedTodoList';
import { WorkRecordList } from './WorkRecordList';

type TabId = 'reviews' | 'works' | 'todos';

const TAB_LABELS: Record<TabId, string> = {
  reviews: '分析报告 · 复盘',
  works: '数据明细 · 记录',
  todos: '待办跟踪',
};

interface StatsRowProps {
  stats: PersonalDataStats;
}

const StatsRow: React.FC<StatsRowProps> = ({ stats }) => {
  const items = [
    { label: '已复盘', value: stats.reviewDays, unit: '天', alert: false },
    { label: '未完成待办', value: stats.openTodos, unit: '项', alert: false },
    { label: '逾期待办', value: stats.overdueTodos, unit: '项', alert: stats.overdueTodos > 0 },
    { label: '本周工作记录', value: stats.weekWorkRecords, unit: '条', alert: false },
  ];
  return (
    <div data-ai-section-type="card-stat" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-2xl border border-stone-200/90 bg-white p-4 transition-colors hover:border-stone-300"
        >
          <div className="text-[11px] text-stone-500">{item.label}</div>
          <div className="mt-1 flex items-baseline gap-1">
            <span
              className={`tnum text-2xl font-semibold ${
                item.alert ? 'text-status-overdue' : 'text-stone-900'
              }`}
            >
              {item.value}
            </span>
            <span className="text-[11px] text-stone-400">{item.unit}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

interface NoticeCardProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  pending?: boolean;
  error?: string;
}

const NoticeCard: React.FC<NoticeCardProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  pending = false,
  error = '',
}) => {
  return (
    <section className="rise rounded-2xl border border-stone-200/90 bg-white p-6">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-100">
          <ArrowUpRight className="h-4 w-4 text-stone-500" />
        </div>
        <div className="min-w-0 space-y-2">
          <h2 className="text-base font-semibold text-stone-900">{title}</h2>
          <p className="text-[13px] leading-relaxed text-stone-600">{description}</p>
          <p className="inline-flex items-center gap-1 text-[11px] text-stone-400">
            <ShieldCheck className="h-3.5 w-3.5 text-status-done" />
            仅绑定人可见，其他同事进入看不到这份数据
          </p>
          {error && <p className="text-[11px] text-status-overdue">{error}</p>}
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              disabled={pending}
              className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? '正在绑定并同步…' : actionLabel}
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

export const PersonalReviewPanel: React.FC = () => {
  const [tab, setTab] = useState<TabId>('reviews');
  const overviewQuery = usePersonalDataOverview();
  const bindMutation = useBindPersonalData();
  const syncMutation = useSyncPersonalData();
  const autoSyncMutation = useSetAutoSync();

  if (overviewQuery.isLoading) {
    return <PersonalReviewSkeleton />;
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center">
        <AlertCircle className="mx-auto h-6 w-6 text-status-overdue" />
        <p className="mt-2 text-sm font-medium text-stone-900">个人数据加载失败</p>
        <p className="mt-1 text-[12px] text-stone-500">
          {getApiErrorMessage(overviewQuery.error, '请稍后重试')}
        </p>
        <button
          type="button"
          onClick={() => overviewQuery.refetch()}
          className="mt-3 cursor-pointer rounded-lg border border-stone-300 px-3 py-1.5 text-[12px] text-stone-700 hover:border-stone-400"
        >
          重新加载
        </button>
      </div>
    );
  }

  const { sync, stats, reviews, workRecords, todos, recentRuns } = overviewQuery.data;

  if (!sync.bound) {
    return (
      <NoticeCard
        title="同步你绑定的多维表格数据"
        description="支持绑定任意结构的飞书多维表格，自动解析表内字段并生成分析报告与数据明细，每天 07:00 自动更新，也支持随时手动同步。"
        actionLabel="立即同步多维表格数据"
        onAction={() => bindMutation.mutate()}
        pending={bindMutation.isPending}
        error={
          bindMutation.isError
            ? getApiErrorMessage(bindMutation.error, '绑定失败，请稍后重试')
            : ''
        }
      />
    );
  }

  if (!sync.boundToMe) {
    return (
      <NoticeCard
        title="这份数据属于其他成员"
        description="个人复盘数据只对绑定人生效。如果你想查看自己的数据，请先用本人账号完成绑定。"
      />
    );
  }

  const counts: Record<TabId, number> = {
    reviews: reviews.length,
    works: workRecords.length,
    todos: todos.length,
  };

  return (
    <div className="space-y-5">
      <SyncHeader
        summary={sync}
        lastRun={recentRuns[0] ?? null}
        syncing={syncMutation.isPending}
        togglingAutoSync={autoSyncMutation.isPending}
        syncError={
          syncMutation.isError
            ? getApiErrorMessage(syncMutation.error, '同步失败，请稍后重试')
            : autoSyncMutation.isError
              ? getApiErrorMessage(autoSyncMutation.error, '自动同步开关设置失败')
              : ''
        }
        onSync={() => syncMutation.mutate()}
        onToggleAutoSync={(enabled: boolean) => autoSyncMutation.mutate(enabled)}
      />

      <StatsRow stats={stats} />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1" role="tablist" aria-label="个人数据视图">
            {(Object.keys(TAB_LABELS) as TabId[]).map((id: TabId) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`personal-review-panel-${id}`}
                  onClick={() => setTab(id)}
                  className={`cursor-pointer rounded-xl border px-3 py-1.5 text-[12px] transition-colors ${
                    active
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                  }`}
                >
                  {TAB_LABELS[id]} <span className="tnum opacity-70">{counts[id]}</span>
                </button>
              );
            })}
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-stone-400">
            <ShieldCheck className="h-3.5 w-3.5 text-status-done" />
            仅本人可见
          </span>
        </div>

        <div
          id={`personal-review-panel-${tab}`}
          role="tabpanel"
          aria-label={TAB_LABELS[tab]}
        >
          {tab === 'reviews' && (
            <ReviewTimeline
              reviews={reviews}
              onSync={() => syncMutation.mutate()}
              syncing={syncMutation.isPending}
            />
          )}
          {tab === 'works' && <WorkRecordList workRecords={workRecords} />}
          {tab === 'todos' && <TrackedTodoList todos={todos} />}
        </div>
      </div>
    </div>
  );
};
