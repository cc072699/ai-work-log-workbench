export type StatusTone = 'done' | 'warning' | 'overdue' | 'neutral';

export function resolveStatusTone(status: string): StatusTone {
  if (status === '已完成') {
    return 'done';
  }
  if (status === '卡住') {
    return 'overdue';
  }
  if (status === '等回复') {
    return 'warning';
  }
  return 'neutral';
}

export const STATUS_TONE_CLASS: Record<StatusTone, string> = {
  done: 'border-status-done/30 bg-status-done/10 text-status-done',
  warning: 'border-status-warning/30 bg-status-warning/10 text-status-warning',
  overdue: 'border-status-overdue/30 bg-status-overdue/10 text-status-overdue',
  neutral: 'border-stone-200 bg-stone-100 text-stone-600',
};

const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function parseBusinessDate(value: string): Date | null {
  const parts = value.split('-').map((part: string) => Number(part));
  if (parts.length !== 3 || parts.some((part: number) => !Number.isFinite(part))) {
    return null;
  }
  return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
}

export function formatDateLabel(value: string): string {
  if (!value) {
    return '未标注日期';
  }
  const parts = value.split('-');
  if (parts.length !== 3) {
    return value;
  }
  return `${Number(parts[1])}月${Number(parts[2])}日`;
}

export function formatWeekday(value: string): string {
  const date = parseBusinessDate(value);
  return date ? WEEKDAY_LABELS[date.getUTCDay()] : '';
}

export function isToday(value: string, today: string): boolean {
  return Boolean(value) && value === today;
}

export function formatDateTime(iso: string): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(date)
    .replace(/\//g, '-');
}

export function todayInShanghai(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}
