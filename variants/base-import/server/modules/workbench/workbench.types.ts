export interface WorkbenchProfile {
  userId: string;
  name: string;
  role: string;
  department: string;
  bannerId: string;
  customBannerUrl: string;
  showCareMessages: boolean;
  customCareMessages: string[];
  visibleNavs: string[];
}

export interface NoteDirection {
  id: string;
  name: string;
  emoji: string;
  color: string;
}

export interface NoteItem {
  id: string;
  directionId: string;
  title: string;
  content: string;
  images: string[];
  tags: string[];
  pinned: boolean;
  createdAt: string;
}

export interface TodoItem {
  id: string;
  title: string;
  priority: 'high' | 'medium' | 'low';
  status: 'todo' | 'done';
  dueDate: string;
  source: string;
  sourceType: string;
  aiReason: string;
  createdAt: string;
}

export interface ChatSource {
  id: string;
  name: string;
  enabled: boolean;
  unreadCount: number;
}

export interface DocSource {
  id: string;
  title: string;
  updatedAt: string;
  enabled: boolean;
}

export interface RawSnippet {
  id: string;
  sourceName: string;
  sourceType: 'chat' | 'doc';
  author: string;
  time: string;
  content: string;
}

export interface ExtractedTodo {
  id: string;
  title: string;
  priority: 'high' | 'medium' | 'low';
  source: string;
  adopted: boolean;
}

export interface BriefingItem {
  id: string;
  date: string;
  summary: string;
  highlights: string[];
  risks: string[];
  extractedTodos: ExtractedTodo[];
  generatedAt: string;
  mode: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface WorkbenchData {
  profile: WorkbenchProfile;
  directions: NoteDirection[];
  notes: NoteItem[];
  todos: TodoItem[];
  sources: {
    lastSyncAt: string;
    mode: string;
    monitoredChats: ChatSource[];
    monitoredDocs: DocSource[];
    rawSnippets: RawSnippet[];
  };
  briefings: BriefingItem[];
  chatHistory: ChatMessage[];
}
