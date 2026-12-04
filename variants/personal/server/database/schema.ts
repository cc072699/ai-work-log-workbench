/* eslint-disable */
/** auto generated, do not edit */
import { sql } from 'drizzle-orm';
import { boolean, date, index, integer, jsonb, pgTable, text, uniqueIndex, uuid, varchar, customType } from "drizzle-orm/pg-core"

export const customTimestamptz = customType<{
  data: Date;
  driverData: string;
  config: { precision?: number };
}>({
  dataType(config) {
    const precision = typeof config?.precision !== 'undefined'
      ? ` (${config.precision})`
      : '';
    return `timestamptz${precision}`;
  },
  toDriver(value: Date | string | number) {
    if (value == null) return value as any;
    if (typeof value === 'number') return new Date(value).toISOString();
    if (typeof value === 'string') return value;
    if (value instanceof Date) return value.toISOString();
    throw new Error('Invalid timestamp value');
  },
  fromDriver(value: string | Date): Date {
    if (value instanceof Date) return value;
    return new Date(value);
  },
});

export const userProfile = customType<{
  data: string;
  driverData: string;
}>({
  dataType() {
    return 'user_profile';
  },
  toDriver(value: string) {
    return sql`ROW(${value})::user_profile`;
  },
  fromDriver(value: string) {
    const [userId] = value.slice(1, -1).split(',');
    return userId.trim();
  },
});

export type FileAttachment = {
  bucket_id: string;
  file_path: string;
};

export const fileAttachment = customType<{
  data: FileAttachment;
  driverData: string;
}>({
  dataType() {
    return 'file_attachment';
  },
  toDriver(value: FileAttachment) {
    return sql`ROW(${value.bucket_id},${value.file_path})::file_attachment`;
  },
  fromDriver(value: string): FileAttachment {
    const [bucketId, filePath] = value.slice(1, -1).split(',');
    return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
  },
});

export function escapeLiteral(str: string): string {
  return "'" + str.replace(/'/g, "''") + "'";
}

export const userProfileArray = customType<{
  data: string[];
  driverData: string;
}>({
  dataType() {
    return 'user_profile[]';
  },
  toDriver(value: string[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::user_profile[]`;
    }
    const elements = value.map(id => `ROW(${escapeLiteral(id)})::user_profile`).join(',');
    return sql.raw(`ARRAY[${elements}]::user_profile[]`);
  },
  fromDriver(value: string): string[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => m.slice(1, -1).split(',')[0].trim());
  },
});

export const fileAttachmentArray = customType<{
  data: FileAttachment[];
  driverData: string;
}>({
  dataType() {
    return 'file_attachment[]';
  },
  toDriver(value: FileAttachment[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::file_attachment[]`;
    }
    const elements = value.map(f =>
      `ROW(${escapeLiteral(f.bucket_id)},${escapeLiteral(f.file_path)})::file_attachment`
    ).join(',');
    return sql.raw(`ARRAY[${elements}]::file_attachment[]`);
  },
  fromDriver(value: string): FileAttachment[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => {
      const [bucketId, filePath] = m.slice(1, -1).split(',');
      return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
    });
  },
});

export const personalSyncRun = pgTable("personal_sync_run", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerUserId: varchar("owner_user_id", { length: 128 }).notNull(),
  triggerType: varchar("trigger_type", { length: 32 }).notNull(),
  status: varchar("status", { length: 32 }).notNull(),
  reviewCount: integer("review_count").notNull().default(0),
  workCount: integer("work_count").notNull().default(0),
  todoCount: integer("todo_count").notNull().default(0),
  message: text("message"),
  startedAt: customTimestamptz("started_at", { precision: 6 }).notNull().default(sql`now()`),
  finishedAt: customTimestamptz("finished_at", { precision: 6 }),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_personal_sync_run_owner").on(table.ownerUserId, table.startedAt),
]);

export const personalSyncConfig = pgTable("personal_sync_config", {
  id: integer("id").primaryKey(),
  ownerUserId: varchar("owner_user_id", { length: 128 }),
  baseToken: varchar("base_token", { length: 64 }).notNull(),
  baseUrl: text("base_url").notNull(),
  autoSync: boolean("auto_sync").notNull().default(true),
  lastSyncAt: customTimestamptz("last_sync_at", { precision: 6 }),
  lastSyncStatus: varchar("last_sync_status", { length: 32 }),
  lastSyncMessage: text("last_sync_message"),
  lastSyncTrigger: varchar("last_sync_trigger", { length: 32 }),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
});

export const trackedTodo = pgTable("tracked_todo", {
  id: uuid("id").primaryKey().defaultRandom(),
  baseRecordId: varchar("base_record_id", { length: 64 }).notNull().unique(),
  ownerUserId: varchar("owner_user_id", { length: 128 }).notNull(),
  title: varchar("title", { length: 255 }),
  status: varchar("status", { length: 64 }),
  source: varchar("source", { length: 64 }),
  dueDate: date("due_date"),
  overdueDays: integer("overdue_days"),
  link: text("link"),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("uq_tracked_todo_base_record").on(table.baseRecordId),
  index("idx_tracked_todo_owner_status").on(table.ownerUserId, table.status, table.dueDate),
]);

export const workRecord = pgTable("work_record", {
  id: uuid("id").primaryKey().defaultRandom(),
  baseRecordId: varchar("base_record_id", { length: 64 }).notNull().unique(),
  ownerUserId: varchar("owner_user_id", { length: 128 }).notNull(),
  title: varchar("title", { length: 255 }),
  relatedObject: varchar("related_object", { length: 255 }),
  myAction: text("my_action"),
  source: varchar("source", { length: 64 }),
  recordType: varchar("record_type", { length: 64 }),
  status: varchar("status", { length: 64 }),
  recordDate: date("record_date"),
  timeText: varchar("time_text", { length: 32 }),
  evidenceUrl: text("evidence_url"),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("uq_work_record_base_record").on(table.baseRecordId),
  index("idx_work_record_owner_date").on(table.ownerUserId, table.recordDate),
]);

export const dailyReview = pgTable("daily_review", {
  id: uuid("id").primaryKey().defaultRandom(),
  baseRecordId: varchar("base_record_id", { length: 64 }).notNull().unique(),
  ownerUserId: varchar("owner_user_id", { length: 128 }).notNull(),
  title: varchar("title", { length: 255 }),
  reviewDate: date("review_date"),
  doneText: text("done_text"),
  pendingText: text("pending_text"),
  tomorrowTop3: text("tomorrow_top3"),
  completedCount: integer("completed_count"),
  leftoverCount: integer("leftover_count"),
  pushStatus: varchar("push_status", { length: 32 }),
  generatedAt: customTimestamptz("generated_at", { precision: 6 }),
  /**
   * @type string[]
   */
  recipients: jsonb("recipients"),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("uq_daily_review_base_record").on(table.baseRecordId),
  index("idx_daily_review_owner_date").on(table.ownerUserId, table.reviewDate),
]);

export const workbenchState = pgTable("workbench_state", {
  userId: varchar("user_id", { length: 128 }).primaryKey(),
  payload: jsonb("payload").notNull(),
  updatedAt: customTimestamptz("updated_at", { precision: 6 }).notNull().default(sql`now()`),
});

// table aliases
export const dailyReviewTable = dailyReview;
export const personalSyncConfigTable = personalSyncConfig;
export const personalSyncRunTable = personalSyncRun;
export const trackedTodoTable = trackedTodo;
export const workRecordTable = workRecord;
export const workbenchStateTable = workbenchState;
