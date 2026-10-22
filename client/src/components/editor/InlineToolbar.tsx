import React from 'react';
import {
  Bold,
  Italic,
  Highlighter,
  Code,
} from 'lucide-react';

interface InlineToolbarProps {
  position: { top: number; left: number } | null;
  onFormat: (formatType: 'bold' | 'italic' | 'highlight' | 'code') => void;
}

export const InlineToolbar: React.FC<InlineToolbarProps> = ({
  position,
  onFormat,
}) => {
  if (!position) return null;

  return (
    <div
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
      }}
      className="fixed z-50 -translate-x-1/2 -translate-y-full mb-2 flex items-center space-x-1 bg-slate-900/95 backdrop-blur-md text-white px-2 py-1.5 rounded-xl shadow-xl border border-slate-700 ring-1 ring-white/10 animate-in fade-in zoom-in-95 duration-100 select-none"
      onMouseDown={(e) => {
        // Ngăn blur mất selection khi bấm vào toolbar
        e.preventDefault();
      }}
    >
      {/* Bold */}
      <button
        type="button"
        onClick={() => onFormat('bold')}
        className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white transition"
        title="In đậm (Bold - Ctrl+B)"
      >
        <Bold className="w-3.5 h-3.5" />
      </button>

      {/* Italic */}
      <button
        type="button"
        onClick={() => onFormat('italic')}
        className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white transition"
        title="In nghiêng (Italic - Ctrl+I)"
      >
        <Italic className="w-3.5 h-3.5" />
      </button>

      <div className="w-px h-4 bg-slate-700 mx-0.5" />

      {/* Highlight */}
      <button
        type="button"
        onClick={() => onFormat('highlight')}
        className="flex items-center space-x-1 px-2 py-1 hover:bg-slate-800 rounded-lg text-amber-300 hover:text-amber-200 text-[11px] font-semibold transition"
        title="Tô sáng (Highlight)"
      >
        <Highlighter className="w-3.5 h-3.5" />
        <span>Highlight</span>
      </button>

      {/* Code inline */}
      <button
        type="button"
        onClick={() => onFormat('code')}
        className="flex items-center space-x-1 px-2 py-1 hover:bg-slate-800 rounded-lg text-pink-300 hover:text-pink-200 text-[11px] font-mono transition"
        title="Mã nội dòng (Inline code)"
      >
        <Code className="w-3.5 h-3.5" />
        <span>Code</span>
      </button>
    </div>
  );
};
