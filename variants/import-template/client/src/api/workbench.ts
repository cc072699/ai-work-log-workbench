import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';

async function request<T = any>(url: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET', data?: any): Promise<T> {
  const res = await axiosForBackend({
    url,
    method,
    data,
  });
  return res.data as T;
}

export const workbenchApi = {
  getWorkspace: () => request<{ data: any }>('/api/workbench', 'GET'),
  updateProfile: (updates: Record<string, any>) =>
    request('/api/workbench/profile', 'PATCH', updates),

  addDirection: (payload: { name: string; emoji?: string; color?: string }) =>
    request('/api/workbench/directions', 'POST', payload),
  deleteDirection: (id: string) =>
    request(`/api/workbench/directions/${id}`, 'DELETE'),

  addNote: (payload: {
    title?: string;
    content?: string;
    directionId?: string;
    images?: string[];
    tags?: string[];
  }) => request('/api/workbench/notes', 'POST', payload),
  deleteNote: (id: string) => request(`/api/workbench/notes/${id}`, 'DELETE'),
  aiTransformNotes: (noteIds: string[], mode: string) =>
    request('/api/workbench/notes/ai-transform', 'POST', { noteIds, mode }),

  addTodo: (payload: { title: string; priority?: string; dueDate?: string; source?: string }) =>
    request('/api/workbench/todos', 'POST', payload),
  updateTodo: (id: string, payload: Record<string, any>) =>
    request(`/api/workbench/todos/${id}`, 'PATCH', payload),
  deleteTodo: (id: string) => request(`/api/workbench/todos/${id}`, 'DELETE'),
  aiRankTodos: () => request('/api/workbench/todos/ai-rank', 'POST'),

  bindChats: (chats: { id: string; name: string }[]) =>
    request('/api/workbench/sources/chats', 'POST', { chats }),
  addDoc: (payload: { title: string; url?: string }) =>
    request('/api/workbench/sources/docs', 'POST', payload),
  removeDoc: (id: string) =>
    request(`/api/workbench/sources/docs/${id}`, 'DELETE'),
  toggleSource: (kind: 'chat' | 'doc', id: string) =>
    request('/api/workbench/sources/toggle', 'POST', { kind, id }),
  addSnippet: (payload: { sourceName?: string; content: string }) =>
    request('/api/workbench/sources/snippet', 'POST', payload),
  runSync: () => request('/api/workbench/sync/run', 'POST'),
  adoptTodo: (briefingId: string, extractedId: string) =>
    request('/api/workbench/sync/adopt-todo', 'POST', { briefingId, extractedId }),

  getAiContext: () =>
    request<{
      userName: string;
      role: string;
      today: string;
      stats: Record<string, number>;
      contextPrompt: string;
    }>('/api/workbench/ai/context', 'GET'),
  aiChat: (message: string, reply?: string) =>
    request('/api/workbench/ai/chat', 'POST', { message, reply }),
};
