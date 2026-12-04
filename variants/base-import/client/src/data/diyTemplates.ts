export interface DiyStep {
  step: string;
  title: string;
  desc: string;
  tip: string;
}

export interface DiyField {
  key: string;
  label: string;
  defaultValue: string;
}

export interface DiyTemplate {
  id: string;
  category: string;
  badgeColor: string;
  title: string;
  desc: string;
  fields: DiyField[];
  buildPrompt: (v: Record<string, string>) => string;
}

export const DIY_STEPS: DiyStep[] = [
  {
    step: '01',
    title: '打开飞书妙搭管理后台',
    desc: '在飞书或豆包工作台右上角点击「应用管理 / 妙搭编辑」，进入当前工作台的对话式开发界面。',
    tip: '不用看懂代码，只要会打字就能改！',
  },
  {
    step: '02',
    title: '挑选并改写下方提示词',
    desc: '在下方提示词工坊里选一个想调整的方向，把输入框里的关键字改成你自己的想法，点击「一键复制」。',
    tip: '描述越像平时跟朋友聊天，妙搭越容易一次改出你想要的样子。',
  },
  {
    step: '03',
    title: '发给妙搭 AI 自动修改并发布',
    desc: '把复制好的提示词粘贴发给妙搭，等待十几秒预览效果，满意后点击「发布更新」，你的专属工作台就焕然一新啦！',
    tip: '改坏了也不用怕，妙搭支持一键回滚上一版。',
  },
];

export const DIY_TEMPLATES: DiyTemplate[] = [
  {
    id: 'diy-theme',
    category: '换皮肤/氛围',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    title: '换一套我喜欢的桌面主题与视觉氛围',
    desc: '想把工作台变成治愈奶油风、极简暗夜风或莫兰迪绿，换个每天看着舒服的心情！',
    fields: [
      { key: 'themeStyle', label: '喜欢的配色与风格', defaultValue: '温柔奶油杏色 + 圆润卡片 + 柔和阴影' },
      { key: 'bannerMood', label: '顶部封面想要的感觉', defaultValue: '清晨阳光洒在木桌咖啡与绿植上的治愈感' },
    ],
    buildPrompt: (v) =>
      `请帮我把当前工作台的整体视觉风格调整为「${v.themeStyle}」：\n1. 顶部 Banner 换成更有「${v.bannerMood}」的氛围；\n2. 保持图文并茂、留白舒适的阅读体验；\n3. 保留我现有的所有待办、随手记和账号数据不变。`,
  },
  {
    id: 'diy-widget',
    category: '加小组件',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    title: '在首页加一个属于自己的小组件',
    desc: '比如加一个番茄钟专注计时、每日喝水打卡、下班倒计时或今日开心小事卡片。',
    fields: [
      { key: 'widgetName', label: '想加的小组件名称', defaultValue: '每日喝水打卡 + 25分钟专注番茄钟' },
      { key: 'widgetPos', label: '放在页面哪里', defaultValue: '首页右侧「进度环」卡片下方' },
    ],
    buildPrompt: (v) =>
      `请帮我在工作台的「${v.widgetPos}」，新增一个「${v.widgetName}」小组件：\n1. 交互简单直观、点一下就能使用；\n2. 样式和当前工作台的圆角卡片风格保持一致；\n3. 数据按我的飞书账号隔离保存，刷新页面不丢失。`,
  },
  {
    id: 'diy-section',
    category: '加新版块',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    title: '给左侧栏新增一个自由记录板块',
    desc: '想单独开辟一块天地？比如“读书摘录本”、“灵感手账墙”、“个人成长复盘”或任何你喜欢的内容。',
    fields: [
      { key: 'sectionName', label: '新版块名称', defaultValue: '我的灵感手账与摘录' },
      { key: 'fieldsList', label: '想在里面记录什么', defaultValue: '标题、图文内容、心情标签、来源链接' },
    ],
    buildPrompt: (v) =>
      `请帮我在左侧导航栏新增一个叫「${v.sectionName}」的板块：\n1. 支持新建、编辑、删除卡片，可以记录：${v.fieldsList}；\n2. 支持上传图片和按标签筛选，保持舒服的图文卡片排版；\n3. 数据绑定我当前登录的飞书账号保存。`,
  },
  {
    id: 'diy-care',
    category: '改问候/互动',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    title: '定制我的专属暖心问候与提醒节奏',
    desc: '让工作台按你的作息和习惯和你打招呼，比如提醒吃午饭、起身拉伸或一句鼓励自己的话。',
    fields: [
      { key: 'careRules', label: '想设定的问候与提醒', defaultValue: '中午提醒按时吃热饭，下午 4 点提醒起身活动喝口水，晚上夸夸自己辛苦啦' },
      { key: 'tone', label: '喜欢的说话语气', defaultValue: '像贴心老朋友一样温暖轻松' },
    ],
    buildPrompt: (v) =>
      `请帮我升级工作台顶部的「时间感知问候与暖心关怀」功能：\n1. 说话语气调整为「${v.tone}」；\n2. 加入以下贴心提醒规则：${v.careRules}；\n3. 支持我在「个性化设置」里随时增删这些问候语。`,
  },
  {
    id: 'diy-ai-style',
    category: '调教 AI',
    badgeColor: 'bg-violet-50 text-violet-700 border-violet-200',
    title: '把工作台 AI 调教成我最顺手的风格',
    desc: '觉得 AI 总结太长或太官方？让它按你喜欢的格式、语气和重点来帮你整理信息。',
    fields: [
      { key: 'aiStyle', label: '希望 AI 怎么回复和总结', defaultValue: '先用一句话说结论，再列 3 条重点，最后给一句轻松的鼓励' },
      { key: 'quickBtn', label: '想加什么快捷 AI 按钮', defaultValue: '一键把今天的随手记变成朋友圈/小红书风格小记' },
    ],
    buildPrompt: (v) =>
      `请帮我调整工作台内置 AI 助手的表达方式与快捷功能：\n1. 每日简报和 AI 对话优先采用「${v.aiStyle}」；\n2. 在首页快捷区增加一个按钮：「${v.quickBtn}」，点击后直接调用妙搭自带 AI 插件生成并支持一键复制。`,
  },
  {
    id: 'diy-simplify',
    category: '极简瘦身',
    badgeColor: 'bg-slate-100 text-slate-700 border-slate-300',
    title: '做减法：把工作台改成最清爽的极简桌面',
    desc: '不需要那么多模块？直接告诉妙搭把用不到的卡片收起来，只留你最常用的几块。',
    fields: [
      { key: 'keepPart', label: '最想保留的核心部分', defaultValue: '顶部暖心问候 Banner、今日三件大事、自由随手记' },
    ],
    buildPrompt: (v) =>
      `我想让自己的工作台更简单清爽，请帮我把界面精简一下，首页重点保留「${v.keepPart}」，其他不常用的卡片先折叠或隐藏到二级菜单里，注意保留我已有的所有历史数据不要丢失。`,
  },
];
