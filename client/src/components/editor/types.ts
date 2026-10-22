export type BlockType =
  | 'paragraph'
  | 'heading-1'
  | 'heading-2'
  | 'bullet-list'
  | 'checkbox-list'
  | 'quote'
  | 'code-block';

export interface Block {
  id: string;
  type: BlockType;
  content: string; // Plain text or HTML formatted string (<b>, <i>, <mark>, <code>)
  checked?: boolean; // For checkbox-list
  language?: string; // For code-block (e.g., 'typescript', 'javascript', 'python', 'sql')
}

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

export interface SlashCommand {
  id: BlockType;
  title: string;
  subtitle: string;
  iconName: string;
  badge?: string;
}
