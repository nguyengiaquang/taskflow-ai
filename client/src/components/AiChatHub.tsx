import React, { useState } from 'react';
import {
  Sparkles,
  Search,
  BookOpen,
  ArrowRight,
  Database,
  ExternalLink,
  Filter,
  Bot,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
} from 'lucide-react';
import { Group, Tag } from '../types';
import { api } from '../services/api';

interface AiChatHubProps {
  groups: Group[];
  tags: Tag[];
  onOpenTask: (taskId: number) => void;
  onOpenSettings?: () => void;
}

export const AiChatHub: React.FC<AiChatHubProps> = ({
  groups,
  tags,
  onOpenTask,
  onOpenSettings,
}) => {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | 'group' | 'tag'>('all');
  const [selectedGroupId, setSelectedGroupId] = useState<number | undefined>();
  const [selectedTagId, setSelectedTagId] = useState<number | undefined>();

  const [loading, setLoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [usedGemini, setUsedGemini] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [searched, setSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSearched(true);
    setAiAnswer(null);
    try {
      const scopeFilter: any = { scope };
      if (scope === 'group' && selectedGroupId) scopeFilter.group_id = selectedGroupId;
      if (scope === 'tag' && selectedTagId) scopeFilter.tag_id = selectedTagId;

      const res = await api.chatWithAi(query.trim(), scopeFilter);
      setAiAnswer(res.answer);
      setUsedGemini(res.used_gemini);
      setResults(res.relevant_chunks || []);
    } catch (err) {
      console.error('Lỗi hỏi đáp AI / RAG:', err);
      // Fallback search chunks nếu chatWithAi lỗi
      try {
        const scopeFilter: any = { scope };
        if (scope === 'group' && selectedGroupId) scopeFilter.group_id = selectedGroupId;
        if (scope === 'tag' && selectedTagId) scopeFilter.tag_id = selectedTagId;
        const res = await api.searchRag(query.trim(), scopeFilter, 5);
        setResults(res.results || []);
      } catch (e2) {
        console.error('Lỗi tìm kiếm fallback:', e2);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      {/* Header Hub */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-gradient-to-r from-purple-100 to-indigo-100 text-indigo-700 rounded-full text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-purple-600 animate-pulse" />
          <span>Google Gemini & RAG Knowledge Engine</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-800">
          Trợ lý AI & Truy vấn Tri thức (RAG)
        </h2>
        <p className="text-xs text-slate-500 max-w-lg mx-auto">
          Hỏi bất kỳ điều gì về công việc và tài liệu ghi chú. AI sẽ áp dụng đúng phong cách tính cách và hướng dẫn bạn đã cài đặt trong Settings.
        </p>

        {onOpenSettings && (
          <div className="pt-1">
            <button
              onClick={onOpenSettings}
              className="inline-flex items-center space-x-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-semibold px-3 py-1 rounded-full bg-indigo-50/80 hover:bg-indigo-100/70 transition"
            >
              <Sliders className="w-3 h-3" />
              <span>Tùy chỉnh Token & Tính cách AI trong Cài đặt ↗</span>
            </button>
          </div>
        )}
      </div>

      {/* Search Input Box */}
      <form
        onSubmit={handleSearch}
        className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-3"
      >
        <div className="flex items-center space-x-2">
          <Search className="w-5 h-5 text-indigo-500 shrink-0 ml-1" />
          <input
            type="text"
            placeholder="Đặt câu hỏi hoặc tra cứu ghi chú (ví dụ: 'Các yêu cầu chính của dự án', 'Làm thế nào để phân rã task này?')..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 text-sm py-2 px-2 focus:outline-none text-slate-800 placeholder-slate-400"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="flex items-center space-x-1.5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition disabled:opacity-50 shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>AI đang phân tích...</span>
              </>
            ) : (
              <>
                <Bot className="w-3.5 h-3.5" />
                <span>Hỏi Trợ lý AI</span>
              </>
            )}
          </button>
        </div>

        {/* Scope Filters */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-medium">Phạm vi:</span>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as any)}
              className="text-xs px-2 py-1 bg-slate-50 border border-slate-200 rounded-md font-medium text-slate-700"
            >
              <option value="all">Toàn bộ kho tri thức</option>
              <option value="group">Theo Nhóm công việc</option>
              <option value="tag">Theo Nhãn (Tag)</option>
            </select>

            {scope === 'group' && (
              <select
                value={selectedGroupId ?? ''}
                onChange={(e) =>
                  setSelectedGroupId(e.target.value ? parseInt(e.target.value, 10) : undefined)
                }
                className="text-xs px-2 py-1 bg-slate-50 border border-slate-200 rounded-md font-medium text-slate-700"
              >
                <option value="">-- Chọn nhóm --</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}

            {scope === 'tag' && (
              <select
                value={selectedTagId ?? ''}
                onChange={(e) =>
                  setSelectedTagId(e.target.value ? parseInt(e.target.value, 10) : undefined)
                }
                className="text-xs px-2 py-1 bg-slate-50 border border-slate-200 rounded-md font-medium text-slate-700"
              >
                <option value="">-- Chọn nhãn --</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <span className="text-[11px] text-slate-400 font-mono">Vector: 768D (text-embedding-004)</span>
        </div>
      </form>

      {/* AI Answer Section */}
      {searched && aiAnswer && (
        <div className="bg-white rounded-2xl border border-indigo-200/80 shadow-sm p-6 space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-xs">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Phản hồi từ Trợ lý AI</h3>
                <span className="text-[10px] text-slate-400 font-medium">
                  {usedGemini
                    ? 'Được sinh bởi Google Gemini 1.5 Flash theo Persona cài đặt'
                    : 'Tổng hợp từ ngữ cảnh ghi chú (Chưa cấu hình Gemini Token)'}
                </span>
              </div>
            </div>

            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                usedGemini
                  ? 'bg-purple-50 text-purple-700 border border-purple-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {usedGemini ? 'Gemini 1.5 Flash' : 'RAG Context Only'}
            </span>
          </div>

          <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap font-sans space-y-2 bg-indigo-50/20 p-4 rounded-xl border border-indigo-100/50">
            {aiAnswer}
          </div>
        </div>
      )}

      {/* Results List (RAG Chunks) */}
      <div className="space-y-3">
        {searched && (
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
              <FileText className="w-3.5 h-3.5 text-indigo-500" />
              <span>Ngữ cảnh ghi chú liên quan ({results.length})</span>
            </span>
          </div>
        )}

        {searched && results.length === 0 && !loading && (
          <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-400 text-xs">
            Không tìm thấy đoạn ghi chú nào phù hợp với câu hỏi trong phạm vi đã chọn.
          </div>
        )}

        {results.map((item, idx) => (
          <div
            key={item.id || idx}
            className="p-4 bg-white rounded-xl border border-slate-200/90 shadow-xs hover:border-indigo-300 transition space-y-2"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold font-mono">
                  {idx + 1}
                </span>
                <h4 className="text-sm font-bold text-slate-800">
                  {item.task_title || 'Ghi chú công việc'}
                </h4>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-[11px] font-mono px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded-full font-semibold">
                  Tương đồng: {(item.similarity_score * 100).toFixed(1)}%
                </span>
                <button
                  onClick={() => onOpenTask(item.task_id)}
                  className="flex items-center space-x-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  <span>Mở task</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-600 font-mono bg-slate-50 p-3 rounded-lg border border-slate-100 whitespace-pre-wrap leading-relaxed">
              {item.content_chunk}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
