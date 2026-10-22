import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Check,
  Cloud,
  CloudCheck,
  Loader2,
  AlertCircle,
  Sparkles,
  FileText,
  ListPlus,
  Code,
  BookOpen,
} from 'lucide-react';
import { Block, BlockType, SaveStatus } from './types';
import { BlockItem } from './BlockItem';
import { SlashMenu } from './SlashMenu';
import { InlineToolbar } from './InlineToolbar';
import {
  generateId,
  serializeBlocksToText,
  deserializeNoteToBlocks,
} from './utils';
import { api } from '../../services/api';

interface BlockEditorProps {
  taskId: number;
  taskTitle: string;
  groupName?: string;
  tagName?: string;
  tagColor?: string;
  initialContentText?: string | null;
  initialContentJson?: any;
  onSaved?: () => void;
}

export const BlockEditor: React.FC<BlockEditorProps> = ({
  taskId,
  taskTitle,
  groupName,
  tagName,
  tagColor,
  initialContentText,
  initialContentJson,
  onSaved,
}) => {
  // 1. Quản lý danh sách Blocks
  const [blocks, setBlocks] = useState<Block[]>(() =>
    deserializeNoteToBlocks(initialContentText, initialContentJson)
  );

  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);

  // 2. State Slash Command Menu (/)
  const [slashMenu, setSlashMenu] = useState<{
    isOpen: boolean;
    position: { top: number; left: number };
    query: string;
    targetBlockId: string | null;
  }>({
    isOpen: false,
    position: { top: 0, left: 0 },
    query: '',
    targetBlockId: null,
  });

  // 3. State Inline Formatting Toolbar (Bold, Italic, Highlight, Code)
  const [toolbarPosition, setToolbarPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);

  // Ref theo dõi cờ để không auto-save ngay lúc vừa mount component
  const isFirstRender = useRef(true);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cập nhật blocks khi initial note data thay đổi (ví dụ khi mở task khác)
  useEffect(() => {
    const loadedBlocks = deserializeNoteToBlocks(
      initialContentText,
      initialContentJson
    );
    setBlocks(loadedBlocks);
    setSaveStatus('saved');
    isFirstRender.current = true;
  }, [taskId, initialContentText, initialContentJson]);

  // -------------------------------------------------------------
  // HÀM LƯU GHI CHÚ VỀ BACKEND (Gửi cả content_text & content_json)
  // -------------------------------------------------------------
  const saveNoteToBackend = useCallback(
    async (currentBlocks: Block[]) => {
      try {
        setSaveStatus('saving');
        const contentText = serializeBlocksToText(currentBlocks);
        const contentJson = {
          version: '1.0',
          updated_at: new Date().toISOString(),
          blocks: currentBlocks,
        };

        await api.updateTaskNote(taskId, {
          content_text: contentText,
          content_json: contentJson,
        });

        setSaveStatus('saved');
        const now = new Date();
        setLastSavedTime(
          now.toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );

        if (onSaved) onSaved();
      } catch (err) {
        console.error('Lỗi khi lưu ghi chú:', err);
        setSaveStatus('error');
      }
    },
    [taskId, onSaved]
  );

  // -------------------------------------------------------------
  // AUTO-SAVE: Tự động lưu sau 1.5 giây ngưng gõ phím (Debounce 1500ms)
  // -------------------------------------------------------------
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    setSaveStatus('unsaved');

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      saveNoteToBackend(blocks);
    }, 1500);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [blocks, saveNoteToBackend]);

  // Cập nhật vị trí Inline Toolbar khi người dùng bôi đen text
  const handleUpdateSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.toString().trim()) {
      setToolbarPosition(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (rect.width > 0) {
      setToolbarPosition({
        top: rect.top - 8,
        left: rect.left + rect.width / 2,
      });
    }
  };

  // Định dạng chữ: Bold, Italic, Highlight, Code inline
  const handleFormat = (type: 'bold' | 'italic' | 'highlight' | 'code') => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    if (type === 'bold') {
      document.execCommand('bold');
    } else if (type === 'italic') {
      document.execCommand('italic');
    } else if (type === 'highlight') {
      // Bọc thẻ <mark> màu vàng nhạt
      const range = selection.getRangeAt(0);
      const selectedContent = range.extractContents();
      const mark = document.createElement('mark');
      mark.className = 'bg-amber-100 text-amber-900 px-1 py-0.5 rounded font-medium';
      mark.appendChild(selectedContent);
      range.insertNode(mark);
      selection.removeAllRanges();
    } else if (type === 'code') {
      // Bọc thẻ <code> font mono
      const range = selection.getRangeAt(0);
      const selectedContent = range.extractContents();
      const code = document.createElement('code');
      code.className = 'bg-slate-100 text-pink-600 px-1.5 py-0.5 rounded text-[11px] font-mono';
      code.appendChild(selectedContent);
      range.insertNode(code);
      selection.removeAllRanges();
    }

    // Kích hoạt đồng bộ state
    setToolbarPosition(null);
    setBlocks((prev) => [...prev]);
  };

  // -------------------------------------------------------------
  // THAO TÁC KHỐI (BLOCK ACTIONS)
  // -------------------------------------------------------------
  const handleContentChange = (id: string, newContent: string) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, content: newContent } : b))
    );
  };

  const handleCheckedChange = (id: string, checked: boolean) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, checked } : b))
    );
  };

  const handleLanguageChange = (id: string, language: string) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, language } : b))
    );
  };

  const handleInsertBelow = (afterId: string, type: BlockType = 'paragraph') => {
    const newBlock: Block = {
      id: generateId(),
      type,
      content: '',
      checked: false,
    };

    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === afterId);
      if (idx === -1) return [...prev, newBlock];
      const next = [...prev];
      next.splice(idx + 1, 0, newBlock);
      return next;
    });

    setActiveBlockId(newBlock.id);
  };

  const handleDeleteBlock = (id: string) => {
    setBlocks((prev) => {
      if (prev.length <= 1) {
        // Luôn giữ tối thiểu 1 block
        return [{ id: generateId(), type: 'paragraph', content: '' }];
      }
      const idx = prev.findIndex((b) => b.id === id);
      const next = prev.filter((b) => b.id !== id);
      if (idx > 0) {
        setActiveBlockId(next[idx - 1].id);
      } else if (next.length > 0) {
        setActiveBlockId(next[0].id);
      }
      return next;
    });
  };

  const handleConvertType = (id: string, newType: BlockType) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, type: newType } : b))
    );
  };

  // Khi chọn 1 lệnh từ Slash Menu
  const handleSelectSlashCommand = (type: BlockType) => {
    if (!slashMenu.targetBlockId) return;

    setBlocks((prev) =>
      prev.map((b) => {
        if (b.id === slashMenu.targetBlockId) {
          // Xóa dấu / và ký tự gõ sau dấu /
          const cleanedContent = b.content.replace(/\/[a-zA-Z0-9_-]*$/, '').trim();
          return {
            ...b,
            type,
            content: cleanedContent,
            checked: false,
          };
        }
        return b;
      })
    );

    setSlashMenu({
      isOpen: false,
      position: { top: 0, left: 0 },
      query: '',
      targetBlockId: null,
    });
  };

  // -------------------------------------------------------------
  // MẪU GHI CHÚ NHANH (QUICK TEMPLATES)
  // -------------------------------------------------------------
  const applyTemplate = (templateType: 'task_plan' | 'meeting' | 'code_spec') => {
    let templateBlocks: Block[] = [];

    if (templateType === 'task_plan') {
      templateBlocks = [
        { id: generateId(), type: 'heading-1', content: `Kế hoạch: ${taskTitle}` },
        { id: generateId(), type: 'quote', content: `Thực hiện trong phạm vi nhóm ${groupName || 'Chung'} > ${tagName || 'Mặc định'}` },
        { id: generateId(), type: 'heading-2', content: 'Mục tiêu công việc' },
        { id: generateId(), type: 'bullet-list', content: 'Hoàn thành các tiêu chí nghiệm thu đúng tiến độ' },
        { id: generateId(), type: 'bullet-list', content: 'Kiểm thử kỹ lưỡng và tài liệu hóa' },
        { id: generateId(), type: 'heading-2', content: 'Danh sách việc cần làm (Checklist)' },
        { id: generateId(), type: 'checkbox-list', content: 'Thiết kế giao diện và trải nghiệm người dùng', checked: true },
        { id: generateId(), type: 'checkbox-list', content: 'Kết nối và xử lý logic API Backend', checked: false },
        { id: generateId(), type: 'checkbox-list', content: 'Đồng bộ hóa dữ liệu vào hệ thống Vector RAG', checked: false },
      ];
    } else if (templateType === 'meeting') {
      templateBlocks = [
        { id: generateId(), type: 'heading-1', content: `Biên bản thảo luận: ${taskTitle}` },
        { id: generateId(), type: 'bullet-list', content: 'Thời gian: ' + new Date().toLocaleDateString('vi-VN') },
        { id: generateId(), type: 'bullet-list', content: 'Thành phần tham gia: Nhóm kỹ thuật & QLDA' },
        { id: generateId(), type: 'heading-2', content: 'Nội dung thống nhất' },
        { id: generateId(), type: 'quote', content: 'Ưu tiên tối ưu hóa tốc độ tải và trải nghiệm realtime của trình soạn thảo ghi chú.' },
        { id: generateId(), type: 'checkbox-list', content: 'Chốt kiến trúc lưu trữ JSON Block + Markdown raw', checked: true },
        { id: generateId(), type: 'checkbox-list', content: 'Tiến hành triển khai bước tiếp theo', checked: false },
      ];
    } else if (templateType === 'code_spec') {
      templateBlocks = [
        { id: generateId(), type: 'heading-1', content: `Đặc tả kỹ thuật: ${taskTitle}` },
        { id: generateId(), type: 'paragraph', content: 'Cấu trúc endpoint và logic xử lý dữ liệu:' },
        {
          id: generateId(),
          type: 'code-block',
          language: 'typescript',
          content: `// API Endpoint cập nhật ghi chú\nPUT /api/tasks/:id/note\n{\n  "content_text": "Chuỗi văn bản Markdown",\n  "content_json": { "blocks": [...] }\n}`,
        },
        { id: generateId(), type: 'quote', content: 'Lưu ý: Luôn kích hoạt cờ is_indexed = false để hệ thống RAG lập chỉ mục vector lại.' },
      ];
    }

    setBlocks(templateBlocks);
  };

  const isEditorEmpty =
    blocks.length === 1 && blocks[0].type === 'paragraph' && !blocks[0].content.trim();

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* 1. Header Toolbar của Editor */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
        {/* Context Chip: Nhóm & Tag của Task */}
        <div className="flex items-center space-x-2 min-w-0">
          <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
          <div className="flex items-center space-x-1.5 text-xs truncate">
            <span className="font-semibold text-slate-700 truncate">{taskTitle}</span>
            {tagName && (
              <span
                className="inline-flex items-center px-2 py-0.5 text-[10px] font-medium rounded-full text-white shadow-2xs shrink-0"
                style={{ backgroundColor: tagColor || '#6366f1' }}
              >
                {tagName}
              </span>
            )}
            {groupName && (
              <span className="text-[10px] text-slate-500 bg-slate-200/80 px-1.5 py-0.5 rounded truncate shrink-0">
                {groupName}
              </span>
            )}
          </div>
        </div>

        {/* Trạng thái Auto-save */}
        <div className="flex items-center space-x-2 shrink-0">
          {saveStatus === 'saving' && (
            <div className="flex items-center space-x-1 text-[11px] font-medium text-amber-600">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
              <span>Đang lưu...</span>
            </div>
          )}

          {saveStatus === 'unsaved' && (
            <div className="flex items-center space-x-1 text-[11px] font-medium text-slate-400">
              <Cloud className="w-3.5 h-3.5" />
              <span>Đang chỉnh sửa</span>
            </div>
          )}

          {saveStatus === 'saved' && (
            <div className="flex items-center space-x-1 text-[11px] font-medium text-emerald-600">
              <CloudCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                Đã lưu {lastSavedTime ? `lúc ${lastSavedTime}` : 'tự động'}
              </span>
            </div>
          )}

          {saveStatus === 'error' && (
            <div className="flex items-center space-x-1 text-[11px] font-medium text-rose-600">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Lỗi lưu</span>
            </div>
          )}

          {/* Nút lưu thủ công tức thì */}
          <button
            type="button"
            onClick={() => saveNoteToBackend(blocks)}
            className="p-1 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded transition"
            title="Lưu ngay (Ctrl+S)"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Body Soạn thảo Blocks */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-0.5 relative cursor-text min-h-[300px]"
        onClick={() => {
          if (blocks.length === 0) {
            handleInsertBelow('', 'paragraph');
          }
        }}
      >
        {/* Banner Mẫu nhanh nếu ghi chú đang trống */}
        {isEditorEmpty && (
          <div className="p-3 mb-3 bg-indigo-50/40 border border-indigo-100 rounded-xl">
            <div className="flex items-center space-x-1.5 text-xs font-semibold text-indigo-900 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Bắt đầu nhanh với mẫu có sẵn:</span>
            </div>
            <div className="flex items-center space-x-2 flex-wrap gap-y-1.5">
              <button
                type="button"
                onClick={() => applyTemplate('task_plan')}
                className="flex items-center space-x-1 px-2.5 py-1 bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-medium shadow-2xs transition"
              >
                <ListPlus className="w-3.5 h-3.5" />
                <span>Kế hoạch & Checklist</span>
              </button>
              <button
                type="button"
                onClick={() => applyTemplate('meeting')}
                className="flex items-center space-x-1 px-2.5 py-1 bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-medium shadow-2xs transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Biên bản thảo luận</span>
              </button>
              <button
                type="button"
                onClick={() => applyTemplate('code_spec')}
                className="flex items-center space-x-1 px-2.5 py-1 bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-medium shadow-2xs transition"
              >
                <Code className="w-3.5 h-3.5" />
                <span>Kỹ thuật & Code Block</span>
              </button>
            </div>
          </div>
        )}

        {/* Danh sách Blocks */}
        {blocks.map((block, index) => (
          <BlockItem
            key={block.id}
            block={block}
            index={index}
            isActive={activeBlockId === block.id}
            onFocus={() => {
              setActiveBlockId(block.id);
              setSlashMenu((prev) => ({ ...prev, isOpen: false }));
            }}
            onChangeContent={(newContent) => handleContentChange(block.id, newContent)}
            onChangeChecked={(checked) => handleCheckedChange(block.id, checked)}
            onChangeLanguage={(lang) => handleLanguageChange(block.id, lang)}
            onInsertBelow={() => handleInsertBelow(block.id, 'paragraph')}
            onDeleteBlock={() => handleDeleteBlock(block.id)}
            onConvertType={(newType) => handleConvertType(block.id, newType)}
            onOpenSlashMenu={(position, query) => {
              setSlashMenu({
                isOpen: true,
                position,
                query,
                targetBlockId: block.id,
              });
            }}
            onUpdateSelection={handleUpdateSelection}
          />
        ))}

        {/* 3. Slash Command Popover khi gõ / */}
        {slashMenu.isOpen && (
          <SlashMenu
            position={slashMenu.position}
            query={slashMenu.query}
            onSelect={handleSelectSlashCommand}
            onClose={() =>
              setSlashMenu({
                isOpen: false,
                position: { top: 0, left: 0 },
                query: '',
                targetBlockId: null,
              })
            }
          />
        )}

        {/* 4. Inline Formatting Toolbar khi bôi đen chữ */}
        <InlineToolbar
          position={toolbarPosition}
          onFormat={handleFormat}
        />
      </div>

      {/* 5. Editor Footer Tips */}
      <div className="px-4 py-2 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 select-none">
        <div className="flex items-center space-x-2">
          <span>Gõ <kbd className="px-1 py-0.5 bg-slate-200 text-slate-600 rounded font-mono font-bold text-[10px]">/</kbd> để chèn block</span>
          <span>•</span>
          <span>Bôi đen text để định dạng</span>
        </div>
        <div>
          <span>{blocks.length} khối (blocks)</span>
        </div>
      </div>
    </div>
  );
};
