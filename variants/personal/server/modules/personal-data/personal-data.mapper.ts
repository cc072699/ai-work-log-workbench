import type {
  DailyReviewItem,
  TrackedTodoItem,
  WorkRecordItem,
} from '@shared/api.interface';
import { dailyReview, trackedTodo, workRecord } from '@server/database/schema';
import { todayInBusinessTimeZone, toBusinessDate } from './business-date';

export interface BitableRecordItem {
  id: string;
  record: Record<string, unknown>;
}

export interface SearchRecordsResult {
  records: BitableRecordItem[];
  hasMore: boolean;
  pageToken: string;
  total: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseSearchRecords(raw: unknown): SearchRecordsResult {
  if (!isRecord(raw) || !Array.isArray(raw.records)) {
    throw new Error('多维表格返回结构异常：缺少记录列表');
  }
  const records: BitableRecordItem[] = [];
  for (const item of raw.records as unknown[]) {
    if (!isRecord(item) || typeof item.id !== 'string' || !isRecord(item.record)) {
      continue;
    }
    records.push({ id: item.id, record: item.record });
  }
  return {
    records,
    hasMore: raw.hasMore === true,
    pageToken: typeof raw.pageToken === 'string' ? raw.pageToken : '',
    total: typeof raw.total === 'number' ? raw.total : records.length,
  };
}

export function readText(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (typeof value === 'number') {
    return String(value);
  }
  if (typeof value === 'boolean') {
    return value ? '是' : '否';
  }
  if (isRecord(value)) {
    if (typeof value.text === 'string') {
      return value.text.trim();
    }
    if (typeof value.name === 'string') {
      return value.name.trim();
    }
    if (typeof value.link === 'string') {
      return value.link.trim();
    }
  }
  if (Array.isArray(value)) {
    return value
      .map((item: unknown) => readText(item))
      .filter((item: string) => item.length > 0)
      .join('、');
  }
  return '';
}

export function readUrl(value: unknown): string {
  if (typeof value === 'string' && /^https?:\/\//i.test(value.trim())) {
    return value.trim();
  }
  if (isRecord(value) && typeof value.link === 'string') {
    return value.link.trim();
  }
  return '';
}

function readNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function readTimestamp(value: unknown): number | null {
  const parsed = readNumber(value);
  // 飞书多维表格时间戳通常为 13 位毫秒（> 100000000000）
  return parsed !== null && parsed > 100000000000 ? parsed : null;
}

function readUserIds(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((item: unknown) => readNumber(item))
    .filter((item: number | null): item is number => item !== null)
    .map((item: number) => String(item));
}

function truncate(value: string, maxLength: number): string {
  return value.length > maxLength ? value.slice(0, maxLength) : value;
}

/**
 * 通用字段提取器：优先按候选列名匹配，若绑定的任意多维表格不含候选列名，则按模糊关键词或首列自动兜底
 */
function pickFieldValue(
  record: Record<string, unknown>,
  exactCandidates: string[],
  fuzzyKeywords: string[] = []
): { key: string; value: unknown } | null {
  for (const candidate of exactCandidates) {
    if (record[candidate] !== undefined && record[candidate] !== null && readText(record[candidate]) !== '') {
      return { key: candidate, value: record[candidate] };
    }
  }
  const keys = Object.keys(record);
  for (const kw of fuzzyKeywords) {
    const matchedKey = keys.find((k) => k.toLowerCase().includes(kw.toLowerCase()));
    if (matchedKey && record[matchedKey] !== undefined && readText(record[matchedKey]) !== '') {
      return { key: matchedKey, value: record[matchedKey] };
    }
  }
  return null;
}

function pickFirstTextColumn(record: Record<string, unknown>, excludeKeys: Set<string>): string {
  for (const [k, v] of Object.entries(record)) {
    if (excludeKeys.has(k)) continue;
    if (readTimestamp(v) !== null) continue;
    const txt = readText(v);
    if (txt && !/^https?:\/\//i.test(txt)) {
      excludeKeys.add(k);
      return txt;
    }
  }
  return '';
}

function pickAnyDate(record: Record<string, unknown>, candidates: string[]): string | null {
  for (const c of candidates) {
    const ts = readTimestamp(record[c]);
    if (ts !== null) return toBusinessDate(ts);
    const txt = readText(record[c]);
    if (/^\d{4}-\d{2}-\d{2}/.test(txt)) return txt.slice(0, 10);
  }
  for (const [k, v] of Object.entries(record)) {
    if (k.includes('日期') || k.includes('时间') || k.includes('截止') || k.toLowerCase().includes('date')) {
      const ts = readTimestamp(v);
      if (ts !== null) return toBusinessDate(ts);
      const txt = readText(v);
      if (/^\d{4}-\d{2}-\d{2}/.test(txt)) return txt.slice(0, 10);
    }
  }
  return null;
}

function summarizeRemainingFields(record: Record<string, unknown>, usedKeys: Set<string>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(record)) {
    if (usedKeys.has(k)) continue;
    if (readTimestamp(v) !== null) continue;
    const txt = readText(v);
    if (txt) {
      parts.push(`${k}：${txt}`);
    }
  }
  return parts.join('\n');
}

export function isStructuredDailyReviewRecord(record: Record<string, unknown>): boolean {
  return (
    record['复盘标题'] !== undefined ||
    record['今天做完的'] !== undefined ||
    record['还欠着的'] !== undefined ||
    record['明天先做三件'] !== undefined
  );
}

export function mapDailyReviewRow(
  item: BitableRecordItem,
  ownerUserId: string
): typeof dailyReview.$inferInsert {
  const { record } = item;
  const used = new Set<string>(['日期', '生成时间', '接收人']);

  const titleField = pickFieldValue(
    record,
    ['复盘标题', '报告标题', '标题', '名称', '主题', '项目', '事项'],
    ['标题', '名称', '主题', '项目', '款式', '客户', '单号']
  );
  if (titleField) used.add(titleField.key);

  const doneField = pickFieldValue(
    record,
    ['今天做完的', '已完成', '今日完成', '主要进展', '分析结论', '内容', '摘要'],
    ['完成', '进展', '结论', '成果', '内容', '摘要', '说明']
  );
  if (doneField) used.add(doneField.key);

  const pendingField = pickFieldValue(
    record,
    ['还欠着的', '待推进', '遗留事项', '风险点', '问题', '备注'],
    ['欠', '遗留', '待办', '风险', '问题', '卡点', '备注']
  );
  if (pendingField) used.add(pendingField.key);

  const tomorrowField = pickFieldValue(
    record,
    ['明天先做三件', '明日计划', '下一步计划', '后续动作', '建议'],
    ['明天', '明日', '下一步', '计划', '建议', '动作']
  );
  if (tomorrowField) used.add(tomorrowField.key);

  const statusField = pickFieldValue(
    record,
    ['推送状态', '状态', '进度', '阶段'],
    ['状态', '进度', '阶段']
  );
  if (statusField) used.add(statusField.key);

  const reviewDate = pickAnyDate(record, ['日期', '复盘日期', '统计日期', '创建时间']);
  const generatedAt = readTimestamp(record['生成时间']);

  const fallbackTitle =
    (titleField ? readText(titleField.value) : '') ||
    pickFirstTextColumn(record, used) ||
    `${reviewDate || todayInBusinessTimeZone()} 数据分析记录`;

  const fallbackSummary = summarizeRemainingFields(record, used);
  const doneText = (doneField ? readText(doneField.value) : '') || fallbackSummary;

  return {
    baseRecordId: item.id,
    ownerUserId,
    title: truncate(fallbackTitle, 255),
    reviewDate: reviewDate ?? todayInBusinessTimeZone(),
    doneText,
    pendingText: pendingField ? readText(pendingField.value) : '',
    tomorrowTop3: tomorrowField ? readText(tomorrowField.value) : '',
    completedCount: readNumber(record['完成数']) ?? (doneText ? 1 : 0),
    leftoverCount: readNumber(record['遗留数']) ?? (pendingField ? 1 : 0),
    pushStatus: truncate(statusField ? readText(statusField.value) : '已同步', 32),
    generatedAt: generatedAt === null ? new Date() : new Date(generatedAt),
    recipients: readUserIds(record['接收人']),
  };
}

export function mapWorkRecordRow(
  item: BitableRecordItem,
  ownerUserId: string
): typeof workRecord.$inferInsert {
  const { record } = item;
  const used = new Set<string>(['日期', '发生时间']);

  const titleField = pickFieldValue(
    record,
    ['事项', '标题', '名称', '工作内容', '任务', '款式', '项目', '客户'],
    ['事项', '标题', '名称', '内容', '任务', '款式', '项目', '客户', '单号']
  );
  if (titleField) used.add(titleField.key);

  const relatedField = pickFieldValue(
    record,
    ['关联对象', '项目', '客户', '部门', '分类', '所属模块'],
    ['关联', '对象', '客户', '部门', '品类', '供应商']
  );
  if (relatedField) used.add(relatedField.key);

  const actionField = pickFieldValue(
    record,
    ['我的动作', '详情', '说明', '备注', '进展', '结果'],
    ['动作', '详情', '说明', '备注', '进展', '结果', '描述']
  );
  if (actionField) used.add(actionField.key);

  const sourceField = pickFieldValue(
    record,
    ['来源', '渠道', '平台', '模块'],
    ['来源', '渠道', '模块']
  );
  if (sourceField) used.add(sourceField.key);

  const typeField = pickFieldValue(
    record,
    ['类型', '分类', '类别', '标签'],
    ['类型', '分类', '类别', '标签']
  );
  if (typeField) used.add(typeField.key);

  const statusField = pickFieldValue(
    record,
    ['状态', '进度', '阶段', '结果'],
    ['状态', '进度', '阶段']
  );
  if (statusField) used.add(statusField.key);

  const urlField = pickFieldValue(
    record,
    ['证据链接', '链接', '附件链接', 'URL'],
    ['链接', 'url', 'link']
  );
  if (urlField) used.add(urlField.key);

  const recordDate = pickAnyDate(record, ['日期', '发生日期', '创建日期']);
  const fallbackTitle =
    (titleField ? readText(titleField.value) : '') ||
    pickFirstTextColumn(record, used) ||
    `记录 #${item.id.slice(-6)}`;
  const extraSummary = summarizeRemainingFields(record, used);

  return {
    baseRecordId: item.id,
    ownerUserId,
    title: truncate(fallbackTitle, 255),
    relatedObject: truncate(relatedField ? readText(relatedField.value) : '', 255),
    myAction: (actionField ? readText(actionField.value) : '') || extraSummary,
    source: truncate(sourceField ? readText(sourceField.value) : '多维表格', 64),
    recordType: truncate(typeField ? readText(typeField.value) : '数据记录', 64),
    status: truncate(statusField ? readText(statusField.value) : '已记录', 64),
    recordDate: recordDate ?? todayInBusinessTimeZone(),
    timeText: truncate(readText(record['发生时间']), 32),
    evidenceUrl: urlField ? readUrl(urlField.value) : '',
  };
}

export function mapTrackedTodoRow(
  item: BitableRecordItem,
  ownerUserId: string
): typeof trackedTodo.$inferInsert {
  const { record } = item;
  const used = new Set<string>(['截止日期', '逾期天数']);

  const titleField = pickFieldValue(
    record,
    ['待办', '待办事项', '任务', '事项', '标题', '名称', '行动项'],
    ['待办', '任务', '事项', '标题', '名称', '跟进']
  );
  if (titleField) used.add(titleField.key);

  const statusField = pickFieldValue(
    record,
    ['状态', '完成状态', '进度', '阶段'],
    ['状态', '进度', '完成']
  );
  if (statusField) used.add(statusField.key);

  const sourceField = pickFieldValue(
    record,
    ['来源', '项目', '分类', '负责人', '部门'],
    ['来源', '项目', '分类', '负责人']
  );
  if (sourceField) used.add(sourceField.key);

  const urlField = pickFieldValue(
    record,
    ['链接', '证据链接', '详情链接'],
    ['链接', 'url', 'link']
  );
  if (urlField) used.add(urlField.key);

  const dueDate = pickAnyDate(record, ['截止日期', '计划完成日期', '到期日', '日期']);
  const fallbackTitle =
    (titleField ? readText(titleField.value) : '') ||
    pickFirstTextColumn(record, used) ||
    `待办 #${item.id.slice(-6)}`;

  return {
    baseRecordId: item.id,
    ownerUserId,
    title: truncate(fallbackTitle, 255),
    status: truncate(statusField ? readText(statusField.value) : '进行中', 64),
    source: truncate(sourceField ? readText(sourceField.value) : '多维表格', 64),
    dueDate,
    overdueDays: readNumber(record['逾期天数']),
    link: urlField ? readUrl(urlField.value) : '',
  };
}

/**
 * 当用户绑定的是任意性质的通用多维表格（而非固定「每日复盘」结构）时，
 * 自动对该表所有记录进行聚合分析，生成一篇今日「多维表格智能分析报告」
 */
export function buildAutoAnalysisReportFromRecords(
  items: BitableRecordItem[],
  ownerUserId: string
): typeof dailyReview.$inferInsert | null {
  if (items.length === 0) return null;

  const today = todayInBusinessTimeZone();
  const fieldNames = new Set<string>();
  const statusCounts = new Map<string, number>();
  const highlightLines: string[] = [];
  const pendingLines: string[] = [];

  for (const item of items) {
    const rec = item.record;
    Object.keys(rec).forEach((k) => fieldNames.add(k));

    const statusMatch = pickFieldValue(rec, ['状态', '进度', '阶段', '推送状态', '结果'], ['状态', '进度', '阶段']);
    const statusText = statusMatch ? readText(statusMatch.value) : '已记录';
    statusCounts.set(statusText, (statusCounts.get(statusText) ?? 0) + 1);

    const used = new Set<string>();
    const title = pickFirstTextColumn(rec, used) || `记录 #${item.id.slice(-4)}`;
    const summary = summarizeRemainingFields(rec, used).replace(/\n/g, ' · ');
    const line = summary ? `${title}（${truncate(summary, 80)}）` : title;

    if (/待|未|逾期|延期|卡点|异常|进行中|跟进/.test(statusText)) {
      if (pendingLines.length < 5) pendingLines.push(`${line} [${statusText}]`);
    } else {
      if (highlightLines.length < 5) highlightLines.push(`${line} [${statusText}]`);
    }
  }

  const statusSummary = Array.from(statusCounts.entries())
    .map(([k, v]) => `${k} ${v} 条`)
    .join('，');
  const colsPreview = Array.from(fieldNames).slice(0, 8).join('、');

  const doneText = [
    `共检索多维表格 ${items.length} 条记录（识别字段：${colsPreview}）。`,
    statusSummary ? `状态分布：${statusSummary}。` : '',
    ...highlightLines.map((l, idx) => `${idx + 1}. ${l}`),
  ]
    .filter(Boolean)
    .join('\n');

  const pendingText =
    pendingLines.length > 0
      ? pendingLines.map((l, idx) => `${idx + 1}. ${l}`).join('\n')
      : '当前表内暂无标记为逾期或异常的记录。';

  const tomorrowTop3 =
    pendingLines.length > 0
      ? `优先跟进上述 ${pendingLines.length} 项待推进记录，并在多维表格中更新最新状态。`
      : `继续维护多维表格数据（当前共 ${items.length} 条），工作台将每日自动同步最新分析。`;

  return {
    baseRecordId: `auto_report_${today}`,
    ownerUserId,
    title: `${today} 多维表格数据分析报告（共 ${items.length} 条）`,
    reviewDate: today,
    doneText,
    pendingText,
    tomorrowTop3,
    completedCount: highlightLines.length,
    leftoverCount: pendingLines.length,
    pushStatus: '自动分析',
    generatedAt: new Date(),
    recipients: [],
  };
}

export function toDailyReviewItem(
  row: typeof dailyReview.$inferSelect
): DailyReviewItem {
  const recipientIds: string[] = Array.isArray(row.recipients)
    ? (row.recipients as unknown[])
        .map((item: unknown) => (typeof item === 'string' ? item : readText(item)))
        .filter((item: string) => item.length > 0)
    : [];
  return {
    id: row.id,
    baseRecordId: row.baseRecordId,
    title: row.title ?? '',
    reviewDate: row.reviewDate ?? '',
    doneText: row.doneText ?? '',
    pendingText: row.pendingText ?? '',
    tomorrowTop3: row.tomorrowTop3 ?? '',
    completedCount: row.completedCount ?? 0,
    leftoverCount: row.leftoverCount ?? 0,
    pushStatus: row.pushStatus ?? '',
    generatedAt: row.generatedAt ? row.generatedAt.toISOString() : '',
    recipientIds,
  };
}

export function toWorkRecordItem(
  row: typeof workRecord.$inferSelect
): WorkRecordItem {
  return {
    id: row.id,
    baseRecordId: row.baseRecordId,
    title: row.title ?? '',
    relatedObject: row.relatedObject ?? '',
    myAction: row.myAction ?? '',
    source: row.source ?? '',
    recordType: row.recordType ?? '',
    status: row.status ?? '',
    recordDate: row.recordDate ?? '',
    timeText: row.timeText ?? '',
    evidenceUrl: row.evidenceUrl ?? '',
  };
}

export function toTrackedTodoItem(
  row: typeof trackedTodo.$inferSelect
): TrackedTodoItem {
  return {
    id: row.id,
    baseRecordId: row.baseRecordId,
    title: row.title ?? '',
    status: row.status ?? '',
    source: row.source ?? '',
    dueDate: row.dueDate ?? '',
    overdueDays: row.overdueDays ?? 0,
    link: row.link ?? '',
  };
}

export function toIsoOrEmpty(value: Date | null): string {
  return value ? value.toISOString() : '';
}
