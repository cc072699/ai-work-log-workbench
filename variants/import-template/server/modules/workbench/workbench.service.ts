import crypto from 'crypto';
import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { desc, eq } from 'drizzle-orm';
import { dailyReview, trackedTodo, workbenchState, workRecord } from '@server/database/schema';
import type { WorkbenchData, WorkbenchProfile } from './workbench.types';

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysStr(days: number): string {
  const dt = new Date(Date.now() + days * 86400000);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

@Injectable()
export class WorkbenchService {
  constructor(@Inject(DRIZZLE_DATABASE) private readonly db: PostgresJsDatabase) {}

  private createDefaultData(userId: string, userName: string): WorkbenchData {
    const displayName = userName || '汇黎同事';

    return {
      profile: {
        userId,
        name: displayName,
        role: '汇黎服饰 · 通用岗',
        department: '汇黎服饰',
        bannerId: 'atelier',
        customBannerUrl: '',
        showCareMessages: true,
        customCareMessages: [
          '工作再忙，也别忘了按时吃午饭呀 🍱',
          '喝口温水，起身舒展一下肩颈吧 ☕',
          '每一份用心的细节，都会变成好作品 ✨',
        ],
        visibleNavs: ['today', 'todos', 'notes', 'sync', 'assistant'],
      },
      directions: [
        { id: 'dir-inspiration', name: '灵感闪念', emoji: '💡', color: 'amber' },
        { id: 'dir-memo', name: '工作备忘', emoji: '📌', color: 'sky' },
        { id: 'dir-record', name: '随手记录', emoji: '📝', color: 'indigo' },
        { id: 'dir-life', name: '生活与心情', emoji: '🌿', color: 'rose' },
      ],
      notes: [
        {
          id: `note-${crypto.randomUUID().slice(0, 8)}`,
          directionId: 'dir-inspiration',
          title: `欢迎使用你的专属工作台，${displayName}`,
          content:
            '这里是你自己的图文随手记空间。你可以自定义记录方向、上传图片，也可以随时用上方的 AI 能力一键整理成今日总结或待办。',
          images: [],
          tags: ['开箱指南'],
          pinned: true,
          createdAt: new Date().toISOString(),
        },
      ],
      todos: [],
      sources: {
        lastSyncAt: '',
        mode: 'miaoda-feishu-real',
        monitoredChats: [],
        monitoredDocs: [],
        rawSnippets: [],
      },
      briefings: [],
      chatHistory: [
        {
          id: 'msg-welcome',
          role: 'assistant',
          content: `你好 ${displayName}！我是已关联你「飞书多维表格主数据」的专属 AI 助手 ✨\n我已经实时同步了你多维表格中的分析报告、数据记录、待办跟踪与个人随手记，可以随时帮你生成汇报、按多维表格优先级梳理待办、检索记录，或陪你一起 DIY 改造工作台！`,
          createdAt: new Date().toISOString(),
        },
      ],
    };
  }

  /**
   * 将飞书多维表格主数据（tracked_todo / daily_review / work_record）自动同步合并到工作台「我的待办」中，
   * 使「今日工作台 · 今天先做这三件」「今日待办进度」与「我的待办」真正以多维表格为主数据驱动。
   */
  private async syncTodosFromBitableMasterData(data: WorkbenchData): Promise<boolean> {
    try {
      const [btTodos, btReviews, btWorks] = await Promise.all([
        this.db.select().from(trackedTodo).orderBy(desc(trackedTodo.overdueDays)).limit(100),
        this.db.select().from(dailyReview).orderBy(desc(dailyReview.reviewDate)).limit(3),
        this.db.select().from(workRecord).orderBy(desc(workRecord.recordDate)).limit(50),
      ]);

      const existingById = new Map((data.todos || []).map((t) => [t.id, t]));
      const manualTodos = (data.todos || []).filter((t) => !t.id.startsWith('bitable-'));
      const masterTodos: WorkbenchData['todos'] = [];

      if (btTodos.length > 0) {
        for (const row of btTodos) {
          const id = `bitable-todo-${row.baseRecordId}`;
          const prev = existingById.get(id);
          const isDoneInBitable = /已完成|完成|done|closed|已结项/i.test(row.status || '');
          const overdue = Number(row.overdueDays ?? 0);
          const priority: 'high' | 'medium' | 'low' =
            overdue > 0 || /高|紧急|重要|逾期/.test(row.status || '') ? 'high' : 'medium';

          // 若用户在工作台手动勾选了完成，保留完成态；否则以多维表格状态为准
          const status: 'todo' | 'done' =
            isDoneInBitable || prev?.status === 'done' ? 'done' : 'todo';

          masterTodos.push({
            id,
            title: row.title || `多维表格待办 #${row.baseRecordId.slice(-4)}`,
            priority,
            status,
            dueDate: row.dueDate || getTodayStr(),
            source: `多维表格主数据 · ${row.source || '待办跟踪'}${overdue > 0 ? `（逾期 ${overdue} 天）` : ''}`,
            sourceType: 'bitable',
            aiReason:
              overdue > 0
                ? `多维表格主数据提示：已逾期 ${overdue} 天，建议优先闭环`
                : '来自多维表格主数据实时同步',
            createdAt: prev?.createdAt || new Date().toISOString(),
          });
        }
      } else if (btReviews.length > 0 || btWorks.length > 0) {
        // 若客户只绑定了单张通用表（无独立 tracked_todo 子表），自动从最新分析报告的「明日优先 / 待推进」或未完成记录提取主数据待办
        const latestRev = btReviews[0];
        const rawLines = [
          ...(latestRev?.tomorrowTop3 ? latestRev.tomorrowTop3.split(/\r?\n|；|;/) : []),
          ...(latestRev?.pendingText ? latestRev.pendingText.split(/\r?\n|；|;/) : []),
        ]
          .map((l) => l.replace(/^[\s\-•*\d.、）)]+/, '').trim())
          .filter((l) => l.length >= 4 && !/暂无标记为逾期/.test(l))
          .slice(0, 6);

        rawLines.forEach((line, idx) => {
          const hash = crypto.createHash('md5').update(line).digest('hex').slice(0, 8);
          const id = `bitable-rev-${hash}`;
          const prev = existingById.get(id);
          const isOverdue = /逾期|到期|急/.test(line);
          masterTodos.push({
            id,
            title: line.slice(0, 80),
            priority: idx < 2 || isOverdue ? 'high' : 'medium',
            status: prev?.status === 'done' ? 'done' : 'todo',
            dueDate: getTodayStr(),
            source: '多维表格主数据 · 分析报告提取',
            sourceType: 'bitable',
            aiReason: isOverdue ? '多维表格主数据标记为逾期/重点跟进项' : '来自多维表格明日优先与待推进事项',
            createdAt: prev?.createdAt || new Date().toISOString(),
          });
        });
      }

      if (masterTodos.length === 0) {
        return false;
      }

      // 将未完成的高优多维表格主数据待办与个人手动待办合并排序
      const combined = [...masterTodos, ...manualTodos];
      const weight: Record<string, number> = { high: 3, medium: 2, low: 1 };
      combined.sort((a, b) => {
        if (a.status !== b.status) return a.status === 'done' ? 1 : -1;
        const wDiff = (weight[b.priority] || 1) - (weight[a.priority] || 1);
        if (wDiff !== 0) return wDiff;
        return String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'));
      });

      const prevJson = JSON.stringify(data.todos || []);
      const nextJson = JSON.stringify(combined);
      if (prevJson !== nextJson) {
        data.todos = combined;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  async getOrCreateWorkspace(userId: string, userName: string): Promise<WorkbenchData> {
    const rows = await this.db
      .select()
      .from(workbenchState)
      .where(eq(workbenchState.userId, userId))
      .limit(1);

    if (rows.length > 0) {
      const existing = rows[0].payload as WorkbenchData;
      let changed = false;
      // 清理早期版本遗留的示例假来源数据
      if (existing.sources?.mode !== 'miaoda-feishu-real') {
        existing.sources = {
          lastSyncAt: '',
          mode: 'miaoda-feishu-real',
          monitoredChats: [],
          monitoredDocs: [],
          rawSnippets: [],
        };
        existing.briefings = [];
        changed = true;
      }
      // 更新旧版欢迎语为多维表格主数据说明
      if (
        existing.chatHistory?.[0]?.id === 'msg-welcome' &&
        existing.chatHistory[0].content.includes('群聊与文档聚合')
      ) {
        existing.chatHistory[0].content = `你好 ${existing.profile?.name || userName}！我是已关联你「飞书多维表格主数据」的专属 AI 助手 ✨\n我已经实时同步了你多维表格中的分析报告、数据记录、待办跟踪与个人随手记，可以随时帮你生成汇报、按多维表格优先级梳理待办、检索记录，或陪你一起 DIY 改造工作台！`;
        changed = true;
      }
      // 清理早期版本遗留的 3 条示例假待办
      const legacySources = new Set(['群聊：2026春装打样沟通群', '云文档：汇黎服饰周度供应链协同表']);
      const filteredTodos = (existing.todos || []).filter(
        (t) => !legacySources.has(t.source) && t.title !== '整理电商详情页上新卖点文案（3 个主推款）'
      );
      if (filteredTodos.length !== (existing.todos || []).length) {
        existing.todos = filteredTodos;
        changed = true;
      }
      const syncedFromBitable = await this.syncTodosFromBitableMasterData(existing);
      if (syncedFromBitable) {
        changed = true;
      }
      if (changed) {
        await this.saveWorkspace(userId, existing);
      }
      return existing;
    }

    const initial = this.createDefaultData(userId, userName);
    await this.syncTodosFromBitableMasterData(initial);
    await this.db.insert(workbenchState).values({
      userId,
      payload: initial,
    });
    return initial;
  }

  private async saveWorkspace(userId: string, data: WorkbenchData): Promise<WorkbenchData> {
    await this.db
      .insert(workbenchState)
      .values({ userId, payload: data })
      .onConflictDoUpdate({
        target: workbenchState.userId,
        set: { payload: data, updatedAt: new Date() },
      });
    return data;
  }

  async updateProfile(userId: string, userName: string, updates: Partial<WorkbenchProfile>) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    data.profile = { ...data.profile, ...updates, userId };
    await this.saveWorkspace(userId, data);
    return { profile: data.profile };
  }

  async addDirection(userId: string, userName: string, body: { name: string; emoji?: string; color?: string }) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    const dir = {
      id: `dir-${crypto.randomUUID().slice(0, 8)}`,
      name: String(body.name || '新方向').trim(),
      emoji: body.emoji || '✨',
      color: body.color || 'indigo',
    };
    data.directions.push(dir);
    await this.saveWorkspace(userId, data);
    return { direction: dir, directions: data.directions };
  }

  async deleteDirection(userId: string, userName: string, id: string) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    data.directions = data.directions.filter((d) => d.id !== id);
    await this.saveWorkspace(userId, data);
    return { directions: data.directions };
  }

  async addNote(
    userId: string,
    userName: string,
    body: { title?: string; content?: string; directionId?: string; images?: string[]; tags?: string[] }
  ) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    const note = {
      id: `note-${crypto.randomUUID().slice(0, 8)}`,
      directionId: body.directionId || data.directions[0]?.id || 'dir-memo',
      title: String(body.title || (body.content || '').slice(0, 22)).trim(),
      content: String(body.content || '').trim(),
      images: Array.isArray(body.images) ? body.images : [],
      tags: Array.isArray(body.tags) ? body.tags : [],
      pinned: false,
      createdAt: new Date().toISOString(),
    };
    data.notes.unshift(note);
    await this.saveWorkspace(userId, data);
    return { note, notes: data.notes };
  }

  async deleteNote(userId: string, userName: string, id: string) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    data.notes = data.notes.filter((n) => n.id !== id);
    await this.saveWorkspace(userId, data);
    return { notes: data.notes };
  }

  async aiTransformNotes(userId: string, userName: string, noteIds: string[], mode: string) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    const dirMap = new Map(data.directions.map((d) => [d.id, `${d.emoji} ${d.name}`]));
    const selected =
      Array.isArray(noteIds) && noteIds.length > 0
        ? data.notes.filter((n) => noteIds.includes(n.id))
        : data.notes;

    if (selected.length === 0) {
      return { result: '当前还没有选中的随手记内容，先写几条灵感或工作记录吧 ✨', suggestedTodos: [] };
    }

    const lines = selected.map((n) => `- 【${dirMap.get(n.directionId) || '随手记'}】${n.title}：${n.content}`);

    if (mode === 'action_items') {
      const suggestedTodos = selected.slice(0, 4).map((n) => ({
        title: `跟进「${n.title.slice(0, 28)}」`,
        priority: 'medium',
        source: '妙搭 AI 随手记拆解',
      }));
      return {
        result: `妙搭 AI 已从 ${selected.length} 条随手记中为你拆解出以下行动建议：\n\n${suggestedTodos
          .map((t, i) => `${i + 1}. ${t.title}`)
          .join('\n')}`,
        suggestedTodos,
      };
    }

    if (mode === 'polish_message') {
      return {
        result: `【可直接发送的飞书沟通话术】\n\n各位同事/伙伴好，同步一下最新进度与细节：\n${selected
          .map((n, i) => `${i + 1}）关于「${n.title}」：${n.content}`)
          .join('\n')}\n\n以上请查收，如有需要补充或调整的地方随时沟通，辛苦啦！`,
        suggestedTodos: [],
      };
    }

    return {
      result: `🌙 **今日工作总结（由妙搭 AI 随手记智能生成）**\n\n今日共沉淀 ${selected.length} 条关键记录：\n${lines.join(
        '\n'
      )}\n\n✅ **明日优先关注**：把已记录的待确认项同步相关群聊，保持轻盈高效！`,
      suggestedTodos: [],
    };
  }

  async addTodo(
    userId: string,
    userName: string,
    body: { title: string; priority?: 'high' | 'medium' | 'low'; dueDate?: string; source?: string }
  ) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    const todo = {
      id: `todo-${crypto.randomUUID().slice(0, 8)}`,
      title: String(body.title).trim(),
      priority: body.priority || 'medium',
      status: 'todo' as const,
      dueDate: body.dueDate || getTodayStr(),
      source: body.source || '个人随手记/手动创建',
      sourceType: 'manual',
      aiReason: '',
      createdAt: new Date().toISOString(),
    };
    data.todos.unshift(todo);
    await this.saveWorkspace(userId, data);
    return { todo, todos: data.todos };
  }

  async updateTodo(userId: string, userName: string, id: string, updates: Record<string, unknown>) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    data.todos = data.todos.map((t) => (t.id === id ? { ...t, ...updates, id } : t));
    await this.saveWorkspace(userId, data);
    return { todos: data.todos };
  }

  async deleteTodo(userId: string, userName: string, id: string) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    data.todos = data.todos.filter((t) => t.id !== id);
    await this.saveWorkspace(userId, data);
    return { todos: data.todos };
  }

  async aiRankTodos(userId: string, userName: string) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    const pending = data.todos.filter((t) => t.status !== 'done');
    const done = data.todos.filter((t) => t.status === 'done');
    const weight: Record<string, number> = { high: 3, medium: 2, low: 1 };
    const sorted = [...pending]
      .sort((a, b) => {
        const wDiff = (weight[b.priority] || 1) - (weight[a.priority] || 1);
        if (wDiff !== 0) return wDiff;
        return String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'));
      })
      .map((t, idx) => ({
        ...t,
        aiReason:
          idx === 0
            ? '妙搭 AI 建议今日第一件事：优先级与时间紧迫度最高'
            : t.aiReason || (t.priority === 'high' ? '高优先级事项，建议今日闭环' : '按节奏推进即可'),
      }));

    data.todos = [...sorted, ...done];
    await this.saveWorkspace(userId, data);
    return { todos: data.todos };
  }

  async bindChats(userId: string, userName: string, chats: { id: string; name: string }[]) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    data.sources.monitoredChats = (chats || []).map((c) => ({
      id: c.id,
      name: c.name,
      enabled: true,
      unreadCount: 0,
    }));
    await this.saveWorkspace(userId, data);
    return { sources: data.sources };
  }

  async addDoc(userId: string, userName: string, body: { title: string; url?: string }) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    const doc = {
      id: `doc-${crypto.randomUUID().slice(0, 8)}`,
      title: String(body.title || body.url || '飞书云文档').trim(),
      updatedAt: new Date().toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
      enabled: true,
    };
    data.sources.monitoredDocs.unshift(doc);
    await this.saveWorkspace(userId, data);
    return { sources: data.sources };
  }

  async removeDoc(userId: string, userName: string, id: string) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    data.sources.monitoredDocs = data.sources.monitoredDocs.filter((d) => d.id !== id);
    await this.saveWorkspace(userId, data);
    return { sources: data.sources };
  }

  async toggleSource(userId: string, userName: string, kind: 'chat' | 'doc', id: string) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    if (kind === 'chat') {
      data.sources.monitoredChats = data.sources.monitoredChats.map((c) =>
        c.id === id ? { ...c, enabled: !c.enabled } : c
      );
    } else {
      data.sources.monitoredDocs = data.sources.monitoredDocs.map((d) =>
        d.id === id ? { ...d, enabled: !d.enabled } : d
      );
    }
    await this.saveWorkspace(userId, data);
    return { sources: data.sources };
  }

  async addSnippet(userId: string, userName: string, body: { sourceName?: string; content: string }) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    data.sources.rawSnippets.unshift({
      id: `snip-${Date.now()}`,
      sourceName: body.sourceName || '群聊：日常工作同步',
      sourceType: 'chat',
      author: '同事',
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      content: body.content,
    });
    await this.saveWorkspace(userId, data);
    return { sources: data.sources };
  }

  async runSync(userId: string, userName: string) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    data.sources.lastSyncAt = new Date().toISOString();
    const todayStr = getTodayStr();
    const activeSnippets = data.sources.rawSnippets || [];
    const pendingTodos = data.todos.filter((t) => t.status !== 'done');
    const existingTitles = new Set(data.todos.map((t) => t.title));
    const actionKeywords = /(需要|请|确认|复核|补充|截单|周五前|今天|明日|明天|安排|核对)/;

    const extractedTodos = [];
    for (const s of activeSnippets) {
      if (actionKeywords.test(s.content)) {
        const candidateTitle = s.content
          .replace(/@全体成员\s*/g, '')
          .split(/[。；！]/)[0]
          .trim()
          .slice(0, 48);
        if (candidateTitle && !existingTitles.has(candidateTitle)) {
          extractedTodos.push({
            id: `ext-${Date.now()}-${extractedTodos.length}`,
            title: candidateTitle,
            priority: (/今天|17:00|急|截单/.test(s.content) ? 'high' : 'medium') as 'high' | 'medium',
            source: s.sourceName,
            adopted: false,
          });
        }
      }
    }

    const enabledChats = data.sources.monitoredChats.filter((c) => c.enabled);
    const enabledDocs = data.sources.monitoredDocs.filter((d) => d.enabled);
    const highCount = pendingTodos.filter((t) => t.priority === 'high').length;
    const urgentSnippet = activeSnippets.find((s) => /17:00|今天|截单|逾期/.test(s.content));
    const summary =
      enabledChats.length === 0 && enabledDocs.length === 0 && activeSnippets.length === 0
        ? `你目前还没有绑定飞书群聊或云文档，先点击上方选择你自己的飞书群聊吧！当前你已记录 ${data.notes.length} 条随手记、${pendingTodos.length} 条待办。`
        : `已为你聚合 ${enabledChats.length} 个已绑定飞书群聊、${enabledDocs.length} 份云文档及 ${data.notes.length} 条个人随手记。当前共有 ${pendingTodos.length} 条待办（其中 ${highCount} 条高优先级），建议优先推进核心事项 ✨`;
    const newBriefing = {
      id: `brief-${todayStr}-${Date.now()}`,
      date: todayStr,
      summary,
      highlights: activeSnippets.slice(0, 4).map((s) => {
        const cleanSource = s.sourceName.replace(/^(群聊|云文档)：/, '');
        return `【${cleanSource}】${s.content.slice(0, 52)}${s.content.length > 52 ? '...' : ''}`;
      }),
      risks: [
        urgentSnippet
          ? `关注时间节点：${urgentSnippet.sourceName} 提及「${urgentSnippet.content.slice(0, 36)}...」`
          : '今日节奏平稳，记得留出 15 分钟整理随手记与明日计划。',
      ],
      extractedTodos: extractedTodos.slice(0, 4),
      generatedAt: new Date().toISOString(),
      mode: 'miaoda-ai',
    };

    data.briefings.unshift(newBriefing);
    data.briefings = data.briefings.slice(0, 14);
    await this.saveWorkspace(userId, data);

    return {
      briefing: newBriefing,
      briefings: data.briefings,
      sources: data.sources,
    };
  }

  async runScheduledSyncForAllUsers(): Promise<number> {
    const rows = await this.db.select().from(workbenchState);
    let updated = 0;
    for (const row of rows) {
      const payload = row.payload as WorkbenchData;
      const userName = payload?.profile?.name || '汇黎同事';
      await this.runSync(row.userId, userName);
      updated += 1;
    }
    return updated;
  }

  async adoptTodo(userId: string, userName: string, briefingId: string, extractedId: string) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    const briefing = data.briefings.find((b) => b.id === briefingId);
    const ext = briefing?.extractedTodos.find((e) => e.id === extractedId);
    if (ext && !ext.adopted) {
      ext.adopted = true;
      data.todos.unshift({
        id: `todo-${crypto.randomUUID().slice(0, 8)}`,
        title: ext.title,
        priority: ext.priority || 'medium',
        status: 'todo',
        dueDate: getTodayStr(),
        source: ext.source || 'AI 今日简报提取',
        sourceType: 'ai',
        aiReason: '从今日群聊/文档自动检索采纳',
        createdAt: new Date().toISOString(),
      });
      await this.saveWorkspace(userId, data);
    }
    return { todos: data.todos, briefings: data.briefings };
  }

  async getAiContext(userId: string, userName: string) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    const [btReviews, btWorks, btTodos] = await Promise.all([
      this.db.select().from(dailyReview).orderBy(desc(dailyReview.reviewDate)).limit(5),
      this.db.select().from(workRecord).orderBy(desc(workRecord.recordDate)).limit(25),
      this.db.select().from(trackedTodo).orderBy(desc(trackedTodo.overdueDays)).limit(30),
    ]);

    const pendingTodos = data.todos.filter((t) => t.status !== 'done');
    const doneTodos = data.todos.filter((t) => t.status === 'done');

    const reviewsText =
      btReviews.length > 0
        ? btReviews
            .map(
              (r) =>
                `- [${r.reviewDate || '近期'}] ${r.title}\n  已完成：${(r.doneText || '无').slice(0, 260)}\n  待推进/遗留：${(r.pendingText || '无').slice(0, 220)}\n  明日优先：${(r.tomorrowTop3 || '无').slice(0, 220)}`
            )
            .join('\n')
        : '暂无分析报告记录';

    const worksText =
      btWorks.length > 0
        ? btWorks
            .map(
              (w) =>
                `- [${w.recordDate || '近期'} ${w.timeText || ''}] ${w.title} | 对象：${w.relatedObject || '-'} | 状态：${w.status || '-'} | 详情：${(w.myAction || '-').slice(0, 120)}`
            )
            .join('\n')
        : '暂无工作记录明细';

    const todosText =
      pendingTodos.length > 0
        ? pendingTodos
            .map(
              (t, i) =>
                `${i + 1}. [${t.priority === 'high' ? '高优' : t.priority === 'medium' ? '常规' : '低优'}] ${t.title} | 截止：${t.dueDate || '未定'} | 来源：${t.source}`
            )
            .join('\n')
        : '当前无未完成待办';

    const notesText =
      data.notes.length > 0
        ? data.notes
            .slice(0, 8)
            .map((n) => `- ${n.title}：${(n.content || '').slice(0, 140)}`)
            .join('\n')
        : '暂无随手记';

    return {
      userName: data.profile.name,
      role: data.profile.role,
      today: getTodayStr(),
      stats: {
        reviewCount: btReviews.length,
        workCount: btWorks.length,
        trackedTodoCount: btTodos.length,
        pendingTodoCount: pendingTodos.length,
        doneTodoCount: doneTodos.length,
        noteCount: data.notes.length,
      },
      contextPrompt: [
        `当前日期：${getTodayStr()}`,
        `使用者：${data.profile.name}（${data.profile.role || '汇黎服饰'}）`,
        '',
        '【一、飞书多维表格 · 最新分析报告/每日复盘】',
        reviewsText,
        '',
        '【二、飞书多维表格 · 最近工作/业务记录明细】',
        worksText,
        '',
        `【三、工作台待办清单（未完成 ${pendingTodos.length} 项，已完成 ${doneTodos.length} 项）】`,
        todosText,
        '',
        `【四、个人随手记（共 ${data.notes.length} 条）】`,
        notesText,
      ].join('\n'),
    };
  }

  async aiChat(userId: string, userName: string, message: string, customReply?: string) {
    const data = await this.getOrCreateWorkspace(userId, userName);
    const userMsg = {
      id: `msg-${Date.now()}-u`,
      role: 'user' as const,
      content: message.trim(),
      createdAt: new Date().toISOString(),
    };
    data.chatHistory.push(userMsg);

    // 若前端已通过真实 AI 大模型（ai-text-generate）流式生成完整回复，则直接持久化真实 AI 回复
    if (customReply && customReply.trim()) {
      data.chatHistory.push({
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: customReply.trim(),
        createdAt: new Date().toISOString(),
      });
      data.chatHistory = data.chatHistory.slice(-40);
      await this.saveWorkspace(userId, data);
      return { chatHistory: data.chatHistory };
    }

    // 兜底：若大模型插件暂不可用时，仍基于多维表格主数据给出完整响应

    // 实时读取飞书多维表格主数据（分析报告/复盘、数据明细/工作记录、待办跟踪）
    const [btReviews, btWorks, btTodos] = await Promise.all([
      this.db.select().from(dailyReview).orderBy(desc(dailyReview.reviewDate)).limit(5),
      this.db.select().from(workRecord).orderBy(desc(workRecord.recordDate)).limit(30),
      this.db.select().from(trackedTodo).orderBy(desc(trackedTodo.overdueDays)).limit(30),
    ]);

    const latestReview = btReviews[0];
    const pending = data.todos.filter((t) => t.status !== 'done');
    const overdueTodos = btTodos.filter((t) => Number(t.overdueDays ?? 0) > 0 && !/已完成|完成/i.test(t.status || ''));
    const lower = message.toLowerCase();
    let reply = '';

    if (/晚报|总结|周报|汇报|复盘|简报/.test(lower)) {
      const doneSection =
        latestReview?.doneText ||
        btWorks
          .slice(0, 5)
          .map((w, i) => `${i + 1}. ${w.title}${w.myAction ? `（${w.myAction}）` : ''}`)
          .join('\n') ||
        '已完成日常多维表格数据同步与事项跟进。';

      const pendingSection =
        pending
          .slice(0, 5)
          .map((t, i) => `   - ${i + 1}) ${t.title}（${t.source}）`)
          .join('\n') || '   - 当前待办已全部完成！';

      const tomorrowSection =
        latestReview?.tomorrowTop3 ||
        pending
          .slice(0, 3)
          .map((t, i) => `${i + 1}. 优先推进：${t.title}`)
          .join('\n') ||
        '按计划推进多维表格内各项业务节点。';

      reply = `已基于你的**飞书多维表格主数据**（共 ${btReviews.length} 份分析报告、${btWorks.length} 条数据明细、${pending.length} 项待办）为你生成今日汇报草稿：\n\n**【${data.profile.name} · 工作总结与计划（${latestReview?.reviewDate || getTodayStr()}）】**\n\n✅ **一、核心完成与数据进展**\n${doneSection}\n\n📌 **二、当前待推进事项（共 ${pending.length} 项${overdueTodos.length > 0 ? `，含 ${overdueTodos.length} 项逾期预警` : ''}）**\n${pendingSection}\n\n🎯 **三、下一步重点计划**\n${tomorrowSection}\n\n📝 **四、个人随手记沉淀**：已记录 ${data.notes.length} 条灵感与备忘。`;
    } else if (/待办|先做|优先级|忙|逾期|风险|欠/.test(lower)) {
      const topThree = pending.slice(0, 3);
      const tomorrowHint = latestReview?.tomorrowTop3
        ? `\n\n🎯 **多维表格主数据「明日/当前最优先」建议**：\n${latestReview.tomorrowTop3}`
        : '';
      const debtHint = latestReview?.pendingText
        ? `\n\n⚠️ **多维表格遗留/风险项提示**：\n${latestReview.pendingText}`
        : '';

      reply =
        topThree.length > 0
          ? `我已经对照你的**飞书多维表格主数据**与个人待办帮你排好了优先级 ✨\n你当前共有 **${pending.length}** 项未完成待办（其中多维表格同步 **${pending.filter((t) => t.id.startsWith('bitable-')).length}** 项），建议今天优先聚焦这 **${topThree.length}** 件事：\n\n${topThree
              .map(
                (t, idx) =>
                  `**${idx + 1}. ${t.title}**\n   - 来源：${t.source}\n   - 建议原因：${t.aiReason || '高优先级事项'}`
              )
              .join('\n\n')}${tomorrowHint}${debtHint}`
          : `太棒了！你多维表格主数据与个人清单中的待办已全部完成 ☕${tomorrowHint}`;
    } else if (/记录|明细|表|查|做了什么|工作|数据/.test(lower)) {
      const recentWorks = btWorks
        .slice(0, 6)
        .map(
          (w, i) =>
            `${i + 1}. **${w.title}**（${w.recordDate || '近期'} · ${w.status || '已记录'}）${
              w.myAction ? `\n   详情：${w.myAction.slice(0, 80)}` : ''
            }`
        )
        .join('\n');

      reply = `已从你的**飞书多维表格主数据**中检索到以下最新数据（当前已同步 **${btReviews.length}** 份报告、**${btWorks.length}** 条数据记录、**${btTodos.length}** 项跟踪待办）：\n\n📊 **最新分析报告（${latestReview?.title || '暂无'}）**\n${
        latestReview?.doneText ? `${latestReview.doneText.slice(0, 260)}...` : '暂无报告正文'
      }\n\n📋 **最近的多维表格数据明细**：\n${recentWorks || '暂无明细记录'}`;
    } else if (/diy|妙搭|改|加功能|提示词/.test(lower)) {
      reply = `你想自己改造这个工作台对吗？超简单！\n去左侧栏最底部的 **「妙搭 DIY 技巧」**，或把下面这段提示词复制进飞书妙搭对话窗：\n\n> 「请帮我在当前工作台的【${
        message.slice(0, 12) || '首页'
      }】区域，基于我已绑定的飞书多维表格主数据新增一个可视化统计小组件，保持现有的暖灰纸卡风格。」\n\n发给妙搭 AI 后，它会自动帮你改好并预览！`;
    } else {
      // 通用智能检索：在多维表格主数据中按用户输入关键词匹配
      const kw = message.trim();
      const matchedWorks = btWorks.filter(
        (w) =>
          (w.title && w.title.includes(kw)) ||
          (w.myAction && w.myAction.includes(kw)) ||
          (w.relatedObject && w.relatedObject.includes(kw))
      );
      const matchedTodos = pending.filter((t) => t.title.includes(kw) || t.source.includes(kw));

      if (matchedWorks.length > 0 || matchedTodos.length > 0) {
        reply = `在你的**飞书多维表格主数据**中找到与「**${kw}**」相关的记录：\n\n${
          matchedTodos.length > 0
            ? `📌 **相关待办（${matchedTodos.length} 项）**：\n${matchedTodos
                .slice(0, 4)
                .map((t, i) => `${i + 1}. ${t.title}（${t.source}）`)
                .join('\n')}\n\n`
            : ''
        }${
          matchedWorks.length > 0
            ? `📋 **相关多维表格记录（${matchedWorks.length} 条）**：\n${matchedWorks
                .slice(0, 5)
                .map((w, i) => `${i + 1}. [${w.recordDate}] ${w.title}：${(w.myAction || '').slice(0, 70)}`)
                .join('\n')}`
            : ''
        }`;
      } else {
        reply = `收到，${data.profile.name}！我已实时连接你的**飞书多维表格主数据**（当前同步：**${btReviews.length}** 份分析报告、**${btWorks.length}** 条数据记录、**${pending.length}** 项未完成待办、**${data.notes.length}** 条随手记）。\n\n最新报告摘要（${latestReview?.title || '今日'}）：\n> ${
          latestReview?.doneText ? latestReview.doneText.slice(0, 140) : '多维表格已连接就绪'
        }...\n\n你可以随时让我：\n- 「结合多维表格主数据帮我生成今日晚报/周报」\n- 「我现在有点忙，按多维表格逾期和优先级先做哪件事？」\n- 「查一下多维表格里最近的记录明细」或直接输入项目/客户关键词检索！`;
      }
    }

    data.chatHistory.push({
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      content: reply,
      createdAt: new Date().toISOString(),
    });
    data.chatHistory = data.chatHistory.slice(-40);
    await this.saveWorkspace(userId, data);

    return { chatHistory: data.chatHistory };
  }
}
