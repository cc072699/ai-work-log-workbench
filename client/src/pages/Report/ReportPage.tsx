import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import ReactECharts from 'echarts-for-react';
import {
  ListTodo,
  Clock,
  BarChart3,
  Sparkles,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Markdown } from '@/components/ui/markdown';

import { getAnalysisReport } from '@client/src/api/work-log';
import { generateReport } from '@client/src/api/ai-assistant';
import { formatDuration, formatDate } from '@client/src/utils/format';
import type {
  AnalysisReport,
  WorkLogStatus,
  WorkLogPriority,
} from '@shared/api.interface';
import {
  WORK_LOG_STATUS_LABELS,
  WORK_LOG_PRIORITY_LABELS,
} from '@shared/api.interface';

function StatusBadge({ status }: { status: WorkLogStatus }) {
  const styleMap: Record<WorkLogStatus, string> = {
    completed:
      'border-transparent bg-[hsl(142_60%_38%_/_0.12)] text-[var(--status-completed)]',
    in_progress:
      'border-transparent bg-[hsl(48_85%_45%_/_0.12)] text-[var(--status-in-progress)]',
    not_started:
      'border-transparent bg-[hsl(215_25%_55%_/_0.12)] text-[var(--status-not-started)]',
  };
  return (
    <Badge variant="secondary" className={styleMap[status]}>
      {WORK_LOG_STATUS_LABELS[status]}
    </Badge>
  );
}

function PriorityBadge({ priority }: { priority: WorkLogPriority }) {
  const styleMap: Record<WorkLogPriority, string> = {
    high:
      'border-transparent bg-[hsl(16_90%_55%_/_0.12)] text-[var(--priority-high)]',
    medium:
      'border-transparent bg-[hsl(48_85%_45%_/_0.12)] text-[var(--priority-medium)]',
    low:
      'border-transparent bg-[hsl(142_60%_38%_/_0.12)] text-[var(--priority-low)]',
  };
  return (
    <Badge variant="secondary" className={styleMap[priority]}>
      {WORK_LOG_PRIORITY_LABELS[priority]} 优
    </Badge>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  subText?: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  accent?: 'default' | 'success' | 'warning';
}

function StatCard({
  label,
  value,
  subText,
  icon: Icon,
  accent = 'default',
}: StatCardProps) {
  const accentClass =
    accent === 'success'
      ? 'text-[var(--status-completed)]'
      : accent === 'warning'
        ? 'text-[var(--priority-high)]'
        : 'text-[var(--primary)]';

  return (
    <Card
      className="rise relative overflow-hidden border-l-[3px] border-l-primary hover-elevate"
      data-ai-section-type="card-stat"
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p
              className={`mt-1 tnum text-[28px] font-semibold leading-none ${accentClass}`}
            >
              {value}
            </p>
            {subText && (
              <p className="mt-1.5 text-xs text-muted-foreground">{subText}</p>
            )}
          </div>
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[hsl(221_70%_40%_/_0.08)] ${accentClass}`}
          >
            <Icon className="h-5 w-5" strokeWidth={1.75} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatCardSkeleton() {
  return (
    <Card className="border-l-[3px] border-l-primary">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-10 w-10 shrink-0 rounded-md" />
        </div>
      </CardContent>
    </Card>
  );
}

function getDefaultDateRange(): { from: string; to: string } {
  const now = new Date();
  const from = new Date(now);
  from.setDate(now.getDate() - 6);
  const to = new Date(now);
  const fmt = (d: Date): string =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { from: fmt(from), to: fmt(to) };
}

function DateRangePicker({
  dateFrom,
  dateTo,
  onRangeChange,
}: {
  dateFrom: string;
  dateTo: string;
  onRangeChange: (from: string, to: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<{ from: Date; to: Date }>({
    from: new Date(dateFrom),
    to: new Date(dateTo),
  });

  const handleSelect = (selected: Date | undefined) => {
    if (!selected) return;
    const selTime = selected.getTime();
    if (selTime < range.from.getTime()) {
      setRange({ from: selected, to: range.to });
    } else if (selTime > range.to.getTime()) {
      setRange({ from: range.from, to: selected });
    } else {
      setRange({ from: selected, to: selected });
    }
  };

  const handleApply = () => {
    const fmt = (d: Date): string =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    onRangeChange(fmt(range.from), fmt(range.to));
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <CalendarIcon className="h-4 w-4" strokeWidth={1.75} />
          <span className="tnum text-xs">
            {dateFrom} ~ {dateTo}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end">
        <div className="p-3">
          <Calendar
            mode="single"
            selected={range.to}
            onSelect={handleSelect}
            numberOfMonths={1}
          />
          <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3">
            <div className="text-xs text-muted-foreground">
              {formatDate(
                `${range.from.getFullYear()}-${String(range.from.getMonth() + 1).padStart(2, '0')}-${String(range.from.getDate()).padStart(2, '0')}`,
              )}{' '}
              ~{' '}
              {formatDate(
                `${range.to.getFullYear()}-${String(range.to.getMonth() + 1).padStart(2, '0')}-${String(range.to.getDate()).padStart(2, '0')}`,
              )}
            </div>
            <Button size="sm" onClick={handleApply}>
              应用
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function RecordItem({
  title,
  status,
  priority,
  durationHours,
}: {
  title: string;
  status: WorkLogStatus;
  priority: WorkLogPriority;
  durationHours: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-border/60 px-3 py-2.5 transition-colors hover:bg-accent/40">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{title}</p>
        <div className="mt-1 flex items-center gap-2">
          <StatusBadge status={status} />
          <PriorityBadge priority={priority} />
        </div>
      </div>
      <span className="shrink-0 tnum text-sm font-semibold text-primary">
        {formatDuration(durationHours)}
      </span>
    </div>
  );
}

function RecordListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-3 rounded-md border border-border/60 px-3 py-2.5"
        >
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <div className="flex gap-2">
              <Skeleton className="h-5 w-12 rounded-full" />
              <Skeleton className="h-5 w-10 rounded-full" />
            </div>
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

function ReportPage() {
  const queryClient = useQueryClient();
  const defaultRange = useMemo(() => getDefaultDateRange(), []);
  const [dateFrom, setDateFrom] = useState<string>(defaultRange.from);
  const [dateTo, setDateTo] = useState<string>(defaultRange.to);
  const [aiReportText, setAiReportText] = useState<string>('');

  const {
    data: report,
    isLoading,
    isError,
    refetch,
  } = useQuery<AnalysisReport>({
    queryKey: ['analysisReport', dateFrom, dateTo],
    queryFn: () => getAnalysisReport({ dateFrom, dateTo }),
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      generateReport({ dateFrom, dateTo }, (chunk: string) => {
        setAiReportText((prev: string) => prev + chunk);
      }),
    retry: false,
    onMutate: () => {
      setAiReportText('');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['analysisReport', dateFrom, dateTo],
      });
    },
  });

  const handleRangeChange = (from: string, to: string) => {
    setDateFrom(from);
    setDateTo(to);
    setAiReportText('');
  };

  const handleGenerateReport = () => {
    generateMutation.mutate();
  };

  const statusPieOption = useMemo(() => {
    if (!report?.statusDistribution?.length) return {};
    const colorMap: Record<WorkLogStatus, string> = {
      completed: 'var(--status-completed)',
      in_progress: 'var(--status-in-progress)',
      not_started: 'var(--status-not-started)',
    };
    const data = report.statusDistribution.map((item) => ({
      value: item.count,
      name: item.label,
      itemStyle: { color: colorMap[item.status] },
    }));
    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
      },
      legend: {
        bottom: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { fontSize: 12, color: 'var(--muted-foreground)' },
      },
      series: [
        {
          type: 'pie',
          radius: ['50%', '75%'],
          center: ['50%', '42%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 4,
            borderColor: '#fff',
            borderWidth: 2,
          },
          label: {
            show: true,
            formatter: '{d}%',
            fontSize: 12,
            color: 'var(--foreground)',
          },
          labelLine: { show: true, length: 8, length2: 8 },
          data,
        },
      ],
    };
  }, [report]);

  const priorityPieOption = useMemo(() => {
    if (!report?.priorityDistribution?.length) return {};
    const colorMap: Record<WorkLogPriority, string> = {
      high: 'var(--priority-high)',
      medium: 'var(--priority-medium)',
      low: 'var(--priority-low)',
    };
    const data = report.priorityDistribution.map((item) => ({
      value: item.count,
      name: item.label,
      itemStyle: { color: colorMap[item.priority] },
    }));
    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
      },
      legend: {
        bottom: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { fontSize: 12, color: 'var(--muted-foreground)' },
      },
      series: [
        {
          type: 'pie',
          radius: ['50%', '75%'],
          center: ['50%', '42%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 4,
            borderColor: '#fff',
            borderWidth: 2,
          },
          label: {
            show: true,
            formatter: '{d}%',
            fontSize: 12,
            color: 'var(--foreground)',
          },
          labelLine: { show: true, length: 8, length2: 8 },
          data,
        },
      ],
    };
  }, [report]);

  const structuredReportMd = useMemo(() => {
    if (!report) return '';
    const lines: string[] = [];
    lines.push('## 📊 分析要点');
    lines.push('');
    lines.push(`- **记录总数**：${report.totalRecords} 条`);
    lines.push(`- **总工作时长**：${formatDuration(report.totalDuration)}`);
    lines.push(`- **平均时长**：${report.avgDuration.toFixed(1)} 小时/条`);
    lines.push('');
    lines.push('### 状态分布');
    lines.push('');
    for (const item of report.statusDistribution) {
      lines.push(
        `- **${item.label}**：${item.count} 条（${item.percentage.toFixed(1)}%）`,
      );
    }
    lines.push('');
    lines.push('### 优先级分布');
    lines.push('');
    for (const item of report.priorityDistribution) {
      lines.push(
        `- **${item.label}优先级**：${item.count} 条（${item.percentage.toFixed(1)}%）`,
      );
    }
    lines.push('');
    if (report.keyRecords?.length) {
      lines.push('### 重点关注');
      lines.push('');
      for (const rec of report.keyRecords.slice(0, 5)) {
        lines.push(`- ${rec.title}`);
      }
      lines.push('');
    }
    if (report.pendingItems?.length) {
      lines.push('### 待跟进事项');
      lines.push('');
      for (const rec of report.pendingItems.slice(0, 5)) {
        lines.push(`- ${rec.title}`);
      }
      lines.push('');
    }
    return lines.join('\n');
  }, [report]);

  const groupedPendingItems = useMemo(() => {
    if (!report?.pendingItems) return { inProgress: [], notStarted: [] };
    return {
      inProgress: report.pendingItems.filter(
        (item) => item.status === 'in_progress',
      ),
      notStarted: report.pendingItems.filter(
        (item) => item.status === 'not_started',
      ),
    };
  }, [report]);

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        {/* Header skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        {/* Stats skeleton */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        {/* Charts skeleton */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="p-5 pb-0">
              <Skeleton className="h-5 w-24" />
            </CardHeader>
            <CardContent className="p-5">
              <Skeleton className="h-64 w-full rounded-md" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="p-5 pb-0">
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent className="p-5">
              <Skeleton className="h-64 w-full rounded-md" />
            </CardContent>
          </Card>
        </div>
        {/* AI report skeleton */}
        <Card>
          <CardHeader className="p-5 pb-0">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-8 w-32" />
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </CardContent>
        </Card>
        {/* Lists skeleton */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="p-5 pb-0">
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent className="p-5">
              <RecordListSkeleton />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="p-5 pb-0">
              <Skeleton className="h-5 w-28" />
            </CardHeader>
            <CardContent className="p-5">
              <RecordListSkeleton />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center p-12">
        <p className="text-sm text-destructive">分析报告加载失败</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            重试
          </Button>
      </div>
    );
  }

  if (!report) return null;

  const isGenerating = generateMutation.isPending;
  const reportContent = aiReportText || structuredReportMd;

  return (
    <div className="rise space-y-6 p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] font-semibold text-foreground">
            分析报告
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            每日复盘 · 多维表格数据分析
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DateRangePicker
            dateFrom={dateFrom}
            dateTo={dateTo}
            onRangeChange={handleRangeChange}
          />
          <Button onClick={handleGenerateReport} disabled={isGenerating}>
            <Sparkles className="h-4 w-4" strokeWidth={1.75} />
            {isGenerating ? '生成中...' : '立即更新报告'}
          </Button>
        </div>
      </div>

      {/* Stats row */}
      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        data-ai-section-type="card-list"
      >
        <StatCard
          label="记录总数"
          value={report.totalRecords.toString()}
          subText={`${report.dateRange}`}
          icon={ListTodo}
        />
        <StatCard
          label="总工作时长"
          value={formatDuration(report.totalDuration)}
          icon={Clock}
        />
        <StatCard
          label="平均时长"
          value={`${report.avgDuration.toFixed(1)} 小时/条`}
          icon={BarChart3}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="hover-elevate">
          <CardHeader className="p-5 pb-0">
            <CardTitle className="text-[18px] font-semibold">
              状态分布
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <ReactECharts
              option={statusPieOption}
              style={{ height: '280px' }}
              notMerge
              lazyUpdate
            />
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader className="p-5 pb-0">
            <CardTitle className="text-[18px] font-semibold">
              优先级分布
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <ReactECharts
              option={priorityPieOption}
              style={{ height: '280px' }}
              notMerge
              lazyUpdate
            />
          </CardContent>
        </Card>
      </div>

      {/* AI Report */}
      <Card className="hover-elevate">
        <CardHeader className="flex flex-row items-center justify-between p-5 pb-0">
          <CardTitle className="text-[18px] font-semibold">
            AI 分析报告
          </CardTitle>
          <Button onClick={handleGenerateReport} disabled={isGenerating}>
            <Sparkles className="h-4 w-4" strokeWidth={1.75} />
            {isGenerating ? '生成中...' : '立即更新报告'}
          </Button>
        </CardHeader>
        <CardContent className="p-5">
          {isGenerating && !reportContent ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : (
            <div className="max-h-[480px] overflow-y-auto pr-2">
              <Markdown>{reportContent}</Markdown>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lists row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Key records */}
        <Card className="hover-elevate">
          <CardHeader className="p-5 pb-0">
            <CardTitle className="text-[18px] font-semibold">
              重点记录（高优先级）
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            {report.keyRecords?.length ? (
              <div className="space-y-2">
                {report.keyRecords.map((rec) => (
                  <RecordItem
                    key={rec.id}
                    title={rec.title}
                    status={rec.status}
                    priority={rec.priority}
                    durationHours={rec.durationHours}
                  />
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                暂无高优先级记录
              </p>
            )}
          </CardContent>
        </Card>

        {/* Pending items */}
        <Card className="hover-elevate">
          <CardHeader className="p-5 pb-0">
            <CardTitle className="text-[18px] font-semibold">
              待跟进事项
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            {report.pendingItems?.length ? (
              <div className="space-y-4">
                {groupedPendingItems.inProgress.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                      进行中
                    </p>
                    <div className="space-y-2">
                      {groupedPendingItems.inProgress.map((rec) => (
                        <RecordItem
                          key={rec.id}
                          title={rec.title}
                          status={rec.status}
                          priority={rec.priority}
                          durationHours={rec.durationHours}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {groupedPendingItems.notStarted.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                      未开始
                    </p>
                    <div className="space-y-2">
                      {groupedPendingItems.notStarted.map((rec) => (
                        <RecordItem
                          key={rec.id}
                          title={rec.title}
                          status={rec.status}
                          priority={rec.priority}
                          durationHours={rec.durationHours}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                暂无待跟进事项
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default ReportPage;
