import React, { useRef, useEffect } from 'react';
import {
  Plus,
  GripVertical,
  Check,
  Copy,
  CheckSquare,
  Square,
  Trash2,
} from 'lucide-react';
import { Block, BlockType } from './types';

interface BlockItemProps {
  block: Block;
  index: number;
  isActive: boolean;
  onFocus: () => void;
  onChangeContent: (content: string) => void;
  onChangeChecked?: (checked: boolean) => void;
  onChangeLanguage?: (language: string) => void;
  onInsertBelow: () => void;
  onDeleteBlock: () => void;
  onConvertType: (type: BlockType) => void;
  onOpenSlashMenu: (position: { top: number; left: number }, query: string) => void;
  onUpdateSelection: () => void;
}

export const BlockItem: React.FC<BlockItemProps> = ({
  block,
  index,
  isActive,
  onFocus,
  onChangeContent,
  onChangeChecked,
  onChangeLanguage,
  onInsertBelow,
  onDeleteBlock,
  onConvertType,
  onOpenSlashMenu,
  onUpdateSelection,
}) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = React.useState(false);

  // Đồng bộ nội dung vào DOM nếu DOM khác với block.content hoặc khi chuyển đổi block.type
  useEffect(() => {
    if (contentRef.current) {
      if (document.activeElement !== contentRef.current || !block.content) {
        contentRef.current.innerHTML = block.content;
      }
    }
  }, [block.content, block.type]);

  // Focus khi block trở thành active
  useEffect(() => {
    if (isActive && contentRef.current && document.activeElement !== contentRef.current) {
      contentRef.current.focus();
    }
  }, [isActive]);

  const handleInput = () => {
    if (!contentRef.current) return;
    const text = contentRef.current.innerHTML;
    onChangeContent(text);

    // Kiểm tra nếu người dùng vừa gõ dấu '/'
    const plainText = contentRef.current.innerText || '';
    const slashIdx = plainText.lastIndexOf('/');
    if (slashIdx !== -1) {
      const query = plainText.substring(slashIdx + 1).trim();
      const rect = contentRef.current.getBoundingClientRect();
      onOpenSlashMenu(
        {
          top: rect.bottom + window.scrollY + 4,
          left: Math.max(rect.left + window.scrollX, 20),
        },
        query
      );
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onInsertBelow();
    } else if (e.key === 'Backspace') {
      const plainText = contentRef.current?.innerText || '';
      if (!plainText.trim() || plainText === '\n') {
        e.preventDefault();
        if (block.type !== 'paragraph') {
          // Nếu đang là block đặc biệt (heading, checklist...), chuyển về paragraph trước
          onConvertType('paragraph');
        } else {
          // Nếu đã là paragraph rỗng thì xóa block
          onDeleteBlock();
        }
      }
    }
  };

  const handleCopyCode = () => {
    const raw = contentRef.current?.innerText || '';
    navigator.clipboard.writeText(raw);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getPlaceholder = () => {
    switch (block.type) {
      case 'heading-1':
        return 'Tiêu đề lớn 1...';
      case 'heading-2':
        return 'Tiêu đề phụ 2...';
      case 'checkbox-list':
        return 'Việc cần làm...';
      case 'bullet-list':
        return 'Mục danh sách...';
      case 'quote':
        return 'Trích dẫn...';
      case 'code-block':
        return '// Nhập mã lập trình...';
      case 'paragraph':
      default:
        return index === 0 ? "Nhập ghi chú hoặc gõ '/' để xem lệnh..." : "Gõ '/' để chọn khối...";
    }
  };

  return (
    <div
      className={`group relative flex items-start space-x-1.5 py-1 px-1 rounded-lg transition-colors ${
        isActive ? 'bg-slate-50/90' : 'hover:bg-slate-50/40'
      }`}
    >
      {/* 1. Nút Hover Controls (Insert + Delete + Drag icon) */}
      <div className="flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 transition-opacity select-none pt-1 shrink-0 text-slate-400">
        <button
          type="button"
          onClick={onInsertBelow}
          className="p-1 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition cursor-pointer"
          title="Thêm khối mới bên dưới"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onDeleteBlock}
          className="p-1 hover:text-rose-600 hover:bg-rose-50 rounded-md transition cursor-pointer"
          title="Xóa khối này"
        >
          <Trash2 className="w-3 h-3" />
        </button>
        <span
          className="cursor-grab p-1 hover:text-slate-700 hover:bg-slate-100 rounded-md"
          title="Gắp và di chuyển khối"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </span>
      </div>

      {/* 2. Tiền tố loại Block (Icon / Checkbox / Bullet) */}
      {block.type === 'checkbox-list' && (
        <button
          type="button"
          onClick={() => onChangeChecked?.(!block.checked)}
          className="mt-1 text-slate-400 hover:text-indigo-600 shrink-0 select-none transition"
        >
          {block.checked ? (
            <CheckSquare className="w-4 h-4 text-emerald-600 fill-emerald-50" />
          ) : (
            <Square className="w-4 h-4 text-slate-300 hover:stroke-indigo-600" />
          )}
        </button>
      )}

      {block.type === 'bullet-list' && (
        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 select-none mx-1" />
      )}

      {/* 3. Nội dung Block chính */}
      <div className="flex-1 min-w-0">
        {block.type === 'code-block' ? (
          <div className="bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-md my-1">
            {/* Header Code Block */}
            <div className="flex items-center justify-between px-3 py-1.5 bg-slate-950/80 border-b border-slate-800 text-[10px] text-slate-400 font-mono">
              <div className="flex items-center space-x-2">
                <span className="flex space-x-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </span>
                <select
                  value={block.language || 'typescript'}
                  onChange={(e) => onChangeLanguage?.(e.target.value)}
                  className="bg-transparent text-slate-300 font-medium focus:outline-none cursor-pointer"
                >
                  <option value="typescript" className="bg-slate-900">TypeScript</option>
                  <option value="javascript" className="bg-slate-900">JavaScript</option>
                  <option value="python" className="bg-slate-900">Python</option>
                  <option value="sql" className="bg-slate-900">SQL</option>
                  <option value="json" className="bg-slate-900">JSON</option>
                  <option value="html" className="bg-slate-900">HTML</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className="flex items-center space-x-1 px-2 py-0.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
              </button>
            </div>

            {/* Code Body Editable */}
            <div
              ref={contentRef}
              contentEditable
              suppressContentEditableWarning
              onInput={handleInput}
              onFocus={onFocus}
              onBlur={onUpdateSelection}
              onKeyUp={onUpdateSelection}
              onMouseUp={onUpdateSelection}
              data-placeholder={getPlaceholder()}
              className="p-3 text-emerald-400 font-mono text-xs leading-relaxed focus:outline-none whitespace-pre-wrap selection:bg-indigo-600/50"
            />
          </div>
        ) : (
          <div
            ref={contentRef}
            contentEditable
            suppressContentEditableWarning
            onInput={handleInput}
            onFocus={onFocus}
            onBlur={onUpdateSelection}
            onKeyUp={onUpdateSelection}
            onMouseUp={onUpdateSelection}
            onKeyDown={handleKeyDown}
            data-placeholder={getPlaceholder()}
            className={`focus:outline-none transition leading-relaxed min-h-[1.5em] ${
              block.type === 'heading-1'
                ? 'text-lg font-bold text-slate-900 pb-0.5 border-b border-slate-200/60 mt-1 mb-0.5'
                : block.type === 'heading-2'
                ? 'text-sm font-bold text-slate-800 mt-1 mb-0.5'
                : block.type === 'quote'
                ? 'border-l-4 border-indigo-400 pl-3 py-0.5 italic bg-indigo-50/20 text-slate-700 rounded-r'
                : block.type === 'checkbox-list'
                ? `text-xs ${block.checked ? 'line-through text-slate-400' : 'text-slate-800'}`
                : 'text-xs text-slate-800'
            }`}
          />
        )}
      </div>
    </div>
  );
};
