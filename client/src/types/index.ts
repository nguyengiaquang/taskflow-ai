export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface User {
  id: number;
  email: string;
  name: string;
  avatar?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Group {
  id: number;
  name: string;
  color: string;
  created_at: string;
  tags?: Tag[];
  _count?: {
    tags: number;
  };
}

export interface Tag {
  id: number;
  name: string;
  color: string;
  group_id: number;
  created_at: string;
  group?: {
    id: number;
    name: string;
    color: string;
  };
  _count?: {
    tasks: number;
  };
}

export interface Note {
  id: number;
  task_id: number;
  content_text?: string | null;
  content_json?: any;
  is_indexed: boolean;
  created_at: string;
  updated_at: string;
}

export interface TimeLog {
  id: number;
  task_id: number;
  start_time: string;
  end_time?: string | null;
  duration: number;
  created_at: string;
}

export interface Task {
  id: number;
  title: string;
  status: TaskStatus;
  tag_id?: number | null;
  total_time_spent: number;
  created_at: string;
  updated_at: string;
  tag?: Tag | null;
  note?: Note | null;
  _count?: {
    time_logs: number;
  };
}

export interface ActiveTimerData {
  time_log_id: number;
  task_id: number;
  start_time: string;
  current_elapsed_seconds: number;
  task: Task;
}

export type ViewMode = 'list' | 'kanban' | 'calendar';

export type NavTab = 'all_tasks' | 'calendar' | 'ai_chat' | 'settings';

export interface UserSettings {
  id: number;
  user_id?: number | null;
  gemini_api_key?: string | null;
  system_instruction?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AiPersona {
  id: string;
  name: string;
  icon: string;
  badge: string;
  description: string;
  instructionTemplate: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  relevantChunks?: Array<{
    id: number;
    task_id: number;
    task_title: string;
    content_chunk: string;
    similarity_score: number;
  }>;
  usedGemini?: boolean;
  model?: string;
}
