import React, { useMemo, useState } from 'react';
import { ArrowUpRight, ListChecks } from 'lucide-react';
import {
  PERSONAL_TODO_DONE_STATUS,
  type TrackedTodoItem,
} from '@shared/api.interface';
import { StatusBadge } from './StatusBadge';
import { formatDateLabel } from './format';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

interface TrackedTodoListProps {
  todos: TrackedTodoItem[];
}

type TodoFilter = 'open' | 'all' | 'done';

const FILTERS: { id: TodoFilter; label: string }[] = [
  { id: 'open', label: '未完成' },
  { id: 'all', label: '全部' },
  { id: 'done', label: '已完成' },
];

function isDone(todo: TrackedTodoItem): boolean {
  return todo.status === PERSONAL_TODO_DONE_STATUS;
}

export const TrackedTodoList: React.FC<TrackedTodoListProps> = ({ todos }) => {
  const [filter, setFilter] = useState<TodoFilter>('open');

  const counts = useMemo(() => {
    const doneCount = todos.filter((todo: TrackedTodoItem) => isDone(todo)).length;
    return { all: todos.length, done: doneCount, open: todos.length - doneCount };
  }, [todos]);

  const visibleTodos = useMemo(() => {
    const sorted = [...todos];
    if (filter === 'done') {
      return sorted.filter((todo: TrackedTodoItem) => isDone(todo));
    }
    if (filter === 'open') {
      return sorted.filter((todo: TrackedTodoItem) => !isDone(todo));
    }
    return sorted;
  }, [todos, filter]);

  if (todos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
        <ListChecks className="mx-auto h-6 w-6 text-stone-300" />
        <p className="mt-2 text-sm font-medium text-stone-800">还没有跟踪中的待办</p>
        <p className="mt-1 text-[12px] text-stone-500">
          多维表格「待办跟踪」表里的条目会在同步后出现在这里。
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 rise">
      <div className="flex items-center gap-1.5" role="group" aria-label="待办筛选">
        {FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.id)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] transition-colors ${
                active
                  ? 'border-stone-900 bg-stone-900 text-white'
                  : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
              }`}
            >
              {item.label} <span className="tnum">{counts[item.id]}</span>
            </button>
          );
        })}
      </div>

      {visibleTodos.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-[12px] text-stone-500">
          这个筛选下没有待办。
        </div>
      ) : (
        <div className="divide-y divide-stone-100 rounded-2xl border border-stone-200/90 bg-white">
          {visibleTodos.map((todo: TrackedTodoItem) => (
            <article
              key={todo.id}
              className="flex flex-col gap-1.5 p-4 transition-colors hover:bg-stone-50/80 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`text-[13px] font-medium ${
                      isDone(todo) ? 'text-stone-400 line-through' : 'text-stone-900'
                    }`}
                  >
                    {todo.title}
                  </span>
                  <StatusBadge status={todo.status} />
                  {todo.overdueDays > 0 && !isDone(todo) && (
                    <span className="rounded-full border border-status-overdue/30 bg-status-overdue/10 px-2 py-0.5 text-[10px] text-status-overdue">
                      逾期 <span className="tnum">{todo.overdueDays}</span> 天
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500">
                  <span>截止 {todo.dueDate ? formatDateLabel(todo.dueDate) : '未设置'}</span>
                  {todo.source && <span>来源：{todo.source}</span>}
                </div>
              </div>
              {todo.link && (
                <UniversalLink
                  to={todo.link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-0.5 text-[11px] text-stone-500 hover:text-stone-900"
                >
                  查看详情
                  <ArrowUpRight className="h-3 w-3" />
                </UniversalLink>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
