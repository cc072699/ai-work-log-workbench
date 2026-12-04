# 汇黎个人工作台

## 应用概览

个人工作台（单页多 tab）：今日工作台、分析报告 / 每日复盘、我的待办、自由随手记、AI 智能助手，以及从飞书多维表格同步进来的个人数据。

- `client/src/pages/WorkbenchPage.tsx`：唯一页面入口，承载侧栏导航与各 tab（`client/src/app.tsx` index 路由）。
- `client/src/components/personal-review/*`：个人数据面板（复盘时间线、数据明细、待办跟踪、同步头部）。
- `client/src/api/workbench.ts`、`client/src/api/personal-data/index.ts`：前端数据访问（react-query）。
- `server/modules/workbench`：工作台业务，`workbench_state` 单表 jsonb 存储，按登录用户隔离。
- `server/modules/personal-data`：多维表格个人数据的同步、查询、定时任务与自动分析报告。
- `shared/api.interface.ts`：个人数据结构与状态常量；`shared/plugin-types.ts` 由插件实例生成，禁止手改。

## 数据与存储

Drizzle + Postgres，表结构以 `server/database/schema.ts` 为代码侧镜像（由 DDL 生成）：

| 表 | 用途 |
|---|---|
| `workbench_state` | 工作台整份状态（`user_id` 主键 + `payload` jsonb） |
| `personal_sync_config` | 个人数据同步配置（单行，`id = 1`） |
| `personal_sync_run` | 每次同步的运行记录与结果计数 |
| `daily_review` | 分析报告 / 每日复盘 |
| `work_record` | 多维表格数据明细 |
| `tracked_todo` | 待办跟踪 |

- 同步方向：Base → 应用库单向镜像，按 `base_record_id` 刷新（每次同步先清后写，事务包裹）。
- 查询上限：复盘 60 条、数据记录 200 条、待办 200 条，禁止无界查询。
- 不使用 `as any` 读取 jsonb；`workbench_state.payload` 读出后按 `WorkbenchData` 收窄。

## 插件实例

| 实例 | 插件 | 说明 |
|---|---|---|
| `ai_workbench_assistant` | `@official-plugins/ai-text-generate` | 前端 `capabilityClient.load(...).callStream('textGenerate', { prompt })`，流式 chunk 取 `content` |
| `base_daily_review` | `@official-plugins/feishu-bitable` | 主数据表，当前绑定「个人工作日志记录系统 / 个人工作日志」，可用 `searchRecords` 全量字段 |

- 可选子表 `base_work_record` / `base_tracked_todo` 未创建实例：服务端 `fetchAllSafe` 对未绑定的可选源按空数组降级，不报错。
- 多维表格同步走服务端 `CapabilityService`；AI 对话走前端 `capabilityClient`。禁止 Mock 插件返回。
- 绑定的表格更换后需重新核对 `searchRecords` 字段，`personal-data.mapper.ts` 会自动识别任意字段结构并生成分析报告。

## 设计规范

### 场景约束

- 产品定位：每位同事每天用它把飞书多维表格里的业务台账、分析报告、工作记录和待办收进一张私人台面，用起来像摊在案头的一叠当日工作卡。
- 应用类型：个人工具；仅本人可见、长期累积。
- 使用者与场合：工位与手机，每天开工与收工各看一次；信息密度中低。
- 视觉主角：最新一天的复盘卡（日期、今天做完的、还欠着的、明天先做三件）。
- 页面结构：全局左侧栏 + 页面 tab；已有 5 个并列模块需要持续切换。
- 应用身份：不展示（侧栏已有「<姓名>的工作台」）。

### 视觉方向：案头纸卡 · 暖灰

| 项 | 取值 | 用途 |
|---|---|---|
| 背景 | `hsl(40 18% 96%)` | 页面底色 |
| 正文 | `hsl(220 14% 14%)` | 标题与正文 |
| 主色 | `hsl(24 10% 16%)` | 主操作按钮、选中态 |
| 强调色 | `hsl(32 92% 44%)` | 少量点缀：当前 tab、关键数字 |
| 边框 | `hsl(30 8% 88%)` | 卡片边框、分隔线 |
| 语义色 | 逾期 `--status-overdue` / 预警 `--status-warning` / 完成 `--status-done` | 状态标签、逾期天数 |
| 字体 | 系统无衬线（`--font-sans`）；数字等宽 `.tnum` | |
| 圆角 | 卡片 `rounded-2xl`，内部元素 `rounded-xl`，标签 `rounded-full` | |
| 阴影 | 卡片轻阴影；浮层 `shadow-md` | |
| 字号阶梯 | 11 / 12 / 13 / 14 / 18 / 24px | 辅助 / 表格 / 正文 / 小标题 / 区块标题 / 页标题 |
| 点睛样式 | 复盘卡左侧 3px 竖条按当日状态着色 | 只属于每日复盘 |
| 动效 | 入场 `.rise` 淡入上移 0.35s；尊重 `prefers-reduced-motion` | |

### 间距

- 页面内边距 `p-5 md:p-8`。
- 卡片内边距统一 `p-4`，大卡片 `p-5`；父容器已有内边距时子容器不再叠加。
- 并列卡片 `gap-3`（紧凑）/ `gap-4`（常规），区块之间 `space-y-5`。
- 内容不贴容器边缘。

### 页面实现约束

- 颜色、字体、圆角只用 `tailwind-theme.css` 变量与现有 stone/amber 语义类；状态标签统一用三个 `--status-*` 变量。
- 金额、日期、计数加 `.tnum`；页面区块标题字号不超过 18px。
- 悬停：卡片底色加深一档并换边框色；列表行悬停只加深底色，不上浮。
- 操作要有看得见的反馈：同步按钮 loading、同步完成后同步时间就地变化、开关状态保留。
- 圆角一个页面不超过 3 种；图标尺寸跟文字走。
- 空态、加载态、失败态与主界面同一套视觉：加载用同构 `Skeleton`，空态说明原因与下一步，失败态给重试。
- 文案按功能写：页面标题「每日复盘」，按钮「立即同步」「绑定为我的个人数据」，同一动作全流程同名。
- 375px 宽无横向滚动；统计卡片由 4 列降为 2 列。

## 平台约定

- 前端请求统一 `axiosForBackend`，禁止 `fetch`；后端身份读 `req.userContext`。
- 日志：前端 `logger`（禁止 console），后端 NestJS `Logger`。
- 路径别名 `@client/` `@server/` `@shared/`；`app.tsx`、`app.module.ts` 为聚合入口。
