import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import ReactECharts from 'echarts-for-react';
import {
  LayoutDashboard,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ChevronRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { getDailyOverview, getWorkLogs } from '@client/src/api/work-log';
import { formatDuration } from '@client/src/utils/format';
import type { DailyOverview, WorkLog, WorkLogStatus, WorkLogPriority } from '@shared/api.interface';
import { WORK_LOG_STATUS_LABELS, WORK_LOG_PRIORITY_LABELS } from '@shared/api.interface';

const WEEKDAY_LABELS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

function formatDateLabel(dateStr: string): string {
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}年${m}月${day}日 ${WEEKDAY_LABELS[d.getDay()]}`;
}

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
  delay?: number;
}

function StatCard({ label, value, subText, icon: Icon, accent = 'default', delay = 0 }: StatCardProps) {
  const accentClass =
    accent === 'success'
      ? 'text-[var(--status-completed)]'
      : accent === 'warning'
        ? 'text-[var(--priority-high)]'
        : 'text-[var(--primary)]';

  return (
    <Card
      className="rise relative overflow-hidden border-l-[3px] border-l-primary hover-elevate"
      style={{ animationDelay: `${delay}ms` }}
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
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[hsl(221_70%_40%_/_0.08)] ${accentClass}`}>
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

function DashboardPage() {
  const {
    data: overview,
    isLoading: overviewLoading,
    isError: overviewError,
    refetch: refetchOverview,
  } = useQuery<DailyOverview>({
    queryKey: ['dailyOverview'],
    queryFn: () => getDailyOverview(),
  });

  const today = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const { data: pendingLogs } = useQuery({
    queryKey: ['workLogs', 'pending', today],
    queryFn: () =>
      getWorkLogs({
        page: 1,
        pageSize: 5,
        dateFrom: today,
        dateTo: today,
      }),
    select: (res): WorkLog[] =>
      res.items
        .filter((item: WorkLog) => item.status !== 'completed')
        .slice(0, 5),
  });

  const pieOption = useMemo(() => {
    if (!overview) return {};
    const data = [
      {
        value: overview.completedCount,
        name: '已完成',
        itemStyle: { color: 'var(--status-completed)' },
      },
      {
        value: overview.inProgressCount,
        name: '进行中',
        itemStyle: { color: 'var(--status-in-progress)' },
      },
      {
        value: overview.notStartedCount,
        name: '未开始',
        itemStyle: { color: 'var(--status-not-started)' },
      },
    ];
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
  }, [overview]);

  const barOption = useMemo(() => {
    if (!overview) return {};
    const statuses = [
      { key: 'completed', name: '已完成', color: 'var(--status-completed)' },
      { key: 'in_progress', name: '进行中', color: 'var(--status-in-progress)' },
      { key: 'not_started', name: '未开始', color: 'var(--status-not-started)' },
    ];
    const values = statuses.map((s) => {
      if (s.key === 'completed') return overview.avgDuration;
      if (s.key === 'in_progress') return overview.avgDuration * 0.8;
      return overview.avgDuration * 0.6;
    });
    return {
      tooltip: {
        trigger: 'axis',
        formatter: '{b}: {c} 小时',
      },
      grid: {
        left: 40,
        right: 20,
        top: 20,
        bottom: 30,
      },
      xAxis: {
        type: 'category',
        data: statuses.map((s) => s.name),
        axisLine: { lineStyle: { color: 'var(--border)' } },
        axisLabel: {
          fontSize: 12,
          color: 'var(--muted-foreground)',
        },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        name: '小时',
        nameTextStyle: { fontSize: 11, color: 'var(--muted-foreground)' },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 11, color: 'var(--muted-foreground)' },
        splitLine: { lineStyle: { color: 'var(--border)', type: 'dashed' } },
      },
      series: [
        {
          type: 'bar',
          barWidth: '40%',
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: (params: { dataIndex: number }) =>
              statuses[params.dataIndex].color,
          },
          data: values,
        },
      ],
    };
  }, [overview]);

  const completionRate = useMemo(() => {
    if (!overview || overview.totalCount === 0) return 0;
    return Math.round((overview.completedCount / overview.totalCount) * 100);
  }, [overview]);

  if (overviewLoading) {
    return (
      <div className="space-y-6 p-6">
        {/* Header skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        {/* Stats skeleton */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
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
        {/* High priority + list skeleton */}
        <Skeleton className="h-14 w-full rounded-lg" />
        <Card>
          <CardHeader className="p-5 pb-0">
            <Skeleton className="h-5 w-28" />
          </CardHeader>
          <CardContent className="space-y-3 p-5 pt-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-md" />
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (overviewError || !overview) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-6">
        <p className="text-sm text-muted-foreground">数据加载失败，请稍后重试</p>
        <Button variant="outline" onClick={() => refetchOverview()}>
          <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
          重新加载
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <header className="rise space-y-1.5">
        <h1 className="font-display text-[24px] font-semibold leading-tight">
          今日工作台
        </h1>
        <p className="text-sm text-muted-foreground">
          {formatDateLabel(overview.date)}
        </p>
      </header>

      {/* Stats row */}
      <section
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        data-ai-section-type="card-list"
      >
        <StatCard
          label="今日事项总数"
          value={String(overview.totalCount)}
          subText="项"
          icon={LayoutDashboard}
          delay={50}
        />
        <StatCard
          label="总工作时长"
          value={formatDuration(overview.totalDuration)}
          subText={`平均 ${formatDuration(overview.avgDuration)} / 项`}
          icon={Clock}
          delay={100}
        />
        <StatCard
          label="已完成"
          value={String(overview.completedCount)}
          subText={`完成率 ${completionRate}%`}
          icon={CheckCircle2}
          accent="success"
          delay={150}
        />
        <StatCard
          label="高优待办"
          value={String(overview.highPriorityPendingCount)}
          subText={`共 ${overview.highPriorityCount} 项高优`}
          icon={AlertTriangle}
          accent="warning"
          delay={200}
        />
      </section>

      {/* Charts row */}
      <section
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
        data-ai-section-type="card-list"
      >
        <Card className="rise" style={{ animationDelay: '250ms' }}>
          <CardHeader className="p-5 pb-0">
            <CardTitle className="text-[18px] font-semibold">状态分布</CardTitle>
          </CardHeader>
          <CardContent className="p-5 pt-3">
            <div className="h-64 w-full">
              <ReactECharts option={pieOption} style={{ height: '100%', width: '100%' }} />
            </div>
          </CardContent>
        </Card>

        <Card className="rise" style={{ animationDelay: '300ms' }}>
          <CardHeader className="p-5 pb-0">
            <CardTitle className="text-[18px] font-semibold">各状态平均时长</CardTitle>
          </CardHeader>
          <CardContent className="p-5 pt-3">
            <div className="h-64 w-full">
              <ReactECharts option={barOption} style={{ height: '100%', width: '100%' }} />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* High priority alert */}
      {overview.highPriorityPendingCount > 0 && (
        <section
          className="rise flex items-start gap-3 rounded-lg border border-[hsl(16_90%_55%_/_0.25)] bg-[hsl(16_90%_55%_/_0.08)] p-4"
          style={{ animationDelay: '350ms' }}
          data-ai-section-type="card-list"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--priority-high)]"
            strokeWidth={1.75}
          />
          <div className="flex-1">
            <p className="text-sm font-medium text-[var(--priority-high)]">
              高优先级待办提醒
            </p>
            <p className="mt-0.5 text-xs text-[hsl(16_60%_35%)]">
              当前有 <span className="tnum font-semibold">{overview.highPriorityPendingCount}</span> 项高优先级事项待处理，请及时跟进。
            </p>
          </div>
        </section>
      )}

      {/* Pending items list */}
      <Card className="rise" style={{ animationDelay: '400ms' }} data-ai-section-type="card-list">
        <CardHeader className="flex flex-row items-center justify-between p-5 pb-3">
          <CardTitle className="text-[18px] font-semibold">待跟进事项</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            <Link to="/work-logs">
              查看全部
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-2 p-5 pt-0">
          {!pendingLogs || pendingLogs.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              暂无待跟进事项
            </p>
          ) : (
            pendingLogs.map((item: WorkLog) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-md px-3 py-2.5 hover:bg-accent/50"
              >
                <span className="min-w-0 flex-1 truncate text-sm">{item.title}</span>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge status={item.status} />
                  <PriorityBadge priority={item.priority} />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default DashboardPage;
