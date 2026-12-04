import React, { useMemo } from 'react';
import { ArrowUpRight, FileText } from 'lucide-react';
import type { WorkRecordItem } from '@shared/api.interface';
import { StatusBadge } from './StatusBadge';
import { formatDateLabel, formatWeekday } from './format';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

interface WorkRecordListProps {
  workRecords: WorkRecordItem[];
}

interface WorkRecordGroup {
  date: string;
  items: WorkRecordItem[];
}

export const WorkRecordList: React.FC<WorkRecordListProps> = ({ workRecords }) => {
  const groups = useMemo((): WorkRecordGroup[] => {
    const map = new Map<string, WorkRecordItem[]>();
    for (const item of workRecords) {
      const key = item.recordDate || '未标注日期';
      const bucket = map.get(key);
      if (bucket) {
        bucket.push(item);
      } else {
        map.set(key, [item]);
      }
    }
    return Array.from(map.entries()).map((entry: [string, WorkRecordItem[]]) => ({
      date: entry[0],
      items: entry[1],
    }));
  }, [workRecords]);

  if (workRecords.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
        <FileText className="mx-auto h-6 w-6 text-stone-300" />
        <p className="mt-2 text-sm font-medium text-stone-800">还没有工作记录</p>
        <p className="mt-1 text-[12px] text-stone-500">
          多维表格「工作记录」表里的条目会在同步后出现在这里。
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 rise">
      {groups.map((group: WorkRecordGroup) => (
        <section key={group.date} className="space-y-2">
          <header className="flex items-baseline gap-2 px-1">
            <span className="tnum text-[13px] font-semibold text-stone-800">
              {formatDateLabel(group.date)}
            </span>
            <span className="text-[11px] text-stone-400">
              {formatWeekday(group.date)} · {group.items.length} 条
            </span>
          </header>
          <div className="divide-y divide-stone-100 rounded-2xl border border-stone-200/90 bg-white">
            {group.items.map((item: WorkRecordItem) => (
              <article
                key={item.id}
                className="flex flex-col gap-1.5 p-4 transition-colors hover:bg-stone-50/80 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.timeText && (
                      <span className="tnum text-[11px] text-stone-400">{item.timeText}</span>
                    )}
                    <span className="text-[13px] font-medium text-stone-900">{item.title}</span>
                    {item.recordType && (
                      <span className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[10px] text-stone-500">
                        {item.recordType}
                      </span>
                    )}
                    <StatusBadge status={item.status} />
                  </div>
                  {item.relatedObject && (
                    <div className="text-[11px] text-stone-500">关联：{item.relatedObject}</div>
                  )}
                  {item.myAction && (
                    <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-stone-600">
                      {item.myAction}
                    </p>
                  )}
                  {item.source && <div className="text-[11px] text-stone-400">来源：{item.source}</div>}
                </div>
                {item.evidenceUrl && (
                  <UniversalLink
                    to={item.evidenceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-0.5 text-[11px] text-stone-500 hover:text-stone-900"
                  >
                    查看证据
                    <ArrowUpRight className="h-3 w-3" />
                  </UniversalLink>
                )}
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};
