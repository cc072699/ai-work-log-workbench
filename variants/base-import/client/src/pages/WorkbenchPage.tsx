import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sun,
  CheckSquare,
  StickyNote,
  Radio,
  Sparkles,
  Wand2,
  Settings,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  Circle,
  Plus,
  Copy,
  Check,
  ArrowUpRight,
  Heart,
  Trash2,
  Image as ImageIcon,
  FolderPlus,
  Send,
  X,
  MessageSquare,
  FileText,
  Bot,
  User,
  BookOpen,
  Terminal,
  Save,
} from 'lucide-react';
import { workbenchApi } from '../api/workbench';
import { capabilityClient } from '@lark-apaas/client-toolkit';
import {
  useBindPersonalData,
  usePersonalDataOverview,
  useSyncPersonalData,
} from '../api/personal-data';
import { logger } from '@lark-apaas/client-toolkit/logger';

type AnyRecord = Record<string, unknown>;

function isAsyncIterable(value: unknown): value is AsyncIterable<AnyRecord> {
  return !!value && typeof (value as { [Symbol.asyncIterator]?: unknown })[Symbol.asyncIterator] === 'function';
}

function normalizeStream(resultOrStream: unknown): AsyncIterable<AnyRecord> {
  if (isAsyncIterable(resultOrStream)) {
    return resultOrStream;
  }
  if (
    resultOrStream &&
    typeof resultOrStream === 'object' &&
    'output' in (resultOrStream as AnyRecord) &&
    isAsyncIterable((resultOrStream as AnyRecord).output)
  ) {
    return (resultOrStream as AnyRecord).output as AsyncIterable<AnyRecord>;
  }
  throw new Error('Invalid callStream result');
}

function readFirstStringField(chunk: AnyRecord, keys: string[]): string {
  for (const key of keys) {
    const value = chunk[key];
    if (typeof value === 'string') {
      return value;
    }
  }
  return '';
}
import { PersonalReviewPanel } from '../components/personal-review/PersonalReviewPanel';
import { DIY_STEPS, DIY_TEMPLATES } from '../data/diyTemplates';
import { Image } from '@client/src/components/ui/image';
import DEFAULT_BANNER_URL from '../assets/atelier-banner.jpg';

const NAV_ITEMS = [
  { id: 'today', label: '今日工作台', icon: Sun },
  { id: 'review', label: '分析报告 · 每日复盘', icon: BookOpen },
  { id: 'todos', label: '我的待办', icon: CheckSquare },
  { id: 'notes', label: '自由随手记', icon: StickyNote },
  { id: 'assistant', label: 'AI 智能助手', icon: Sparkles },
];

const EMOJI_CHOICES = ['💡', '🧵', '📦', '📌', '🌿', '🎨', '🛍️', '📊', '☕', '📝'];

const QUICK_PROMPTS = [
  '结合多维表格主数据帮我整理今日晚报/周报',
  '按多维表格逾期与优先级，我今天先做哪三件事？',
  '查一下多维表格里最近的数据记录与待推进事项',
  '我想基于多维表格主数据加个统计小组件，帮我写段妙搭 DIY 提示词',
];

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) {
    return {
      greet: '早上好',
      defaultCare: '新的一天开始了，先喝杯温水，从容开启今天的工作吧 ☀️',
    };
  }
  if (h >= 11 && h < 14) {
    return {
      greet: '中午好',
      defaultCare: '上午工作辛苦啦！记得按时吃午饭，适当闭目休息一下哦 🍱',
    };
  }
  if (h >= 14 && h < 18) {
    return {
      greet: '下午好',
      defaultCare: '专注工作的时候，别忘了起身活动一下肩颈、补充水分 ☕',
    };
  }
  if (h >= 18 && h < 22) {
    return {
      greet: '晚上好',
      defaultCare: '今天辛苦了！忙完手头的事记得早点回家休息，好好吃饭 🌙',
    };
  }
  return {
    greet: '夜深了',
    defaultCare: '已经很晚啦，注意保护眼睛，剩下的事明天再继续吧 ✨',
  };
}

export default function WorkbenchPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('today');
  const [ranking, setRanking] = useState(false);

  useEffect(() => {
    let mounted = true;
    workbenchApi
      .getWorkspace()
      .then((res) => {
        if (mounted) setData(res.data);
      })
      .catch((err) => {
        if (mounted) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const navs: unknown = data?.profile?.visibleNavs;
    if (!Array.isArray(navs) || navs.length === 0 || navs.includes('review')) {
      return;
    }
    workbenchApi
      .updateProfile({ visibleNavs: [...navs, 'review'] })
      .then((res) => {
        setData((prev: any) => ({ ...prev, profile: res.profile }));
      })
      .catch((err: Error) => {
        logger.warn('补齐每日复盘导航项失败', err.message);
      });
  }, [data?.profile?.visibleNavs]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F5F1] flex items-center justify-center text-sm text-stone-500">
        正在加载汇黎服饰 · 飞书妙搭智能工作台...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#F6F5F1] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-stone-200 p-6 max-w-md w-full text-center space-y-4">
          <div className="text-sm font-semibold text-stone-800">工作台加载遇到一点小问题</div>
          <p className="text-xs text-stone-500">{error || '请刷新页面重试'}</p>
          <div className="flex justify-center">
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-medium cursor-pointer"
            >
              刷新页面
            </button>
          </div>
        </div>
      </div>
    );
  }

  const displayName = data.profile?.name || '汇黎同事';
  const profile = { ...data.profile, name: displayName };
  const pendingCount = (data.todos || []).filter((t: any) => t.status !== 'done').length;
  const notesCount = (data.notes || []).length;
  const visibleSet = new Set(profile?.visibleNavs || NAV_ITEMS.map((n) => n.id));
  const initial = displayName.slice(0, 1);

  const handleUpdateProfile = async (updates: Record<string, any>) => {
    const res = await workbenchApi.updateProfile(updates);
    setData((prev: any) => ({ ...prev, profile: res.profile }));
  };

  const handleAddTodo = async (payload: any) => {
    const res = await workbenchApi.addTodo(payload);
    setData((prev: any) => ({ ...prev, todos: res.todos }));
  };

  const handleToggleTodo = async (todo: any) => {
    const nextStatus = todo.status === 'done' ? 'todo' : 'done';
    const res = await workbenchApi.updateTodo(todo.id, { status: nextStatus });
    setData((prev: any) => ({ ...prev, todos: res.todos }));
  };

  const handleDeleteTodo = async (id: string) => {
    const res = await workbenchApi.deleteTodo(id);
    setData((prev: any) => ({ ...prev, todos: res.todos }));
  };

  const handleAiRankTodos = async () => {
    setRanking(true);
    try {
      const res = await workbenchApi.aiRankTodos();
      setData((prev: any) => ({ ...prev, todos: res.todos }));
    } finally {
      setRanking(false);
    }
  };

  const handleAddNote = async (payload: any) => {
    const res = await workbenchApi.addNote(payload);
    setData((prev: any) => ({ ...prev, notes: res.notes }));
  };

  const handleDeleteNote = async (id: string) => {
    const res = await workbenchApi.deleteNote(id);
    setData((prev: any) => ({ ...prev, notes: res.notes }));
  };

  const handleAddDirection = async (payload: any) => {
    const res = await workbenchApi.addDirection(payload);
    setData((prev: any) => ({ ...prev, directions: res.directions }));
  };

  const handleDeleteDirection = async (id: string) => {
    const res = await workbenchApi.deleteDirection(id);
    setData((prev: any) => ({ ...prev, directions: res.directions }));
  };

  const handleSendChat = async (message: string, reply?: string) => {
    const res = await workbenchApi.aiChat(message, reply);
    setData((prev: any) => ({ ...prev, chatHistory: res.chatHistory }));
  };

  const handleRefreshWorkspace = async () => {
    const res = await workbenchApi.getWorkspace();
    setData(res.data);
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#1F2329] flex flex-col md:flex-row overflow-x-hidden">
      {/* 手机端顶部精简导航栏 */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200/80 px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setActiveTab('settings')}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
          title="点击修改使用人信息"
        >
          <div className="w-8 h-8 rounded-lg bg-stone-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
            {initial}
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-sm text-stone-900 truncate">{displayName}的工作台</div>
            <div className="text-[10px] text-stone-500 truncate">{profile.role || '汇黎服饰'}</div>
          </div>
        </button>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setActiveTab('diy')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 border cursor-pointer ${
              activeTab === 'diy' ? 'bg-amber-100 border-amber-300 text-amber-900' : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" /> DIY
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`p-2 rounded-lg border cursor-pointer ${
              activeTab === 'settings' ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-600 border-stone-200'
            }`}
            title="个性化设置"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 桌面端左侧导航栏 */}
      <aside className="hidden md:flex w-64 shrink-0 bg-white border-r border-stone-200/90 flex-col justify-between h-screen sticky top-0">
        <div>
          <div className="p-4 border-b border-stone-100">
            <button
              onClick={() => setActiveTab('settings')}
              className="w-full flex items-center gap-3 text-left cursor-pointer hover:opacity-85 transition"
              title="点击绑定或修改使用人信息"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-stone-800 to-stone-700 text-white flex items-center justify-center font-bold text-base shadow-sm shrink-0">
                {initial}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-stone-900 text-sm truncate">{displayName}的工作台</div>
                <div className="text-[11px] text-stone-500 truncate">{profile.role || '汇黎服饰'}</div>
              </div>
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.filter((item) => visibleSet.has(item.id)).map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const badge =
                item.id === 'todos' && pendingCount > 0
                  ? pendingCount
                  : item.id === 'notes' && notesCount > 0
                  ? notesCount
                  : null;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition cursor-pointer ${
                    isActive
                      ? 'bg-[#EEF4FF] text-[#1A56DB] font-medium'
                      : 'text-stone-600 hover:bg-stone-100/80 hover:text-stone-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#1A56DB]' : 'text-stone-400'}`} />
                    {item.label}
                  </span>
                  {badge !== null && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full ${
                        isActive ? 'bg-[#1A56DB]/10 text-[#1A56DB]' : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-stone-100 space-y-1.5">
          <button
            onClick={() => setActiveTab('diy')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition cursor-pointer border ${
              activeTab === 'diy'
                ? 'bg-amber-50 border-amber-300 text-amber-900 font-semibold shadow-xs'
                : 'bg-gradient-to-r from-amber-50/80 to-orange-50/50 border-amber-200/70 text-amber-900 hover:border-amber-300'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Wand2 className="w-4 h-4 text-amber-600" />
              <span>妙搭 DIY 技巧</span>
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-amber-200/70 text-amber-900 font-medium">
              人人可改
            </span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition cursor-pointer ${
              activeTab === 'settings' ? 'bg-stone-100 text-stone-900 font-medium' : 'text-stone-600 hover:bg-stone-100/70'
            }`}
          >
            <Settings className="w-4 h-4 text-stone-400" />
            个性化设置
          </button>

          <div className="pt-1.5 px-2 flex items-center justify-between text-[11px] text-stone-400">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              妙搭登录 · 账号隔离
            </span>
          </div>
        </div>
      </aside>

      {/* 右侧主内容区 */}
      <main className="flex-1 p-4 pb-24 md:p-8 max-w-6xl w-full mx-auto min-w-0">
        {activeTab === 'today' && (
          <TodaySection
            data={{ ...data, profile }}
            onToggleTodo={handleToggleTodo}
            onAddTodo={handleAddTodo}
            onAiRankTodos={handleAiRankTodos}
            onRefreshWorkspace={handleRefreshWorkspace}
            onNavigate={setActiveTab}
            ranking={ranking}
          />
        )}
        {activeTab === 'review' && <PersonalReviewPanel />}
        {activeTab === 'todos' && (
          <TodosSection
            data={data}
            onAddTodo={handleAddTodo}
            onToggleTodo={handleToggleTodo}
            onDeleteTodo={handleDeleteTodo}
            onAiRankTodos={handleAiRankTodos}
            onRefreshWorkspace={handleRefreshWorkspace}
            ranking={ranking}
          />
        )}
        {activeTab === 'notes' && (
          <NotesSection
            data={data}
            onAddNote={handleAddNote}
            onDeleteNote={handleDeleteNote}
            onAddDirection={handleAddDirection}
            onDeleteDirection={handleDeleteDirection}
            onAddTodo={handleAddTodo}
          />
        )}
        {activeTab === 'assistant' && <AssistantSection data={{ ...data, profile }} onSendChat={handleSendChat} />}
        {activeTab === 'diy' && <DiySection />}
        {activeTab === 'settings' && <SettingsSection profile={profile} onUpdateProfile={handleUpdateProfile} />}
      </main>

      {/* 手机端底部固定导航栏 */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 px-1 py-1.5 flex items-center justify-around">
        {NAV_ITEMS.filter((item) => visibleSet.has(item.id)).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const shortLabel =
            item.id === 'today'
              ? '今日'
              : item.id === 'review'
              ? '分析报告'
              : item.id === 'todos'
              ? '待办'
              : item.id === 'notes'
              ? '随手记'
              : 'AI助手';
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-medium transition cursor-pointer ${
                isActive ? 'text-[#1A56DB]' : 'text-stone-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function TodaySection({
  data,
  onToggleTodo,
  onAddTodo,
  onAiRankTodos,
  onRefreshWorkspace,
  onNavigate,
  ranking,
}: any) {
  const { profile, todos = [], notes = [] } = data;
  const { data: reviewOverview } = usePersonalDataOverview();
  const bindMutation = useBindPersonalData();
  const syncMutation = useSyncPersonalData();
  const [quickTodo, setQuickTodo] = useState('');
  const [showAddTodo, setShowAddTodo] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);

  const bitableSyncing = bindMutation.isPending || syncMutation.isPending;
  const latestReview = reviewOverview?.reviews?.[0];
  const isBitableBound = Boolean(reviewOverview?.sync?.boundToMe);

  // 当多维表格主数据完成同步且当前待办列表尚未合并主数据待办时，自动刷新工作台待办
  useEffect(() => {
    const hasBitableTodosInOverview = (reviewOverview?.todos?.length ?? 0) > 0 || (reviewOverview?.reviews?.length ?? 0) > 0;
    const hasBitableTodosInWorkspace = todos.some((t: any) => String(t.id || '').startsWith('bitable-'));
    if (hasBitableTodosInOverview && !hasBitableTodosInWorkspace && onRefreshWorkspace) {
      onRefreshWorkspace();
    }
  }, [reviewOverview?.todos?.length, reviewOverview?.reviews?.length]);

  const handleManualBitableSync = () => {
    const onSuccess = () => {
      if (onRefreshWorkspace) onRefreshWorkspace();
    };
    if (!isBitableBound) {
      bindMutation.mutate(undefined, { onSuccess });
    } else {
      syncMutation.mutate(undefined, { onSuccess });
    }
  };

  const timeInfo = useMemo(() => getTimeGreeting(), []);
  const customCares = profile?.customCareMessages || [];
  const careText = useMemo(() => {
    if (profile?.showCareMessages === false) return '';
    if (customCares.length > 0 && new Date().getMinutes() % 2 === 1) {
      return customCares[new Date().getDate() % customCares.length];
    }
    return timeInfo.defaultCare;
  }, [profile?.showCareMessages, customCares, timeInfo]);

  const pendingTodos = todos.filter((t: any) => t.status !== 'done');
  const doneTodos = todos.filter((t: any) => t.status === 'done');
  const topThree = pendingTodos.slice(0, 3);
  const todayStr = new Date().toISOString().slice(0, 10);
  const dueTodayCount = pendingTodos.filter((t: any) => t.dueDate === todayStr).length;
  const totalCount = todos.length;
  const progressPct = totalCount === 0 ? 0 : Math.round((doneTodos.length / totalCount) * 100);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTodo.trim()) return;
    await onAddTodo({ title: quickTodo.trim(), priority: 'medium' });
    setQuickTodo('');
    setShowAddTodo(false);
  };

  const handleCopyBrief = () => {
    if (!latestReview) return;
    const lines = [
      `【${profile.name} · 分析报告 (${latestReview.reviewDate})】`,
      latestReview.title,
      latestReview.doneText ? `\n✅ 今日完成：${latestReview.doneText}` : '',
      latestReview.pendingText ? `\n📌 还欠着的：${latestReview.pendingText}` : '',
      latestReview.tomorrowTop3 ? `\n🎯 明日优先：${latestReview.tomorrowTop3}` : '',
    ].filter(Boolean);
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 2000);
  };

  const bannerSrc =
    profile?.bannerId === 'custom' && profile?.customBannerUrl ? profile.customBannerUrl : DEFAULT_BANNER_URL;
  const usePhotoBanner = profile?.bannerId !== 'warm-gradient';

  return (
    <div className="space-y-6">
      <div className="relative rounded-3xl overflow-hidden shadow-md border border-stone-200/80 min-h-[188px] flex items-end">
        {usePhotoBanner ? (
          <>
            <Image src={bannerSrc} alt="工作台氛围封面" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-stone-950/88 via-stone-900/65 to-stone-900/25" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-stone-900 via-stone-800 to-amber-900" />
        )}

        <div className="relative z-10 w-full p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4 text-white">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs text-amber-200/90 font-medium tracking-wide">
              {profile?.name}的工作台 · {profile?.role}
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              {timeInfo.greet}，{profile?.name}
            </h1>
            {careText && (
              <p className="text-sm text-stone-100/95 flex items-center gap-1.5 leading-relaxed">
                <Heart className="w-4 h-4 text-rose-300 shrink-0 fill-rose-300/30" />
                <span>{careText}</span>
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs border border-white/15">
                {pendingTodos.length} 条未完成
              </span>
              <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs border border-white/15">
                {dueTodayCount} 条今日到期
              </span>
              <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs border border-white/15">
                {notes.length} 条随手记
              </span>
            </div>
          </div>

          <button
            onClick={handleManualBitableSync}
            disabled={bitableSyncing}
            className="px-4 py-2.5 rounded-xl bg-white/95 hover:bg-white text-stone-900 text-xs font-semibold flex items-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-60 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${bitableSyncing ? 'animate-spin' : ''}`} />
            {bitableSyncing ? '多维表格同步中...' : '手动更新多维表格'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-stone-900">今天先做这三件</h2>
                <p className="text-xs text-stone-400 mt-0.5">AI 结合截止时间与优先度为你聚焦</p>
              </div>
              <button
                onClick={onAiRankTodos}
                disabled={ranking || pendingTodos.length < 2}
                className="px-3 py-1.5 rounded-lg bg-[#EEF4FF] hover:bg-[#E0ECFF] text-[#1A56DB] text-xs font-medium flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                <Sparkles className={`w-3.5 h-3.5 ${ranking ? 'animate-pulse' : ''}`} />
                {ranking ? '排序中...' : 'AI 智能排序'}
              </button>
            </div>

            {topThree.length === 0 ? (
              <div className="py-8 text-center text-sm text-stone-400">
                太棒了！今日待办已全部完成，去「自由随手记」记录点新灵感吧 ✨
              </div>
            ) : (
              <div className="space-y-3">
                {topThree.map((todo: any, idx: number) => (
                  <div
                    key={todo.id}
                    className="p-3.5 rounded-xl border border-stone-100 hover:border-stone-200 bg-stone-50/50 hover:bg-white transition flex items-start gap-3"
                  >
                    <button
                      onClick={() => onToggleTodo(todo)}
                      className="mt-0.5 text-stone-400 hover:text-emerald-600 transition cursor-pointer shrink-0"
                    >
                      <Circle className="w-5 h-5" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-stone-200/70 text-stone-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-sm font-medium text-stone-800 leading-snug">{todo.title}</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={`px-2 py-0.5 rounded-md font-medium ${
                            todo.priority === 'high'
                              ? 'bg-rose-50 text-rose-700'
                              : todo.priority === 'medium'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-stone-100 text-stone-600'
                          }`}
                        >
                          {todo.priority === 'high' ? '高优先' : todo.priority === 'medium' ? '常规' : '低优先'}
                        </span>
                        {todo.dueDate && <span className="text-stone-400">截止 {todo.dueDate}</span>}
                        {todo.source && <span className="text-stone-400 truncate max-w-[220px]">· {todo.source}</span>}
                      </div>
                      {todo.aiReason && (
                        <div className="mt-1.5 text-[11px] text-[#1A56DB] bg-[#EEF4FF]/70 px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          {todo.aiReason}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {showAddTodo ? (
              <form onSubmit={handleQuickAdd} className="mt-4 flex gap-2">
                <input
                  type="text"
                  autoFocus
                  value={quickTodo}
                  onChange={(e) => setQuickTodo(e.target.value)}
                  placeholder="输入待办事项，回车保存..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-medium cursor-pointer">
                  添加
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddTodo(false)}
                  className="px-3 py-2 rounded-xl bg-stone-100 text-stone-600 text-xs cursor-pointer"
                >
                  取消
                </button>
              </form>
            ) : (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  onClick={() => setShowAddTodo(true)}
                  className="p-3 rounded-xl border border-stone-200/80 hover:border-stone-300 bg-white hover:bg-stone-50 text-xs font-medium text-stone-700 flex flex-col items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-stone-500" />
                  记一条待办
                </button>
                <button
                  onClick={() => onNavigate('notes')}
                  className="p-3 rounded-xl border border-stone-200/80 hover:border-stone-300 bg-white hover:bg-stone-50 text-xs font-medium text-stone-700 flex flex-col items-center gap-1.5 transition cursor-pointer"
                >
                  <StickyNote className="w-4 h-4 text-amber-600" />
                  写图文随手记
                </button>
                <button
                  onClick={() => onNavigate('assistant')}
                  className="p-3 rounded-xl border border-stone-200/80 hover:border-stone-300 bg-white hover:bg-stone-50 text-xs font-medium text-stone-700 flex flex-col items-center gap-1.5 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#1A56DB]" />
                  AI 写晚报/周报
                </button>
                <button
                  onClick={() => onNavigate('diy')}
                  className="p-3 rounded-xl border border-amber-200/80 hover:border-amber-300 bg-amber-50/50 hover:bg-amber-50 text-xs font-medium text-amber-900 flex flex-col items-center gap-1.5 transition cursor-pointer"
                >
                  <Wand2 className="w-4 h-4 text-amber-600" />
                  妙搭 DIY 技巧
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-stone-900">今日待办进度</h3>
              <p className="text-xs text-stone-500 mt-1">
                已完成 <strong className="text-stone-800">{doneTodos.length}</strong> / {totalCount} 项
              </p>
              <button
                onClick={() => onNavigate('todos')}
                className="mt-3 text-xs text-[#1A56DB] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                查看全部待办 <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="32" fill="none" stroke="#F0EFEA" strokeWidth="8" />
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  fill="none"
                  stroke="#1A56DB"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 32}`}
                  strokeDashoffset={`${2 * Math.PI * 32 * (1 - progressPct / 100)}`}
                />
              </svg>
              <span className="absolute text-sm font-bold text-stone-900">{progressPct}%</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="text-base font-bold text-stone-900 truncate">分析报告</h3>
                <span className="px-2 py-0.5 rounded-full bg-[#EEF4FF] text-[#1A56DB] text-[11px] font-medium shrink-0">
                  绑定多维表格
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleManualBitableSync}
                  disabled={bitableSyncing}
                  className="text-xs text-[#1A56DB] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${bitableSyncing ? 'animate-spin' : ''}`} />
                  {bitableSyncing ? '同步中' : '手动更新'}
                </button>
                <button
                  onClick={handleCopyBrief}
                  disabled={!latestReview}
                  className="text-xs text-stone-500 hover:text-stone-800 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  {copiedBrief ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedBrief ? '已复制' : '复制'}
                </button>
              </div>
            </div>

            {latestReview ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-stone-500">
                  <span className="font-medium text-stone-800 truncate">{latestReview.title}</span>
                  <span className="shrink-0">{latestReview.reviewDate}</span>
                </div>
                {latestReview.doneText && (
                  <div className="text-xs text-emerald-900 bg-emerald-50/70 border border-emerald-200/60 px-3 py-2.5 rounded-xl leading-relaxed">
                    ✅ 今日完成：{latestReview.doneText}
                  </div>
                )}
                {latestReview.pendingText && (
                  <div className="text-xs text-amber-900 bg-amber-50/80 border border-amber-200/60 px-3 py-2.5 rounded-xl leading-relaxed">
                    📌 还欠着的：{latestReview.pendingText}
                  </div>
                )}
                {latestReview.tomorrowTop3 && (
                  <div className="text-xs text-stone-700 bg-stone-50 border border-stone-200/60 px-3 py-2.5 rounded-xl leading-relaxed">
                    🎯 明日优先：{latestReview.tomorrowTop3}
                  </div>
                )}
                <button
                  onClick={() => onNavigate('review')}
                  className="text-xs text-[#1A56DB] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  查看完整复盘与多维表格待办 <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="text-xs text-stone-500 py-4 text-center space-y-3">
                <p>{isBitableBound ? '暂无多维表格复盘记录，点击下方手动更新同步最新数据。' : '尚未绑定多维表格数据，点击下方按钮立即绑定并同步。'}</p>
                <button
                  onClick={handleManualBitableSync}
                  disabled={bitableSyncing}
                  className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${bitableSyncing ? 'animate-spin' : ''}`} />
                  {isBitableBound ? '立即手动更新' : '绑定并同步多维表格'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TodosSection({ data, onAddTodo, onToggleTodo, onDeleteTodo, onAiRankTodos, onRefreshWorkspace, ranking }: any) {
  const { todos = [] } = data;
  const syncMutation = useSyncPersonalData();
  const [filter, setFilter] = useState('todo');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const filtered = todos.filter((t: any) => (filter === 'all' ? true : t.status === filter));

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddTodo({ title: title.trim(), priority, dueDate });
    setTitle('');
  };

  const handleSyncBitableTodos = () => {
    syncMutation.mutate(undefined, {
      onSuccess: () => {
        if (onRefreshWorkspace) onRefreshWorkspace();
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900">我的待办</h1>
          <p className="text-xs text-stone-500 mt-1">以飞书多维表格为主数据自动同步待办，同时支持个人手动补充与勾选完成</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            onClick={handleSyncBitableTodos}
            disabled={syncMutation.isPending}
            className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
            {syncMutation.isPending ? '主数据同步中...' : '从多维表格同步待办'}
          </button>
          <button
            onClick={onAiRankTodos}
            disabled={ranking}
            className="px-3.5 py-2 rounded-xl bg-[#EEF4FF] hover:bg-[#E0ECFF] text-[#1A56DB] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className={`w-3.5 h-3.5 ${ranking ? 'animate-spin' : ''}`} />
            {ranking ? 'AI 排序中...' : 'AI 智能排优先级'}
          </button>
        </div>
      </div>

      <form onSubmit={handleAdd} className="bg-white p-4 rounded-2xl border border-stone-200/80 flex flex-wrap items-center gap-3 shadow-xs">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="输入待办事项..."
          className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none"
        />
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-stone-50">
          <option value="high">高优先级</option>
          <option value="medium">常规优先级</option>
          <option value="low">低优先级</option>
        </select>
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-stone-50" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
          <Plus className="w-4 h-4" /> 添加待办
        </button>
      </form>

      <div className="flex gap-2">
        {[
          { id: 'todo', label: `待完成 (${todos.filter((t: any) => t.status !== 'done').length})` },
          { id: 'done', label: `已完成 (${todos.filter((t: any) => t.status === 'done').length})` },
          { id: 'all', label: `全部 (${todos.length})` },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition ${
              filter === f.id ? 'bg-stone-900 text-white' : 'bg-white border border-stone-200 text-stone-600'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 divide-y divide-stone-100">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-stone-400">暂无该状态下的待办事项</div>
        ) : (
          filtered.map((todo: any) => (
            <div key={todo.id} className="p-4 flex items-start justify-between gap-4 hover:bg-stone-50/60 transition">
              <div className="flex items-start gap-3 min-w-0">
                <button onClick={() => onToggleTodo(todo)} className="mt-0.5 text-stone-400 hover:text-emerald-600 cursor-pointer shrink-0">
                  {todo.status === 'done' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <Circle className="w-5 h-5" />}
                </button>
                <div className="min-w-0">
                  <div className={`text-sm font-medium ${todo.status === 'done' ? 'line-through text-stone-400' : 'text-stone-900'}`}>
                    {todo.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-stone-400">
                    <span className="px-2 py-0.5 rounded-md font-medium bg-stone-100 text-stone-600">
                      {todo.priority === 'high' ? '高优先' : todo.priority === 'medium' ? '常规' : '低优先'}
                    </span>
                    <span>截止 {todo.dueDate || '未设'}</span>
                    <span>· 来源：{todo.source}</span>
                  </div>
                </div>
              </div>
              <button onClick={() => onDeleteTodo(todo.id)} className="text-stone-300 hover:text-rose-600 transition cursor-pointer shrink-0">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function NotesSection({ data, onAddNote, onDeleteNote, onAddDirection, onDeleteDirection, onAddTodo }: any) {
  const { directions = [], notes = [] } = data;
  const [activeDir, setActiveDir] = useState('all');
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [directionId, setDirectionId] = useState(directions[0]?.id || '');
  const [images, setImages] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showNewDir, setShowNewDir] = useState(false);
  const [newDirName, setNewDirName] = useState('');
  const [newDirEmoji, setNewDirEmoji] = useState('✨');
  const [aiResult, setAiResult] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [copiedAi, setCopiedAi] = useState(false);

  const dirMap = new Map<string, any>(directions.map((d: any) => [d.id, d]));
  const filteredNotes = notes.filter((n: any) => {
    const matchDir = activeDir === 'all' || n.directionId === activeDir;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (n.title || '').toLowerCase().includes(q) ||
      (n.content || '').toLowerCase().includes(q) ||
      (n.tags || []).some((t: string) => t.toLowerCase().includes(q));
    return matchDir && matchSearch;
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImages((prev) => [...prev, reader.result as string]);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmitNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !title.trim()) return;
    setSubmitting(true);
    try {
      const tags = tagInput
        .split(/[,，\s]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      await onAddNote({
        title: title.trim(),
        content: content.trim(),
        directionId: directionId || directions[0]?.id,
        images,
        tags,
      });
      setTitle('');
      setContent('');
      setImages([]);
      setTagInput('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateDir = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDirName.trim()) return;
    await onAddDirection({ name: newDirName.trim(), emoji: newDirEmoji });
    setNewDirName('');
    setShowNewDir(false);
  };

  const handleAiTransform = async (mode: string) => {
    setAiLoading(true);
    try {
      const ids = filteredNotes.map((n: any) => n.id);
      const res = await workbenchApi.aiTransformNotes(ids, mode);
      setAiResult({ mode, ...res });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900">自由随手记</h1>
          <p className="text-xs text-stone-500 mt-1">自定义你的记录方向，支持图文混排，AI 一键帮你整理总结</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleAiTransform('daily_report')}
            disabled={aiLoading || filteredNotes.length === 0}
            className="px-3 py-2 rounded-xl bg-[#EEF4FF] hover:bg-[#E0ECFF] text-[#1A56DB] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" /> AI 生成今日总结
          </button>
          <button
            onClick={() => handleAiTransform('action_items')}
            disabled={aiLoading || filteredNotes.length === 0}
            className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" /> AI 拆解为待办
          </button>
          <button
            onClick={() => handleAiTransform('polish_message')}
            disabled={aiLoading || filteredNotes.length === 0}
            className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" /> AI 润色沟通话术
          </button>
        </div>
      </div>

      {aiResult && (
        <div className="bg-white rounded-2xl border border-[#1A56DB]/25 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1A56DB] inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> AI 智能整理结果
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(aiResult.result || '');
                  setCopiedAi(true);
                  setTimeout(() => setCopiedAi(false), 2000);
                }}
                className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700 text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedAi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedAi ? '已复制' : '一键复制'}
              </button>
              <button onClick={() => setAiResult(null)} className="text-stone-400 hover:text-stone-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs text-stone-700 leading-relaxed bg-stone-50 p-4 rounded-xl border border-stone-100">
            {aiResult.result}
          </pre>
          {aiResult.suggestedTodos?.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {aiResult.suggestedTodos.map((t: any, i: number) => (
                <button
                  key={i}
                  onClick={() => onAddTodo(t)}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> 加入待办：{t.title}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActiveDir('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
            activeDir === 'all' ? 'bg-stone-900 text-white' : 'bg-white border border-stone-200 text-stone-600'
          }`}
        >
          全部方向 ({notes.length})
        </button>
        {directions.map((d: any) => (
          <div key={d.id} className="inline-flex items-center group">
            <button
              onClick={() => setActiveDir(d.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer inline-flex items-center gap-1.5 ${
                activeDir === d.id ? 'bg-stone-900 text-white' : 'bg-white border border-stone-200 text-stone-700'
              }`}
            >
              <span>{d.emoji}</span>
              <span>{d.name}</span>
            </button>
            {directions.length > 1 && (
              <button onClick={() => onDeleteDirection(d.id)} className="ml-0.5 hidden group-hover:inline-flex p-1 text-stone-400 hover:text-rose-600 cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
        <button
          onClick={() => setShowNewDir(!showNewDir)}
          className="px-3 py-1.5 rounded-full border border-dashed border-stone-300 text-xs text-stone-600 inline-flex items-center gap-1 cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5" /> 新建方向
        </button>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索随手记..."
          className="ml-auto px-3.5 py-1.5 rounded-full border border-stone-200 bg-white text-xs w-44"
        />
      </div>

      {showNewDir && (
        <form onSubmit={handleCreateDir} className="bg-white p-4 rounded-2xl border border-stone-200 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            {EMOJI_CHOICES.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setNewDirEmoji(em)}
                className={`w-7 h-7 rounded-lg text-sm cursor-pointer ${newDirEmoji === em ? 'bg-stone-900 text-white' : 'hover:bg-stone-100'}`}
              >
                {em}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={newDirName}
            onChange={(e) => setNewDirName(e.target.value)}
            placeholder="输入你的自定义方向名称"
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl border border-stone-200 text-xs"
          />
          <button type="submit" className="px-4 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-medium cursor-pointer">
            确认添加
          </button>
        </form>
      )}

      <form onSubmit={handleSubmitNote} className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="标题（可选）"
            className="flex-1 min-w-[200px] text-sm font-medium text-stone-900 focus:outline-none"
          />
          <select
            value={directionId || directions[0]?.id || ''}
            onChange={(e) => setDirectionId(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-stone-100 text-xs font-medium text-stone-700"
          >
            {directions.map((d: any) => (
              <option key={d.id} value={d.id}>
                {d.emoji} {d.name}
              </option>
            ))}
          </select>
        </div>
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="随时记下你的灵感、备忘、观察或心情..."
          className="w-full text-sm text-stone-700 focus:outline-none resize-none leading-relaxed"
        />
        {images.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {images.map((src, idx) => (
              <div key={idx} className="relative w-20 h-20 rounded-xl overflow-hidden border border-stone-200">
                <Image src={src} alt="预览" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 text-stone-700 text-xs font-medium cursor-pointer">
              <ImageIcon className="w-3.5 h-3.5" /> 上传配图
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="标签（空格分隔）"
              className="px-3 py-1.5 rounded-xl border border-stone-200 text-xs w-40"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || (!content.trim() && !title.trim())}
            className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" /> {submitting ? '保存中...' : '记下来'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredNotes.map((note: any) => {
          const dir = dirMap.get(note.directionId);
          return (
            <div key={note.id} className="group bg-white rounded-2xl border border-stone-200/80 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between">
              <div>
                {note.images?.length > 0 && (
                  <div className="h-44 overflow-hidden bg-stone-100">
                    <Image src={note.images[0]} alt={note.title} className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-medium">
                      {dir ? `${dir.emoji} ${dir.name}` : '📌 随手记'}
                    </span>
                    <button onClick={() => onDeleteNote(note.id)} className="opacity-0 group-hover:opacity-100 text-stone-400 hover:text-rose-600 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {note.title && <h3 className="font-bold text-sm text-stone-900 leading-snug">{note.title}</h3>}
                  <p className="text-xs text-stone-600 leading-relaxed whitespace-pre-wrap">{note.content}</p>
                </div>
              </div>
              <div className="px-4 py-3 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-400">
                <div className="flex flex-wrap gap-1">
                  {(note.tags || []).map((t: string, i: number) => (
                    <span key={i} className="px-2 py-0.5 rounded-md bg-stone-50 text-stone-500">
                      #{t}
                    </span>
                  ))}
                </div>
                <span>{new Date(note.createdAt).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AssistantSection({ data, onSendChat }: any) {
  const { chatHistory = [], profile } = data;
  const { data: reviewOverview } = usePersonalDataOverview();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [pendingUserMsg, setPendingUserMsg] = useState('');
  const [streamingReply, setStreamingReply] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const reviewCount = reviewOverview?.reviews?.length ?? 0;
  const workCount = reviewOverview?.workRecords?.length ?? 0;
  const todoCount = (data.todos || []).filter((t: any) => t.status !== 'done').length;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory.length, streamingReply, pendingUserMsg]);

  const handleSend = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || sending) return;
    if (!text) setInput('');
    setSending(true);
    setPendingUserMsg(msg);
    setStreamingReply('正在结合飞书多维表格主数据深入思考中...');

    try {
      const ctx = await workbenchApi.getAiContext();
      const recentDialogue = chatHistory
        .slice(-6)
        .map((m: any) => `${m.role === 'user' ? '用户' : '助手'}：${m.content}`)
        .join('\n');

      const prompt = [
        '你是「汇黎专属 AI 工作助手」，具备真正的数据分析、归纳推理与工作规划能力。',
        '请仔细阅读下方用户的【飞书多维表格主数据】和【近期对话】，针对用户的提问进行深度思考与个性化回答：',
        '- 不要机械复读或硬拼固定模板，要真正理解用户想解决什么问题、分析数据之间的关联（如哪些事项长期逾期、哪些任务存在依赖或风险、本周工作重心变化等）。',
        '- 回答要观点明确、有逻辑、有针对性，直接给出可落地的建议或梳理后的成文内容。',
        '',
        '=== 用户的飞书多维表格主数据与工作台上下文 ===',
        ctx.contextPrompt,
        '',
        recentDialogue ? `=== 近期对话上下文 ===\n${recentDialogue}\n` : '',
        `=== 用户本次提问 ===\n${msg}`,
      ]
        .filter(Boolean)
        .join('\n');

      const streamResult = capabilityClient
        .load('ai_workbench_assistant')
        .callStream<{ content?: string; response?: string }>('textGenerate', { prompt });
      const stream = normalizeStream(streamResult);

      let accumulated = '';
      for await (const chunk of stream) {
        const delta = readFirstStringField(chunk, ['content', 'response']);
        if (delta) {
          accumulated += delta;
          setStreamingReply(accumulated);
        }
      }

      if (accumulated.trim()) {
        await onSendChat(msg, accumulated.trim());
      } else {
        await onSendChat(msg);
      }
    } catch (err) {
      logger.warn('AI 大模型流式调用失败，回退至后端主数据兜底回复', err);
      await onSendChat(msg);
    } finally {
      setPendingUserMsg('');
      setStreamingReply('');
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-195px)] md:h-[calc(100vh-140px)] min-h-[440px] bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
      <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between gap-2.5 bg-stone-50/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#1A56DB] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-stone-900">汇黎专属 AI 工作助手</h1>
            <p className="text-[11px] text-stone-500 truncate">
              已实时关联「{profile?.name}」的多维表格主数据（{reviewCount} 份报告 · {workCount} 条记录 · {todoCount} 项待办）与随手记
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-medium shrink-0">
          多维表格主数据已连通
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {chatHistory.map((m: any) => (
          <div key={m.id} className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${m.role === 'user' ? 'bg-stone-900 text-white' : 'bg-[#EEF4FF] text-[#1A56DB]'}`}>
              {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div className={`max-w-[78%] px-4 py-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${m.role === 'user' ? 'bg-stone-900 text-white rounded-tr-sm' : 'bg-stone-50 border border-stone-100 text-stone-800 rounded-tl-sm'}`}>
              {m.content}
            </div>
          </div>
        ))}
        {pendingUserMsg && (
          <div className="flex items-start gap-3 flex-row-reverse">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-stone-900 text-white">
              <User className="w-4 h-4" />
            </div>
            <div className="max-w-[78%] px-4 py-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap bg-stone-900 text-white rounded-tr-sm">
              {pendingUserMsg}
            </div>
          </div>
        )}
        {streamingReply && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-[#EEF4FF] text-[#1A56DB]">
              <Bot className="w-4 h-4 animate-pulse" />
            </div>
            <div className="max-w-[78%] px-4 py-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap bg-stone-50 border border-stone-100 text-stone-800 rounded-tl-sm">
              {streamingReply}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="p-4 border-t border-stone-100 bg-stone-50/40 space-y-3">
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button key={q} onClick={() => handleSend(q)} className="px-3 py-1.5 rounded-full bg-white border border-stone-200 hover:border-[#1A56DB]/50 text-[11px] text-stone-600 cursor-pointer">
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入你的问题或需求..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none"
          />
          <button type="submit" disabled={sending || !input.trim()} className="px-5 py-2.5 rounded-xl bg-[#1A56DB] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
            <Send className="w-4 h-4" /> 发送
          </button>
        </form>
      </div>
    </div>
  );
}

function DiySection() {
  const [valuesMap, setValuesMap] = useState<Record<string, Record<string, string>>>(() => {
    const init: Record<string, Record<string, string>> = {};
    for (const tpl of DIY_TEMPLATES) {
      init[tpl.id] = {};
      for (const f of tpl.fields) {
        init[tpl.id][f.key] = f.defaultValue;
      }
    }
    return init;
  });
  const [copiedId, setCopiedId] = useState('');

  const handleFieldChange = (tplId: string, key: string, val: string) => {
    setValuesMap((prev) => ({
      ...prev,
      [tplId]: { ...prev[tplId], [key]: val },
    }));
  };

  const handleCopy = (tpl: any) => {
    const promptText = tpl.buildPrompt(valuesMap[tpl.id] || {});
    navigator.clipboard.writeText(promptText);
    setCopiedId(tpl.id);
    setTimeout(() => setCopiedId(''), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-amber-900 via-stone-900 to-stone-800 text-white p-6 md:p-8 shadow-md">
        <div className="max-w-3xl space-y-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-200 text-xs font-medium">
            <Wand2 className="w-3.5 h-3.5" /> 飞书妙搭 DIY 技巧 · 人人都是开发者
          </span>
          <h1 className="text-2xl font-bold">不会写代码？照着复制改一改，妙搭帮你自动改造工作台！</h1>
          <p className="text-xs md:text-sm text-stone-200/90 leading-relaxed">
            这个工作台是为你量身打造的个人空间起点。打开飞书妙搭的管理后台，把下面现成的提示词改几个字复制过去，妙搭 AI 就会自动帮你换皮肤、加小组件、调整板块布局。
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {DIY_STEPS.map((s) => (
          <div key={s.step} className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900">STEP {s.step}</span>
              <BookOpen className="w-4 h-4 text-stone-300" />
            </div>
            <h3 className="text-sm font-bold text-stone-900">{s.title}</h3>
            <p className="text-xs text-stone-600 leading-relaxed">{s.desc}</p>
            <div className="text-[11px] text-amber-800 bg-amber-50 px-3 py-1.5 rounded-xl">💡 {s.tip}</div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <Terminal className="w-4 h-4 text-amber-600" /> 可直接改写的「个人工作台 DIY 提示词工坊」
          </h2>
          <span className="text-xs text-stone-400">修改输入框文字，下方提示词实时联动更新</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {DIY_TEMPLATES.map((tpl) => {
            const currentVals = valuesMap[tpl.id] || {};
            const finalPrompt = tpl.buildPrompt(currentVals);
            const isCopied = copiedId === tpl.id;
            return (
              <div key={tpl.id} className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-stone-900">{tpl.title}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] border font-medium ${tpl.badgeColor}`}>
                      {tpl.category}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500">{tpl.desc}</p>
                  <div className="space-y-2 pt-1">
                    {tpl.fields.map((f) => (
                      <div key={f.key}>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">{f.label}：</label>
                        <input
                          type="text"
                          value={currentVals[f.key] || ''}
                          onChange={(e) => handleFieldChange(tpl.id, f.key, e.target.value)}
                          className="w-full px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs text-stone-800 focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="bg-stone-900 text-stone-100 rounded-xl p-3.5 text-xs leading-relaxed whitespace-pre-wrap font-mono">
                    {finalPrompt}
                  </div>
                </div>
                <button
                  onClick={() => handleCopy(tpl)}
                  className={`w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    isCopied ? 'bg-emerald-600 text-white' : 'bg-amber-500 hover:bg-amber-600 text-white'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-4 h-4" /> 已复制！去妙搭后台粘贴发送吧
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" /> 一键复制这段妙搭改造提示词
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SettingsSection({ profile, onUpdateProfile }: any) {
  const [name, setName] = useState(profile?.name || '');
  const [role, setRole] = useState(profile?.role || '');
  const [bannerId, setBannerId] = useState(profile?.bannerId || 'atelier');
  const [customBannerUrl, setCustomBannerUrl] = useState(profile?.customBannerUrl || '');
  const [showCareMessages, setShowCareMessages] = useState(profile?.showCareMessages !== false);
  const [careList, setCareList] = useState<string[]>(profile?.customCareMessages || []);
  const [newCare, setNewCare] = useState('');
  const [visibleNavs, setVisibleNavs] = useState<string[]>(profile?.visibleNavs || NAV_ITEMS.map((n) => n.id));
  const [saved, setSaved] = useState(false);

  const toggleNav = (id: string) => {
    if (id === 'today') return;
    setVisibleNavs((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      name: name.trim() || profile.name,
      role: role.trim(),
      bannerId,
      customBannerUrl: customBannerUrl.trim(),
      showCareMessages,
      customCareMessages: careList,
      visibleNavs,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-stone-900">个性化设置</h1>
        <p className="text-xs text-stone-500 mt-1">自定义你的称呼、顶部氛围封面、暖心关怀语录和左侧导航模块</p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4">
        <h2 className="text-sm font-bold text-stone-900">个人名片</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">显示姓名</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">岗位 / 部门标签</label>
            <input type="text" value={role} onChange={(e) => setRole(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4">
        <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-stone-500" /> 顶部氛围封面
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: 'atelier', label: '汇黎工坊实景（默认）' },
            { id: 'warm-gradient', label: '极简暖棕渐变' },
            { id: 'custom', label: '自定义图片链接' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBannerId(opt.id)}
              className={`p-3 rounded-xl border text-xs font-medium text-left cursor-pointer transition ${
                bannerId === opt.id ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-200 bg-stone-50 text-stone-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {bannerId === 'custom' && (
          <input type="url" value={customBannerUrl} onChange={(e) => setCustomBannerUrl(e.target.value)} placeholder="粘贴你喜欢的图片 URL..." className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-xs" />
        )}
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-stone-900">时间问候与暖心关怀</h2>
          <label className="inline-flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
            <input type="checkbox" checked={showCareMessages} onChange={(e) => setShowCareMessages(e.target.checked)} className="accent-stone-900 w-4 h-4" />
            开启暖心提醒
          </label>
        </div>
        <div className="space-y-2">
          {careList.map((c, idx) => (
            <div key={idx} className="flex items-center justify-between px-3 py-2 rounded-xl bg-stone-50 text-xs">
              <span>{c}</span>
              <button type="button" onClick={() => setCareList((prev) => prev.filter((_, i) => i !== idx))} className="text-stone-400 hover:text-rose-600 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input type="text" value={newCare} onChange={(e) => setNewCare(e.target.value)} placeholder="添加一句你喜欢的暖心话..." className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 text-xs" />
          <button
            type="button"
            onClick={() => {
              if (!newCare.trim()) return;
              setCareList((prev) => [...prev, newCare.trim()]);
              setNewCare('');
            }}
            className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> 添加
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3">
        <h2 className="text-sm font-bold text-stone-900">左侧栏显示模块</h2>
        <div className="flex flex-wrap gap-2">
          {NAV_ITEMS.map((n) => {
            const active = visibleNavs.includes(n.id);
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => toggleNav(n.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                  active ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-500 border-stone-200'
                }`}
              >
                {n.label}
              </button>
            );
          })}
        </div>
      </div>

      <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#1A56DB] text-white text-sm font-medium inline-flex items-center gap-2 shadow-xs cursor-pointer">
        {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
        {saved ? '已保存并生效' : '保存个性化设置'}
      </button>
    </form>
  );
}
