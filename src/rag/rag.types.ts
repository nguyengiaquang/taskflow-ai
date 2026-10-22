export type ScopeType = 'all' | 'group' | 'tag' | 'task';

export interface ScopeFilter {
  scope?: ScopeType;
  group_id?: number;
  tag_id?: number;
  task_id?: number;
}

export interface DocumentChunkItem {
  id: number;
  task_id: number;
  tag_id: number | null;
  group_id: number | null;
  task_title: string | null;
  content_chunk: string;
  similarity_score?: number;
  created_at?: Date;
}

export interface SearchRelevantChunksResult {
  query: string;
  scope_filter: ScopeFilter;
  top_k: number;
  total_chunks_matched: number;
  results: DocumentChunkItem[];
}

export interface ChunkingOptions {
  minWords?: number; // Mặc định: 300 từ
  maxWords?: number; // Mặc định: 500 từ
  overlapWords?: number; // Mặc định: 40 từ
}
