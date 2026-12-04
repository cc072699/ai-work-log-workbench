import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Table, type TableColumnsType } from '@lark-apaas/client-toolkit/antd-table';
import { Plus, Search, Pencil, Trash2, CalendarIcon } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@client/src/components/ui/form';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@client/src/components/ui/popover';
import { Calendar } from '@client/src/components/ui/calendar';
import { cn } from '@client/src/lib/utils';

import {
  getWorkLogs,
  createWorkLog,
  updateWorkLog,
  deleteWorkLog,
} from '@client/src/api/work-log';
import {
  WORK_LOG_STATUSES,
  WORK_LOG_STATUS_LABELS,
  WORK_LOG_PRIORITIES,
  WORK_LOG_PRIORITY_LABELS,
  type WorkLog,
  type WorkLogStatus,
  type WorkLogPriority,
  type WorkLogListRequest,
} from '@shared/api.interface';
import { formatDate } from '@client/src/utils/format';

const PAGE_SIZE = 20;

const formSchema = z.object({
  title: z.string().min(1, '请输入工作事项'),
  workDate: z.string().min(1, '请选择日期'),
  status: z.enum(WORK_LOG_STATUSES),
  priority: z.enum(WORK_LOG_PRIORITIES),
  durationHours: z.coerce
    .number()
    .min(0, '时长不能小于 0')
    .step(0.5, '步长为 0.5 小时'),
});

type FormValues = z.infer<typeof formSchema>;

function StatusBadge({ status }: { status: WorkLogStatus }) {
  const baseCls = 'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium';
  const clsMap: Record<WorkLogStatus, string> = {
    completed: 'bg-[hsl(142_60%_38%)/10] text-[hsl(142_60%_38%)]',
    in_progress: 'bg-[hsl(48_85%_45%)/15] text-[hsl(48_85%_45%)]',
    not_started: 'bg-[hsl(215_25%_55%)/15] text-[hsl(215_25%_55%)]',
  };
  return <span className={cn(baseCls, clsMap[status])}>{WORK_LOG_STATUS_LABELS[status]}</span>;
}

function PriorityBadge({ priority }: { priority: WorkLogPriority }) {
  const baseCls = 'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium';
  const clsMap: Record<WorkLogPriority, string> = {
    high: 'bg-[hsl(16_90%_55%)/10] text-[hsl(16_90%_55%)]',
    medium: 'bg-[hsl(48_85%_45%)/15] text-[hsl(48_85%_45%)]',
    low: 'bg-[hsl(142_60%_38%)/10] text-[hsl(142_60%_38%)]',
  };
  return <span className={cn(baseCls, clsMap[priority])}>{WORK_LOG_PRIORITY_LABELS[priority]}</span>;
}

function DatePickerField({
  value,
  onChange,
  placeholder = '选择日期',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const dateObj = value ? new Date(value) : undefined;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'w-full justify-start text-left font-normal',
            !value && 'text-muted-foreground',
          )}
        >
          <CalendarIcon className="size-4" />
          {value ? formatDate(value) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="single"
          selected={dateObj}
          onSelect={(d) => {
            if (d) onChange(format(d, 'yyyy-MM-dd'));
          }}
          initialFocus
          locale={zhCN}
        />
      </PopoverContent>
    </Popover>
  );
}

export default function WorkLogListPage() {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<WorkLog | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkLog | null>(null);

  const filters: WorkLogListRequest = useMemo(() => {
    const params: WorkLogListRequest = { page, pageSize: PAGE_SIZE };
    if (statusFilter !== 'all') params.status = statusFilter as WorkLogStatus;
    if (priorityFilter !== 'all') params.priority = priorityFilter as WorkLogPriority;
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    if (keyword) params.keyword = keyword;
    return params;
  }, [page, statusFilter, priorityFilter, dateFrom, dateTo, keyword]);

  const { data, isLoading } = useQuery({
    queryKey: ['workLogs', filters],
    queryFn: () => getWorkLogs(filters),
  });

  const form = useForm<FormValues, unknown, FormValues>({
    resolver: zodResolver(formSchema) as unknown as Parameters<typeof useForm<FormValues>>[0]['resolver'],
    defaultValues: {
      title: '',
      workDate: format(new Date(), 'yyyy-MM-dd'),
      status: 'in_progress',
      priority: 'medium',
      durationHours: 1,
    },
  });

  const createMutation = useMutation({
    mutationFn: (d: FormValues) => createWorkLog(d),
    retry: false,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workLogs'] });
      toast.success('创建成功');
      setFormOpen(false);
      form.reset();
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } }).response?.data
        ?.error?.message;
      toast.error(msg ?? '创建失败');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data: d }: { id: string; data: FormValues }) => updateWorkLog(id, d),
    retry: false,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workLogs'] });
      toast.success('更新成功');
      setFormOpen(false);
      setEditingLog(null);
      form.reset();
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } }).response?.data
        ?.error?.message;
      toast.error(msg ?? '更新失败');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteWorkLog(id),
    retry: false,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workLogs'] });
      toast.success('删除成功');
      setDeleteTarget(null);
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } }).response?.data
        ?.error?.message;
      toast.error(msg ?? '删除失败');
    },
  });

  const handleSearch = () => {
    setKeyword(searchInput.trim());
    setPage(1);
  };

  const openCreate = () => {
    setEditingLog(null);
    form.reset({
      title: '',
      workDate: format(new Date(), 'yyyy-MM-dd'),
      status: 'in_progress',
      priority: 'medium',
      durationHours: 1,
    });
    setFormOpen(true);
  };

  const openEdit = (log: WorkLog) => {
    setEditingLog(log);
    form.reset({
      title: log.title,
      workDate: log.workDate,
      status: log.status,
      priority: log.priority,
      durationHours: log.durationHours,
    });
    setFormOpen(true);
  };

  const onSubmit = (values: FormValues) => {
    if (editingLog) {
      updateMutation.mutate({ id: editingLog.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  };

  const onDelete = () => {
    if (deleteTarget) {
      deleteMutation.mutate(deleteTarget.id);
    }
  };

  const columns: TableColumnsType<WorkLog> = [
    {
      title: '工作事项',
      dataIndex: 'title',
      key: 'title',
      width: 280,
      ellipsis: true,
    },
    {
      title: '日期',
      dataIndex: 'workDate',
      key: 'workDate',
      width: 130,
      render: (v: string) => <span className="tnum">{formatDate(v)}</span>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (v: WorkLogStatus) => <StatusBadge status={v} />,
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: 100,
      render: (v: WorkLogPriority) => <PriorityBadge priority={v} />,
    },
    {
      title: '时长（小时）',
      dataIndex: 'durationHours',
      key: 'durationHours',
      width: 120,
      align: 'right',
      render: (v: number) => (
        <span className="font-mono tnum">{Number.isInteger(v) ? v : v.toFixed(1)}</span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      fixed: 'right',
      align: 'right',
      render: (_: unknown, record: WorkLog) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openEdit(record)}
            aria-label={`编辑 ${record.title}`}
          >
            <Pencil className="size-3.5" />
            编辑
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleteTarget(record)}
            aria-label={`删除 ${record.title}`}
          >
            <Trash2 className="size-3.5" />
            删除
          </Button>
        </div>
      ),
    },
  ];

  const submitting = createMutation.isPending || updateMutation.isPending;
  const deleting = deleteMutation.isPending;

  return (
    <div className="flex h-full flex-col">
      {/* 顶部标题栏 */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-foreground">数据明细</h1>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          新增记录
        </Button>
      </div>

      {/* 筛选栏 */}
      <div
        className="mb-4 flex flex-wrap items-center gap-3 rounded-md border bg-card px-4 py-3"
        data-ai-section-type="filter-bar"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">状态</span>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              {WORK_LOG_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {WORK_LOG_STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">优先级</span>
          <Select value={priorityFilter} onValueChange={(v) => { setPriorityFilter(v); setPage(1); }}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              {WORK_LOG_PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {WORK_LOG_PRIORITY_LABELS[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">开始日期</span>
          <div className="w-40">
            <DatePickerField
              value={dateFrom}
              onChange={(v) => { setDateFrom(v); setPage(1); }}
              placeholder="开始日期"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">结束日期</span>
          <div className="w-40">
            <DatePickerField
              value={dateTo}
              onChange={(v) => { setDateTo(v); setPage(1); }}
              placeholder="结束日期"
            />
          </div>
        </div>

        <div className="ml-auto flex items-center">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearch();
              }}
              placeholder="搜索工作事项"
              className="pl-9"
            />
          </div>
        </div>
      </div>

      {/* 数据表格 */}
      <div className="flex-1 rounded-md border bg-card">
        <Table<WorkLog>
          columns={columns}
          dataSource={data?.items ?? []}
          rowKey="id"
          loading={isLoading}
          scroll={{ x: 900, y: 500 }}
          pagination={{
            current: data?.page ?? 1,
            pageSize: data?.pageSize ?? PAGE_SIZE,
            total: data?.total ?? 0,
            onChange: (p) => setPage(p),
            showSizeChanger: false,
          }}
        />
      </div>

      {/* 新增/编辑弹窗 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingLog ? '编辑记录' : '新增记录'}</DialogTitle>
            <DialogDescription>
              {editingLog ? '修改工作记录信息' : '填写工作记录信息'}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>工作事项</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入工作事项" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="workDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>日期</FormLabel>
                    <FormControl>
                      <DatePickerField value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>状态</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {WORK_LOG_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {WORK_LOG_STATUS_LABELS[s]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>优先级</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {WORK_LOG_PRIORITIES.map((p) => (
                            <SelectItem key={p} value={p}>
                              {WORK_LOG_PRIORITY_LABELS[p]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="durationHours"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>时长（小时）</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.5"
                        min="0"
                        placeholder="请输入时长"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFormOpen(false)}
                  disabled={submitting}
                >
                  取消
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? '提交中...' : '确认'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* 删除确认弹窗 */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>
              确定要删除这条工作记录吗？此操作不可恢复。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              取消
            </Button>
            <Button variant="destructive" onClick={onDelete} disabled={deleting}>
              {deleting ? '删除中...' : '删除'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
