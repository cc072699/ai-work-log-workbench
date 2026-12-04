const TIME_ZONE = 'Asia/Shanghai';

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function toBusinessDate(timestamp: number): string {
  if (!Number.isFinite(timestamp)) {
    return '';
  }
  return dateFormatter.format(new Date(timestamp));
}

export function todayInBusinessTimeZone(): string {
  return dateFormatter.format(new Date());
}

export function weekStartInBusinessTimeZone(): string {
  const today = todayInBusinessTimeZone();
  const [year, month, day] = today.split('-').map((part: string) => Number(part));
  const todayUtc = Date.UTC(year, month - 1, day);
  const weekday = new Date(todayUtc).getUTCDay();
  const offset = (weekday + 6) % 7;
  return new Date(todayUtc - offset * 86400000).toISOString().slice(0, 10);
}
