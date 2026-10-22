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
  Heading1,
  Heading2,
  ListTodo,
  List,
  Quote,
  Code2,
  Pilcrow,
  Bold,
  Italic,
  Highlighter,
  RefreshCw,
  Plus,
  ChevronDown,
  RotateCcw,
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
  isIndexed?: boolean;
  onIndexRag?: () => Promise<void>;
  indexingRag?: boolean;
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
  isIndexed,
  onIndexRag,
  indexingRag = false,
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

  // 4. State Dropdown Mẫu ghi chú nhanh (Templates)
  const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);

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
      const range = selection.getRangeAt(0);
      const selectedContent = range.extractContents();
      const mark = document.createElement('mark');
      mark.className = 'bg-amber-100 text-amber-900 px-1 py-0.5 rounded font-medium';
      mark.appendChild(selectedContent);
      range.insertNode(mark);
      selection.removeAllRanges();
    } else if (type === 'code') {
      const range = selection.getRangeAt(0);
      const selectedContent = range.extractContents();
      const code = document.createElement('code');
      code.className = 'bg-slate-100 text-pink-600 px-1.5 py-0.5 rounded text-[11px] font-mono';
      code.appendChild(selectedContent);
      range.insertNode(code);
      selection.removeAllRanges();
    }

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

  // Chèn khối từ Thanh công cụ 1-click (Toolbar Quick Insert)
  const handleToolbarInsert = (type: BlockType) => {
    const targetBlock = blocks.find((b) => b.id === activeBlockId);
    const plainText = targetBlock
      ? targetBlock.content.replace(/<[^>]+>/g, '').trim()
      : '';

    // Nếu block đang chọn rỗng, chuyển đổi luôn loại block đó
    if (targetBlock && !plainText) {
      handleConvertType(targetBlock.id, type);
      return;
    }

    // Nếu có nội dung hoặc chưa chọn, chèn block mới bên dưới
    const afterId = activeBlockId || (blocks.length > 0 ? blocks[blocks.length - 1].id : '');
    handleInsertBelow(afterId, type);
  };

  // Khi chọn 1 lệnh từ Slash Menu
  const handleSelectSlashCommand = (type: BlockType) => {
    if (!slashMenu.targetBlockId) return;

    setBlocks((prev) =>
      prev.map((b) => {
        if (b.id === slashMenu.targetBlockId) {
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
        { id: generateId(), type: 'quote', content: `Phạm vi: ${groupName || 'Chung'} > ${tagName || 'Mặc định'}` },
        { id: generateId(), type: 'heading-2', content: 'Mục tiêu chính' },
        { id: generateId(), type: 'bullet-list', content: 'Hoàn thành các tiêu chí nghiệm thu đúng tiến độ' },
        { id: generateId(), type: 'bullet-list', content: 'Tối ưu hóa mã nguồn và đảm bảo chất lượng kiểm thử' },
        { id: generateId(), type: 'heading-2', content: 'Danh sách việc cần làm (Checklist)' },
        { id: generateId(), type: 'checkbox-list', content: 'Thiết kế giao diện và tối ưu trải nghiệm người dùng', checked: true },
        { id: generateId(), type: 'checkbox-list', content: 'Kết nối và xử lý logic API Backend', checked: false },
        { id: generateId(), type: 'checkbox-list', content: 'Đồng bộ hóa dữ liệu vào hệ thống Vector RAG', checked: false },
      ];
    } else if (templateType === 'meeting') {
      templateBlocks = [
        { id: generateId(), type: 'heading-1', content: `Biên bản thảo luận: ${taskTitle}` },
        { id: generateId(), type: 'bullet-list', content: 'Thời gian: ' + new Date().toLocaleDateString('vi-VN') },
        { id: generateId(), type: 'bullet-list', content: 'Thành phần tham gia: Nhóm kỹ thuật & QLDA' },
        { id: generateId(), type: 'heading-2', content: 'Nội dung thống nhất' },
        { id: generateId(), type: 'quote', content: 'Ưu tiên tối ưu hóa trải nghiệm soạn thảo ghi chú và đồng bộ vector AI.' },
        { id: generateId(), type: 'checkbox-list', content: 'Chốt kiến trúc lưu trữ JSON Block + Markdown', checked: true },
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
    setIsTemplateMenuOpen(false);
  };

  const isEditorEmpty =
    blocks.length === 1 && blocks[0].type === 'paragraph' && !blocks[0].content.trim();

  // Thống kê số từ và số ký tự
  const totalWords = blocks.reduce((acc, b) => {
    const text = b.content.replace(/<[^>]+>/g, '').trim();
    return acc + (text ? text.split(/\s+/).length : 0);
  }, 0);

  const totalChars = blocks.reduce((acc, b) => {
    return acc + b.content.replace(/<[^>]+>/g, '').length;
  }, 0);

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      {/* ============================================================= */}
      {/* 1. HEADER TOOLBAR: Context, RAG Status & Auto-save Status      */}
      {/* ============================================================= */}
      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
        {/* Context Chip: Nhóm & Tag của Task */}
        <div className="flex items-center space-x-2 min-w-0">
          <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
          <div className="flex items-center space-x-1.5 text-xs truncate">
            <span className="font-semibold text-slate-800 truncate">{taskTitle}</span>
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

        {/* Cụm Trạng thái RAG & Auto-save & Nút Lưu */}
        <div className="flex items-center space-x-2 shrink-0">
          {/* Module Vector RAG Sync Trực quan */}
          {onIndexRag && (
            <div className="flex items-center space-x-1.5">
              {isIndexed ? (
                <span
                  className="inline-flex items-center space-x-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2.5 py-1 rounded-lg"
                  title="Ghi chú đã được chuyển đổi thành Vector và sẵn sàng cho AI tìm kiếm (Gemini 768D)"
                >
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  <span>RAG: Đã lập chỉ mục</span>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={indexingRag}
                  onClick={onIndexRag}
                  className="inline-flex items-center space-x-1.5 text-[11px] font-semibold bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-300 px-2.5 py-1 rounded-lg transition shadow-2xs disabled:opacity-50 cursor-pointer"
                  title="Ghi chú đã thay đổi. Nhấp để vector hóa ngay cho AI RAG"
                >
                  <RefreshCw className={`w-3 h-3 text-amber-600 ${indexingRag ? 'animate-spin' : ''}`} />
                  <span>{indexingRag ? 'Đang vector hóa...' : '⚡ Đồng bộ RAG'}</span>
                </button>
              )}
            </div>
          )}

          <div className="h-4 w-px bg-slate-200 mx-0.5" />

          {/* Trạng thái Auto-save */}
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
                {lastSavedTime ? `Đã lưu ${lastSavedTime}` : 'Đã lưu tự động'}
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
            className="p-1 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-lg transition"
            title="Lưu thủ công ngay (Ctrl+S)"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ============================================================= */}
      {/* 2. VISUAL FORMAT & INSERT TOOLBAR (Thanh công cụ trực quan)    */}
      {/* ============================================================= */}
      <div className="px-3 py-1.5 bg-white border-b border-slate-100 flex items-center justify-between text-xs text-slate-600 gap-2 select-none relative z-30">
        {/* Vùng cuộn ngang cho các nút Chèn & Định dạng khi màn hình hẹp */}
        <div className="flex items-center space-x-1 overflow-x-auto no-scrollbar py-0.5 min-w-0 flex-1">
          {/* Nhóm Chèn Khối nhanh (1-click block inserts) */}
          <div className="flex items-center space-x-1 shrink-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
              Chèn:
            </span>

            <button
              type="button"
              onClick={() => handleToolbarInsert('paragraph')}
              className="flex items-center space-x-1 px-2 py-1 rounded-md hover:bg-slate-100 hover:text-indigo-600 transition cursor-pointer"
              title="Đoạn văn bản thường"
            >
              <Pilcrow className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px]">Văn bản</span>
            </button>

            <button
              type="button"
              onClick={() => handleToolbarInsert('heading-1')}
              className="flex items-center space-x-1 px-2 py-1 rounded-md hover:bg-slate-100 hover:text-indigo-600 transition cursor-pointer"
              title="Tiêu đề lớn cấp 1"
            >
              <Heading1 className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px] font-bold">H1</span>
            </button>

            <button
              type="button"
              onClick={() => handleToolbarInsert('heading-2')}
              className="flex items-center space-x-1 px-2 py-1 rounded-md hover:bg-slate-100 hover:text-indigo-600 transition cursor-pointer"
              title="Tiêu đề mục cấp 2"
            >
              <Heading2 className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px] font-semibold">H2</span>
            </button>

            <button
              type="button"
              onClick={() => handleToolbarInsert('checkbox-list')}
              className="flex items-center space-x-1 px-2 py-1 rounded-md hover:bg-slate-100 hover:text-emerald-600 transition cursor-pointer"
              title="Danh sách việc cần làm có ô tích (Checklist)"
            >
              <ListTodo className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-[11px]">Checklist</span>
            </button>

            <button
              type="button"
              onClick={() => handleToolbarInsert('bullet-list')}
              className="flex items-center space-x-1 px-2 py-1 rounded-md hover:bg-slate-100 hover:text-indigo-600 transition cursor-pointer"
              title="Danh sách dấu chấm đầu dòng"
            >
              <List className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px]">Gạch đầu dòng</span>
            </button>

            <button
              type="button"
              onClick={() => handleToolbarInsert('quote')}
              className="flex items-center space-x-1 px-2 py-1 rounded-md hover:bg-slate-100 hover:text-indigo-600 transition cursor-pointer"
              title="Khối trích dẫn nổi bật"
            >
              <Quote className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px]">Trích dẫn</span>
            </button>

            <button
              type="button"
              onClick={() => handleToolbarInsert('code-block')}
              className="flex items-center space-x-1 px-2 py-1 rounded-md hover:bg-slate-100 hover:text-pink-600 transition cursor-pointer"
              title="Khối mã lập trình (Code block)"
            >
              <Code2 className="w-3.5 h-3.5 text-pink-500" />
              <span className="text-[11px]">Mã code</span>
            </button>
          </div>

          {/* Vách ngăn */}
          <div className="h-4 w-px bg-slate-200 mx-1 shrink-0" />

          {/* Nhóm Định dạng chữ cho đoạn chọn (B, I, Highlight, Code) */}
          <div className="flex items-center space-x-1 shrink-0">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleFormat('bold')}
              className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded-md transition cursor-pointer"
              title="In đậm chữ đang bôi đen (Ctrl+B)"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleFormat('italic')}
              className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded-md transition cursor-pointer"
              title="In nghiêng chữ đang bôi đen (Ctrl+I)"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleFormat('highlight')}
              className="flex items-center space-x-1 px-1.5 py-1 hover:bg-amber-50 text-amber-700 rounded-md transition text-[11px] font-medium cursor-pointer"
              title="Tô màu sáng chữ đang bôi đen"
            >
              <Highlighter className="w-3 h-3 text-amber-500" />
              <span>Tô màu</span>
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleFormat('code')}
              className="flex items-center space-x-1 px-1.5 py-1 hover:bg-pink-50 text-pink-700 rounded-md transition text-[11px] font-mono cursor-pointer"
              title="Mã nội dòng chữ đang bôi đen"
            >
              <Code className="w-3 h-3 text-pink-500" />
              <span>Inline</span>
            </button>
          </div>
        </div>

        {/* Vách ngăn cố định */}
        <div className="h-4 w-px bg-slate-200 mx-0.5 shrink-0" />

        {/* Menu Dropdown Mẫu ghi chú có sẵn (Templates) */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setIsTemplateMenuOpen(!isTemplateMenuOpen)}
            className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg transition text-xs font-semibold cursor-pointer border shadow-2xs ${
              isTemplateMenuOpen
                ? 'bg-indigo-100 text-indigo-900 border-indigo-300 ring-2 ring-indigo-400/20'
                : 'bg-indigo-50/80 hover:bg-indigo-100/80 text-indigo-700 border-indigo-200/80'
            }`}
            title="Chọn mẫu tài liệu ghi chú có sẵn"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Mẫu sẵn</span>
            <ChevronDown className={`w-3 h-3 text-indigo-500 transition-transform duration-200 ${isTemplateMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isTemplateMenuOpen && (
            <>
              {/* Backdrop để đóng khi click ra ngoài */}
              <div
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setIsTemplateMenuOpen(false)}
              />
              <div
                className="absolute right-0 top-full mt-1.5 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 animate-scaleUp"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
                  Chọn mẫu tài liệu cấu trúc:
                </div>

                <button
                  type="button"
                  onClick={() => applyTemplate('task_plan')}
                  className="w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-indigo-50/80 transition cursor-pointer group"
                >
                  <div className="w-7 h-7 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0 group-hover:scale-105 transition-transform">
                    <ListPlus className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 group-hover:text-indigo-600 transition">Kế hoạch & Checklist</p>
                    <p className="text-[10px] text-slate-400 truncate">Mục tiêu & đầu việc chi tiết</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => applyTemplate('meeting')}
                  className="w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-sky-50/80 transition cursor-pointer group"
                >
                  <div className="w-7 h-7 rounded-lg bg-sky-100 flex items-center justify-center text-sky-600 shrink-0 group-hover:scale-105 transition-transform">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 group-hover:text-sky-600 transition">Biên bản thảo luận</p>
                    <p className="text-[10px] text-slate-400 truncate">Thời gian & kết luận cuộc họp</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => applyTemplate('code_spec')}
                  className="w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-pink-50/80 transition cursor-pointer group"
                >
                  <div className="w-7 h-7 rounded-lg bg-pink-100 flex items-center justify-center text-pink-600 shrink-0 group-hover:scale-105 transition-transform">
                    <Code className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 group-hover:text-pink-600 transition">Đặc tả kỹ thuật & API</p>
                    <p className="text-[10px] text-slate-400 truncate">Code block & tài liệu endpoint</p>
                  </div>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ============================================================= */}
      {/* 3. BODY SOẠN THẢO BLOCKS                                      */}
      {/* ============================================================= */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-0.5 relative cursor-text min-h-[300px]"
        onClick={() => {
          if (blocks.length === 0) {
            handleInsertBelow('', 'paragraph');
          }
        }}
      >
        {/* Banner Mẫu nhanh nếu ghi chú đang hoàn toàn trống */}
        {isEditorEmpty && (
          <div className="p-4 mb-3 bg-gradient-to-r from-indigo-50/50 via-sky-50/40 to-slate-50 border border-indigo-100/80 rounded-xl">
            <div className="flex items-center space-x-2 text-xs font-semibold text-indigo-900 mb-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>Bắt đầu nhanh với mẫu tài liệu có sẵn:</span>
            </div>
            <div className="flex items-center space-x-2 flex-wrap gap-y-1.5">
              <button
                type="button"
                onClick={() => applyTemplate('task_plan')}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-indigo-50/80 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-medium shadow-2xs transition cursor-pointer"
              >
                <ListPlus className="w-3.5 h-3.5" />
                <span>Kế hoạch & Checklist</span>
              </button>
              <button
                type="button"
                onClick={() => applyTemplate('meeting')}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-indigo-50/80 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-medium shadow-2xs transition cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Biên bản thảo luận</span>
              </button>
              <button
                type="button"
                onClick={() => applyTemplate('code_spec')}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-indigo-50/80 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-medium shadow-2xs transition cursor-pointer"
              >
                <Code className="w-3.5 h-3.5" />
                <span>Đặc tả kỹ thuật & API</span>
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
              setIsTemplateMenuOpen(false);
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

        {/* Vùng bấm nhanh thêm dòng mới ở đáy editor */}
        <div
          onClick={() => handleInsertBelow(blocks[blocks.length - 1]?.id || '', 'paragraph')}
          className="mt-3 py-2 px-3 text-xs text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/30 rounded-lg cursor-pointer transition flex items-center space-x-1.5 border border-dashed border-transparent hover:border-indigo-200 select-none"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nhấp vào đây để thêm dòng mới (hoặc gõ '/' để chọn khối)...</span>
        </div>

        {/* Popover Slash Command Menu khi gõ / */}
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

        {/* Inline Formatting Toolbar khi bôi đen chữ */}
        <InlineToolbar
          position={toolbarPosition}
          onFormat={handleFormat}
        />
      </div>

      {/* ============================================================= */}
      {/* 4. FOOTER: Thống kê chi tiết & Phím tắt gợi ý                  */}
      {/* ============================================================= */}
      <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-400 select-none">
        <div className="flex items-center space-x-2">
          <span>Gõ <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded font-mono font-bold text-[10px] shadow-2xs">/</kbd> để chèn khối</span>
          <span>•</span>
          <span>Bôi đen text để định dạng</span>
        </div>
        <div className="flex items-center space-x-2 font-mono text-[10px] text-slate-500">
          <span>{totalWords} từ</span>
          <span>•</span>
          <span>{totalChars} ký tự</span>
          <span>•</span>
          <span className="font-semibold text-indigo-600">{blocks.length} khối (blocks)</span>
        </div>
      </div>
    </div>
  );
};
