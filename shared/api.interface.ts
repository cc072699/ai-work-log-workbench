export const WORK_LOG_STATUSES = ['completed', 'in_progress', 'not_started'] as const;
export type WorkLogStatus = (typeof WORK_LOG_STATUSES)[number];
export const isWorkLogStatus = (v: string): v is WorkLogStatus =>
  (WORK_LOG_STATUSES as readonly string[]).includes(v);
export const WORK_LOG_STATUS_LABELS: Record<WorkLogStatus, string> = {
  completed: '已完成',
  in_progress: '进行中',
  not_started: '未开始',
};

export const WORK_LOG_PRIORITIES = ['high', 'medium', 'low'] as const;
export type WorkLogPriority = (typeof WORK_LOG_PRIORITIES)[number];
export const isWorkLogPriority = (v: string): v is WorkLogPriority =>
  (WORK_LOG_PRIORITIES as readonly string[]).includes(v);
export const WORK_LOG_PRIORITY_LABELS: Record<WorkLogPriority, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

export interface WorkLog {
  id: string;
  title: string;
  workDate: string;
  status: WorkLogStatus;
  priority: WorkLogPriority;
  durationHours: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkLogListRequest {
  page?: number;
  pageSize?: number;
  status?: WorkLogStatus;
  priority?: WorkLogPriority;
  keyword?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface WorkLogListResponse {
  items: WorkLog[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateWorkLogRequest {
  title: string;
  workDate: string;
  status: WorkLogStatus;
  priority: WorkLogPriority;
  durationHours: number;
}

export interface UpdateWorkLogRequest {
  title?: string;
  workDate?: string;
  status?: WorkLogStatus;
  priority?: WorkLogPriority;
  durationHours?: number;
}

export interface DailyOverview {
  date: string;
  totalCount: number;
  completedCount: number;
  inProgressCount: number;
  notStartedCount: number;
  totalDuration: number;
  avgDuration: number;
  highPriorityCount: number;
  highPriorityPendingCount: number;
}

export interface StatusDistributionItem {
  status: WorkLogStatus;
  label: string;
  count: number;
  percentage: number;
}

export interface PriorityDistributionItem {
  priority: WorkLogPriority;
  label: string;
  count: number;
  percentage: number;
}

export interface AnalysisReport {
  dateRange: string;
  totalRecords: number;
  statusDistribution: StatusDistributionItem[];
  priorityDistribution: PriorityDistributionItem[];
  totalDuration: number;
  avgDuration: number;
  keyRecords: WorkLog[];
  pendingItems: WorkLog[];
  generatedAt: string;
}

export interface AiChatRequest {
  message: string;
}

export interface GenerateReportRequest {
  dateFrom?: string;
  dateTo?: string;
}
