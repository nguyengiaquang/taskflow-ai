import {
  Group,
  Tag,
  Task,
  Note,
  ActiveTimerData,
  TaskStatus,
} from '../types';

const BASE_URL = 'http://localhost:5000/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const json = await response.json();

  if (!response.ok || json.success === false) {
    throw new Error(json.message || 'Có lỗi xảy ra khi gọi API');
  }

  return json.data;
}

export const api = {
  // 1. Groups API
  getGroups: () => request<Group[]>('/groups'),
  createGroup: (name: string, color: string) =>
    request<Group>('/groups', {
      method: 'POST',
      body: JSON.stringify({ name, color }),
    }),
  deleteGroup: (id: number) =>
    request<null>(`/groups/${id}`, { method: 'DELETE' }),

  // 2. Tags API
  getTags: (groupId?: number) =>
    request<Tag[]>(groupId ? `/tags?group_id=${groupId}` : '/tags'),
  createTag: (name: string, color: string, group_id: number) =>
    request<Tag>('/tags', {
      method: 'POST',
      body: JSON.stringify({ name, color, group_id }),
    }),
  deleteTag: (id: number) =>
    request<null>(`/tags/${id}`, { method: 'DELETE' }),

  // 3. Tasks API
  getTasks: (params: {
    status?: TaskStatus;
    tag_id?: number;
    group_id?: number;
    search?: string;
  } = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.tag_id) query.append('tag_id', params.tag_id.toString());
    if (params.group_id) query.append('group_id', params.group_id.toString());
    if (params.search) query.append('search', params.search);

    const queryString = query.toString();
    return request<Task[]>(queryString ? `/tasks?${queryString}` : '/tasks');
  },
  getTaskById: (id: number) => request<Task>(`/tasks/${id}`),
  createTask: (data: { title: string; tag_id?: number | null; status?: TaskStatus }) =>
    request<Task>('/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateTask: (id: number, data: Partial<Task>) =>
    request<Task>(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteTask: (id: number) => request<null>(`/tasks/${id}`, { method: 'DELETE' }),

  // 4. Time Tracking API
  startTimer: (taskId: number) =>
    request<{
      time_log: any;
      task: Task;
      message: string;
      paused_tasks_count: number;
    }>(`/tasks/${taskId}/start-timer`, { method: 'POST' }),

  stopTimer: (taskId: number) =>
    request<{
      time_log: any;
      task: Task;
      session_duration_seconds: number;
      message: string;
    }>(`/tasks/${taskId}/stop-timer`, { method: 'POST' }),

  getActiveTimer: () => request<ActiveTimerData | null>('/tasks/active-timer'),

  // 5. Task Notes API
  getTaskNote: (taskId: number) => request<Note>(`/tasks/${taskId}/note`),
  updateTaskNote: (
    taskId: number,
    data: { content_text?: string; content_json?: any }
  ) =>
    request<Note>(`/tasks/${taskId}/note`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // 6. RAG API
  searchRag: (query: string, scope_filter?: any, top_k = 5) =>
    request<{
      query: string;
      results: Array<{
        id: number;
        task_id: number;
        task_title: string;
        content_chunk: string;
        similarity_score: number;
      }>;
    }>('/rag/search', {
      method: 'POST',
      body: JSON.stringify({ query, scope_filter, top_k }),
    }),

  indexTask: (taskId: number) =>
    request<{ chunks_created: number; message: string }>(`/rag/index-task/${taskId}`, {
      method: 'POST',
    }),

  getRagStatus: () => request<any>('/rag/status'),
};
