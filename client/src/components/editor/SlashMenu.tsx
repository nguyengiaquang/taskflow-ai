import React, { useEffect, useState } from 'react';
import {
  Heading1,
  Heading2,
  ListTodo,
  List,
  Quote,
  Code2,
  Pilcrow,
} from 'lucide-react';
import { BlockType, SlashCommand } from './types';

interface SlashMenuProps {
  position: { top: number; left: number };
  query: string;
  onSelect: (type: BlockType) => void;
  onClose: () => void;
}

const COMMANDS: SlashCommand[] = [
  {
    id: 'heading-1',
    title: 'Heading 1',
    subtitle: 'Tiêu đề phần lớn (H1)',
    iconName: 'Heading1',
    badge: '# H1',
  },
  {
    id: 'heading-2',
    title: 'Heading 2',
    subtitle: 'Tiêu đề mục phụ (H2)',
    iconName: 'Heading2',
    badge: '## H2',
  },
  {
    id: 'checkbox-list',
    title: 'Checkbox List (To-do)',
    subtitle: 'Danh sách việc cần làm có ô tích chọn',
    iconName: 'ListTodo',
    badge: '[]',
  },
  {
    id: 'bullet-list',
    title: 'Bullet List',
    subtitle: 'Danh sách dấu đầu dòng đơn giản',
    iconName: 'List',
    badge: '•',
  },
  {
    id: 'quote',
    title: 'Quote',
    subtitle: 'Khối trích dẫn nổi bật',
    iconName: 'Quote',
    badge: '>',
  },
  {
    id: 'code-block',
    title: 'Code Block',
    subtitle: 'Đoạn mã lập trình font monospace',
    iconName: 'Code2',
    badge: '</>',
  },
  {
    id: 'paragraph',
    title: 'Văn bản thường',
    subtitle: 'Đoạn văn bản tiêu chuẩn',
    iconName: 'Pilcrow',
    badge: '¶',
  },
];

export const SlashMenu: React.FC<SlashMenuProps> = ({
  position,
  query,
  onSelect,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Lọc các lệnh theo từ khóa gõ sau dấu /
  const filteredCommands = COMMANDS.filter((cmd) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return (
      cmd.title.toLowerCase().includes(q) ||
      cmd.subtitle.toLowerCase().includes(q) ||
      cmd.id.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Xử lý phím điều hướng mũi tên và Enter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < filteredCommands.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredCommands.length - 1
        );
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          onSelect(filteredCommands[selectedIndex].id);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredCommands, selectedIndex, onSelect, onClose]);

  const renderIcon = (name: string) => {
    switch (name) {
      case 'Heading1':
        return <Heading1 className="w-4 h-4 text-indigo-600" />;
      case 'Heading2':
        return <Heading2 className="w-4 h-4 text-indigo-600" />;
      case 'ListTodo':
        return <ListTodo className="w-4 h-4 text-emerald-600" />;
      case 'List':
        return <List className="w-4 h-4 text-blue-600" />;
      case 'Quote':
        return <Quote className="w-4 h-4 text-amber-600" />;
      case 'Code2':
        return <Code2 className="w-4 h-4 text-purple-600" />;
      case 'Pilcrow':
      default:
        return <Pilcrow className="w-4 h-4 text-slate-600" />;
    }
  };

  // Định vị thông minh để menu luôn nằm trọn trong màn hình
  const menuWidth = 288;
  const menuHeight = 280;
  const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const screenHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

  let safeLeft = position.left;
  if (safeLeft + menuWidth > screenWidth - 16) {
    safeLeft = screenWidth - menuWidth - 24;
  }
  if (safeLeft < 16) safeLeft = 16;

  let safeTop = position.top;
  if (safeTop + menuHeight > screenHeight - 16) {
    safeTop = Math.max(16, safeTop - menuHeight - 32);
  }

  return (
    <div
      style={{
        top: `${safeTop}px`,
        left: `${safeLeft}px`,
      }}
      className="fixed z-50 w-72 max-h-80 overflow-y-auto bg-white/95 backdrop-blur-md rounded-xl shadow-2xl border border-slate-200 ring-1 ring-black/5 p-1 animate-in fade-in duration-150"
    >
      <div className="px-3 py-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 flex items-center justify-between">
        <span>Chọn loại khối (Blocks)</span>
        {query && <span className="font-mono text-indigo-600">/{query}</span>}
      </div>

      {filteredCommands.length === 0 ? (
        <div className="py-4 text-center text-xs text-slate-400">
          Không tìm thấy khối nào phù hợp
        </div>
      ) : (
        <div className="py-1 space-y-0.5">
          {filteredCommands.map((cmd, index) => {
            const isSelected = index === selectedIndex;
            return (
              <button
                key={cmd.id}
                type="button"
                onClick={() => onSelect(cmd.id)}
                onMouseEnter={() => setSelectedIndex(index)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition ${
                  isSelected
                    ? 'bg-indigo-50/90 text-indigo-950 font-medium'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <div className="p-1.5 bg-slate-100 rounded-md shrink-0">
                    {renderIcon(cmd.iconName)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">
                      {cmd.title}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {cmd.subtitle}
                    </p>
                  </div>
                </div>

                {cmd.badge && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 shrink-0 ml-2">
                    {cmd.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
