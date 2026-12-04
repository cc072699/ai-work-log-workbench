/* 前后端共享的类型写在这里 */

// ===== 多维表格个人数据 =====

export const PERSONAL_SYNC_STATUSES = ['idle', 'running', 'success', 'failed'] as const;
export type PersonalSyncStatus = (typeof PERSONAL_SYNC_STATUSES)[number];
export const isPersonalSyncStatus = (v: string): v is PersonalSyncStatus =>
  (PERSONAL_SYNC_STATUSES as readonly string[]).includes(v);

export const PERSONAL_SYNC_TRIGGERS = ['manual', 'cron'] as const;
export type PersonalSyncTrigger = (typeof PERSONAL_SYNC_TRIGGERS)[number];

export const PERSONAL_SYNC_STATUS_LABELS: Record<PersonalSyncStatus, string> = {
  idle: '尚未同步',
  running: '同步中',
  success: '同步成功',
  failed: '同步失败',
};

export const PERSONAL_TODO_DONE_STATUS = '已完成';

export interface DailyReviewItem {
  id: string;
  baseRecordId: string;
  title: string;
  /** 业务日期，格式 YYYY-MM-DD */
  reviewDate: string;
  doneText: string;
  pendingText: string;
  tomorrowTop3: string;
  completedCount: number;
  leftoverCount: number;
  pushStatus: string;
  /** ISO 时间字符串，缺失为空串 */
  generatedAt: string;
  /** 接收人（妙搭用户 ID） */
  recipientIds: string[];
}

export interface WorkRecordItem {
  id: string;
  baseRecordId: string;
  title: string;
  relatedObject: string;
  myAction: string;
  source: string;
  recordType: string;
  status: string;
  /** 业务日期，格式 YYYY-MM-DD */
  recordDate: string;
  timeText: string;
  evidenceUrl: string;
}

export interface TrackedTodoItem {
  id: string;
  baseRecordId: string;
  title: string;
  status: string;
  source: string;
  /** 截止日期，格式 YYYY-MM-DD，缺失为空串 */
  dueDate: string;
  overdueDays: number;
  link: string;
}

export interface PersonalSyncSummary {
  /** 是否已绑定过数据所有者 */
  bound: boolean;
  /** 绑定人是否为当前登录用户 */
  boundToMe: boolean;
  autoSync: boolean;
  /** ISO 时间字符串，从未同步为空串 */
  lastSyncAt: string;
  lastSyncStatus: PersonalSyncStatus;
  lastSyncMessage: string;
  lastSyncTrigger: PersonalSyncTrigger | '';
}

export interface PersonalDataStats {
  reviewDays: number;
  openTodos: number;
  overdueTodos: number;
  weekWorkRecords: number;
}

export interface PersonalSyncRunItem {
  id: string;
  triggerType: PersonalSyncTrigger;
  status: PersonalSyncStatus;
  reviewCount: number;
  workCount: number;
  todoCount: number;
  message: string;
  /** ISO 时间字符串 */
  startedAt: string;
  /** ISO 时间字符串，未结束为空串 */
  finishedAt: string;
}

export interface PersonalDataOverview {
  sync: PersonalSyncSummary;
  stats: PersonalDataStats;
  reviews: DailyReviewItem[];
  workRecords: WorkRecordItem[];
  todos: TrackedTodoItem[];
  recentRuns: PersonalSyncRunItem[];
}

export interface SyncPersonalDataResult {
  sync: PersonalSyncSummary;
  stats: PersonalDataStats;
  result: {
    reviewCount: number;
    workCount: number;
    todoCount: number;
  };
}

export interface UpdateAutoSyncRequest {
  enabled: boolean;
}
