import React, { useState } from 'react';
import { CalendarCheck, ChevronDown } from 'lucide-react';
import type { DailyReviewItem } from '@shared/api.interface';
import { formatDateLabel, formatDateTime, formatWeekday } from './format';

interface ReviewTimelineProps {
  reviews: DailyReviewItem[];
  onSync: () => void;
  syncing: boolean;
}

interface ReviewBlockProps {
  label: string;
  content: string;
  tone: 'neutral' | 'warning';
}

const ReviewBlock: React.FC<ReviewBlockProps> = ({ label, content, tone }) => {
  if (!content) {
    return null;
  }
  return (
    <div className="space-y-1">
      <div className="text-[11px] font-medium text-stone-400">{label}</div>
      <p
        className={`whitespace-pre-wrap text-[13px] leading-relaxed ${
          tone === 'warning' ? 'text-stone-700' : 'text-stone-600'
        }`}
      >
        {content}
      </p>
    </div>
  );
};

const ReviewCard: React.FC<{ review: DailyReviewItem }> = ({ review }) => {
  const [expanded, setExpanded] = useState(false);
  const hasPending = review.pendingText.trim().length > 0 || review.leftoverCount > 0;
  const barClass = hasPending ? 'bg-status-warning' : 'bg-status-done';
  const totalLength =
    review.doneText.length + review.pendingText.length + review.tomorrowTop3.length;
  const collapsible = totalLength > 220;

  return (
    <article className="relative rounded-2xl border border-stone-200/90 bg-white p-5 pl-6 transition-colors hover:border-stone-300">
      <span
        className={`absolute left-0 top-5 bottom-5 w-[3px] rounded-full ${barClass}`}
        aria-hidden
      />
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[15px] font-semibold text-stone-900">
            <span className="tnum">{formatDateLabel(review.reviewDate)}</span>
            <span className="text-[11px] font-normal text-stone-400">
              {formatWeekday(review.reviewDate)}
            </span>
          </div>
          <div className="mt-0.5 text-[12px] text-stone-500">{review.title || '工作复盘'}</div>
        </div>
        {review.pushStatus && (
          <span className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[10px] text-stone-500">
            {review.pushStatus}
          </span>
        )}
      </header>

      <div className={`mt-3 space-y-3 ${collapsible && !expanded ? 'max-h-56 overflow-hidden' : ''}`}>
        <ReviewBlock label="今天做完的" content={review.doneText} tone="neutral" />
        <ReviewBlock label="还欠着的" content={review.pendingText} tone="warning" />
        <ReviewBlock label="明天先做三件" content={review.tomorrowTop3} tone="neutral" />
      </div>

      {collapsible && (
        <button
          type="button"
          onClick={() => setExpanded((prev: boolean) => !prev)}
          className="mt-2 inline-flex cursor-pointer items-center gap-1 text-[11px] text-stone-500 hover:text-stone-800"
        >
          {expanded ? '收起' : '展开全部'}
          <ChevronDown className={`h-3 w-3 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
      )}

      <footer className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-stone-100 pt-2.5 text-[11px] text-stone-500">
        <span className="tnum">完成 {review.completedCount}</span>
        <span className="tnum">遗留 {review.leftoverCount}</span>
        {review.generatedAt && <span className="tnum">生成 {formatDateTime(review.generatedAt)}</span>}
      </footer>
    </article>
  );
};

export const ReviewTimeline: React.FC<ReviewTimelineProps> = ({ reviews, onSync, syncing }) => {
  if (reviews.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
        <CalendarCheck className="mx-auto h-6 w-6 text-stone-300" />
        <p className="mt-2 text-sm font-medium text-stone-800">还没有同步到复盘记录</p>
        <p className="mt-1 text-[12px] text-stone-500">
          多维表格里暂时没有复盘，或尚未完成首次同步。
        </p>
        <button
          type="button"
          onClick={onSync}
          disabled={syncing}
          className="mt-3 cursor-pointer rounded-lg bg-stone-900 px-3 py-1.5 text-[12px] text-white hover:bg-stone-800 disabled:opacity-60"
        >
          {syncing ? '同步中…' : '立即同步'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 rise">
      {reviews.map((review: DailyReviewItem) => (
        <ReviewCard key={review.id} review={review} />
      ))}
    </div>
  );
};
