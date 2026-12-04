export const PERSONAL_CONFIG_ID = 1;

export const CAPABILITY_DAILY_REVIEW = 'base_daily_review';
export const CAPABILITY_WORK_RECORD = 'base_work_record';
export const CAPABILITY_TRACKED_TODO = 'base_tracked_todo';

export const REVIEW_LIMIT = 60;
export const WORK_RECORD_LIMIT = 200;
export const TRACKED_TODO_LIMIT = 200;
export const SYNC_RUN_LIMIT = 5;
export const SYNC_PAGE_SIZE = 500;
export const SYNC_MAX_PAGES = 40;

export const DAILY_REVIEW_FIELDS = [
  '复盘标题',
  '日期',
  '今天做完的',
  '还欠着的',
  '明天先做三件',
  '完成数',
  '遗留数',
  '推送状态',
  '接收人',
  '生成时间',
];

export const WORK_RECORD_FIELDS = [
  '事项',
  '日期',
  '发生时间',
  '类型',
  '来源',
  '证据链接',
  '关联对象',
  '我的动作',
  '状态',
];

export const TRACKED_TODO_FIELDS = [
  '待办',
  '来源',
  '截止日期',
  '状态',
  '逾期天数',
  '负责人',
  '链接',
];
