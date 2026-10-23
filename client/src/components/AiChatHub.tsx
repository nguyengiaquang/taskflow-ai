import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  User as UserIcon,
  Filter,
  Sliders,
  ExternalLink,
  Copy,
  Check,
  RotateCcw,
  BookOpen,
  ChevronDown,
  ChevronUp,
  FileText,
  Layers,
  ArrowRight,
  ShieldCheck,
  Cpu,
} from 'lucide-react';
import { Group, Tag, User, ChatMessage, UserSettings } from '../types';
import { api } from '../services/api';

interface AiChatHubProps {
  groups: Group[];
  tags: Tag[];
  user?: User | null;
  onOpenTask: (taskId: number) => void;
  onOpenSettings?: () => void;
}

// Quick Prompt Suggestions
const QUICK_PROMPTS = [
  {
    icon: '📋',
    title: 'Tóm tắt công việc',
    prompt: 'Tóm tắt các công việc và nhiệm vụ tôi đang thực hiện trong Workspace.',
  },
  {
    icon: '⚡',
    title: 'Gợi ý phân rã WBS',
    prompt: 'Hãy gợi ý cách phân rã công việc logic và kế hoạch từng bước cho nhiệm vụ tiếp theo.',
  },
  {
    icon: '🎯',
    title: 'Ưu tiên công việc',
    prompt: 'Những công việc nào trong danh sách cần tôi ưu tiên hoàn thành trước và tại sao?',
  },
  {
    icon: '🔍',
    title: 'Tra cứu ghi chú',
    prompt: 'Trích xuất những điểm quan trọng và lưu ý kỹ thuật từ các ghi chú của tôi.',
  },
];

// Rich Markdown Formatter Component
const MarkdownContent: React.FC<{ content: string }> = ({ content }) => {
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedCodeIdx(idx);
    setTimeout(() => setCopiedCodeIdx(null), 2000);
  };

  // Helper format inline text (bold, inline code, links)
  const formatInlineText = (text: string) => {
    // Split by inline code `code`
    const codeParts = text.split(/(`[^`]+`)/g);

    return codeParts.map((part, pIdx) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={pIdx}
            className="px-1.5 py-0.5 mx-0.5 bg-slate-100 text-indigo-700 font-mono text-[11px] rounded border border-slate-200"
          >
            {part.slice(1, -1)}
          </code>
        );
      }

      // Format bold **text**
      const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
      return boldParts.map((bPart, bIdx) => {
        if (bPart.startsWith('**') && bPart.endsWith('**')) {
          return (
            <strong key={bIdx} className="font-bold text-slate-900">
              {bPart.slice(2, -2)}
            </strong>
          );
        }
        return bPart;
      });
    });
  };

  // Split content into blocks (paragraphs, code blocks, lists, headers, blockquotes)
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let codeLang = '';
  let codeBlockCounter = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Fenced Code Block start / end
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End of code block
        const codeText = codeBuffer.join('\n');
        const currentIdx = codeBlockCounter++;
        elements.push(
          <div key={`code-${currentIdx}`} className="my-3 rounded-xl overflow-hidden border border-slate-800 shadow-sm bg-slate-950">
            <div className="flex items-center justify-between px-3.5 py-1.5 bg-slate-900 border-b border-slate-800 text-[11px] font-mono text-slate-400">
              <span className="uppercase tracking-wider font-semibold">{codeLang || 'Code'}</span>
              <button
                type="button"
                onClick={() => copyToClipboard(codeText, currentIdx)}
                className="flex items-center space-x-1 text-slate-400 hover:text-white transition"
              >
                {copiedCodeIdx === currentIdx ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-medium">Đã sao chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Sao chép</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-3.5 text-xs text-slate-100 font-mono overflow-x-auto leading-relaxed">
              <code>{codeText}</code>
            </pre>
          </div>
        );
        codeBuffer = [];
        inCodeBlock = false;
        codeLang = '';
      } else {
        inCodeBlock = true;
        codeLang = line.trim().slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    // Headers
    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={i} className="text-sm font-bold text-slate-800 mt-3 mb-1">
          {formatInlineText(line.slice(4))}
        </h4>
      );
      continue;
    }
    if (line.startsWith('## ')) {
      elements.push(
        <h3 key={i} className="text-sm font-bold text-slate-900 mt-4 mb-1.5 pb-1 border-b border-slate-100">
          {formatInlineText(line.slice(3))}
        </h3>
      );
      continue;
    }
    if (line.startsWith('# ')) {
      elements.push(
        <h2 key={i} className="text-base font-extrabold text-slate-900 mt-4 mb-2 pb-1 border-b border-slate-200">
          {formatInlineText(line.slice(2))}
        </h2>
      );
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={i}
          className="my-2 pl-3.5 py-1.5 border-l-3 border-indigo-500 bg-indigo-50/40 rounded-r-lg text-xs text-slate-700 italic leading-relaxed"
        >
          {formatInlineText(line.slice(2))}
        </blockquote>
      );
      continue;
    }

    // Horizontal Rule
    if (line.trim() === '---' || line.trim() === '***') {
      elements.push(<hr key={i} className="my-3 border-slate-200" />);
      continue;
    }

    // Bullet points
    if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      elements.push(
        <div key={i} className="flex items-start space-x-2 my-1 text-xs text-slate-700 leading-relaxed pl-1">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
          <span className="flex-1">{formatInlineText(line.trim().slice(2))}</span>
        </div>
      );
      continue;
    }

    // Numbered list (e.g., "1. ")
    const numMatch = line.trim().match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      elements.push(
        <div key={i} className="flex items-start space-x-2 my-1 text-xs text-slate-700 leading-relaxed pl-1">
          <span className="font-semibold font-mono text-indigo-600 shrink-0 text-[11px] mt-0.5">
            {numMatch[1]}.
          </span>
          <span className="flex-1">{formatInlineText(numMatch[2])}</span>
        </div>
      );
      continue;
    }

    // Normal paragraph
    if (line.trim().length > 0) {
      elements.push(
        <p key={i} className="text-xs text-slate-700 leading-relaxed my-1.5">
          {formatInlineText(line)}
        </p>
      );
    }
  }

  return <div className="space-y-0.5">{elements}</div>;
};

export const AiChatHub: React.FC<AiChatHubProps> = ({
  groups,
  tags,
  user,
  onOpenTask,
  onOpenSettings,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    // Load from session or initial welcome
    return [
      {
        id: 'welcome',
        role: 'assistant',
        content: `Xin chào ${user?.name ? `**${user.name}**` : ''}! Tôi là Trợ lý AI của bạn trên **TaskFlow AI** 🚀.\n\nTôi có thể hỗ trợ bạn:\n- 🔍 **Truy vấn tri thức & ghi chú** qua động cơ RAG Vector 768D.\n- 📋 **Tổng hợp tiến độ & danh sách công việc** trong Workspace.\n- ⚡ **Gợi ý phân rã WBS**, lập kế hoạch và tối ưu thời gian làm việc.\n\nBạn có thể chọn một trong các gợi ý bên dưới hoặc nhập câu hỏi trực tiếp!`,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        usedGemini: true,
        model: 'TaskFlow AI Engine',
      },
    ];
  });

  const [input, setInput] = useState('');
  const [scope, setScope] = useState<'all' | 'group' | 'tag'>('all');
  const [selectedGroupId, setSelectedGroupId] = useState<number | undefined>();
  const [selectedTagId, setSelectedTagId] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);
  const [expandedSources, setExpandedSources] = useState<{ [msgId: string]: boolean }>({});
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Load User Settings to display AI Engine status
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const s = await api.getSettings();
        setUserSettings(s);
      } catch (e) {
        console.warn('Không thể đọc cài đặt người dùng:', e);
      }
    };
    fetchSettings();
  }, []);

  // Send Message
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    const userMsgId = `user-${Date.now()}`;
    const userMessage: ChatMessage = {
      id: userMsgId,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      // Prepare scope filter
      const scopeFilter: any = { scope };
      if (scope === 'group' && selectedGroupId) scopeFilter.group_id = selectedGroupId;
      if (scope === 'tag' && selectedTagId) scopeFilter.tag_id = selectedTagId;

      // Prepare conversation history (prior turns, exclude welcome and error messages)
      const history: Array<{ role: 'user' | 'assistant' | 'model'; content: string }> = messages
        .filter((m) => !m.id.startsWith('welcome') && !m.id.startsWith('error') && m.content)
        .slice(-8)
        .map((m) => ({
          role: m.role === 'user' ? ('user' as const) : ('model' as const),
          content: m.content,
        }));

      const res = await api.chatWithAi(text, scopeFilter, history);

      const aiMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        relevantChunks: res.relevant_chunks || [],
        usedGemini: res.used_gemini,
        model: res.model,
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err: any) {
      console.error('Lỗi hỏi đáp AI:', err);
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ Có lỗi xảy ra khi kết nối tới Trợ lý AI: ${
          err?.message || 'Vui lòng kiểm tra lại kết nối mạng hoặc cấu hình API trong Cài đặt.'
        }`,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        usedGemini: false,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  // Keyboard shortcut (Enter to send, Shift+Enter for newline)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Reset conversation
  const handleResetChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content: `Đã bắt đầu cuộc trò chuyện mới. Tôi sẵn sàng lắng nghe mọi câu hỏi về công việc và tài liệu của bạn!`,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        usedGemini: true,
      },
    ]);
    setExpandedSources({});
  };

  // Copy full message
  const handleCopyMessage = (msgId: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMsgId(msgId);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  // Toggle Sources
  const toggleSources = (msgId: string) => {
    setExpandedSources((prev) => ({
      ...prev,
      [msgId]: !prev[msgId],
    }));
  };

  const hasGeminiKey = Boolean(
    userSettings?.gemini_api_key && userSettings.gemini_api_key.trim().length > 15
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50 min-w-0 select-text">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER BAR                                                         */}
      {/* ========================================================================= */}
      <header className="px-6 py-3.5 bg-white border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-xs z-10">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-100">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="font-bold text-slate-800 text-sm md:text-base leading-tight">
                Trợ lý AI & Truy vấn Tri thức
              </h1>
              <span
                className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  hasGeminiKey
                    ? 'bg-purple-50 text-purple-700 border border-purple-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
                title={
                  hasGeminiKey
                    ? 'Đang kích hoạt mô hình Gemini Cloud'
                    : 'Đang chạy bộ vector ngữ nghĩa 768D cục bộ'
                }
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    hasGeminiKey ? 'bg-purple-500 animate-pulse' : 'bg-emerald-500'
                  }`}
                />
                <span>{hasGeminiKey ? 'Gemini AI Active' : 'Offline Vector 768D'}</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Hội thoại đa ngữ cảnh kết hợp cơ sở dữ liệu ghi chú RAG
            </p>
          </div>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center space-x-2">
          {/* Scope Filter */}
          <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as any)}
              className="bg-transparent text-xs font-semibold text-slate-700 py-1 px-1 focus:outline-none cursor-pointer"
            >
              <option value="all">Toàn bộ kho tri thức</option>
              <option value="group">Theo Nhóm</option>
              <option value="tag">Theo Nhãn (Tag)</option>
            </select>

            {scope === 'group' && (
              <select
                value={selectedGroupId ?? ''}
                onChange={(e) =>
                  setSelectedGroupId(e.target.value ? parseInt(e.target.value, 10) : undefined)
                }
                className="bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 py-0.5 px-2 focus:outline-none"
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
                className="bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 py-0.5 px-2 focus:outline-none"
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

          {/* New Chat Button */}
          <button
            type="button"
            onClick={handleResetChat}
            className="flex items-center space-x-1 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold shadow-2xs transition"
            title="Bắt đầu cuộc trò chuyện mới"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Làm mới</span>
          </button>

          {/* Settings Link */}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold transition"
              title="Cài đặt Token và Tính cách AI"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cài đặt AI</span>
            </button>
          )}
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. MAIN CHAT STREAM CONTAINER                                             */}
      {/* ========================================================================= */}
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isSourcesOpen = Boolean(expandedSources[msg.id]);
            const hasSources = msg.relevantChunks && msg.relevantChunks.length > 0;

            return (
              <div
                key={msg.id}
                className={`flex items-start space-x-3 animate-fadeIn ${
                  isUser ? 'flex-row-reverse space-x-reverse' : 'flex-row'
                }`}
              >
                {/* Avatar Icon */}
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs text-xs font-bold ${
                    isUser
                      ? 'bg-gradient-to-tr from-indigo-600 to-indigo-700 text-white'
                      : 'bg-gradient-to-tr from-indigo-500 via-purple-500 to-sky-400 text-white'
                  }`}
                >
                  {isUser ? (
                    user?.name ? (
                      user.name.charAt(0).toUpperCase()
                    ) : (
                      <UserIcon className="w-4 h-4" />
                    )
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>

                {/* Message Bubble Card */}
                <div className={`max-w-2xl md:max-w-3xl space-y-2 ${isUser ? 'items-end' : 'items-start'}`}>
                  {/* Sender Header */}
                  <div
                    className={`flex items-center space-x-2 text-[11px] text-slate-400 px-1 ${
                      isUser ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <span className="font-semibold text-slate-600">
                      {isUser ? user?.name || 'Bạn' : 'Trợ lý TaskFlow AI'}
                    </span>
                    <span>•</span>
                    <span>{msg.timestamp}</span>
                    {!isUser && msg.model && (
                      <span className="text-[10px] px-1.5 py-0.2 bg-slate-100 text-slate-500 rounded font-mono">
                        {msg.model}
                      </span>
                    )}
                  </div>

                  {/* Body Content */}
                  <div
                    className={`p-4 md:p-5 rounded-2xl shadow-xs transition-all ${
                      isUser
                        ? 'bg-indigo-600 text-white rounded-tr-xs shadow-indigo-100'
                        : 'bg-white border border-slate-200/90 text-slate-800 rounded-tl-xs'
                    }`}
                  >
                    {isUser ? (
                      <p className="text-xs md:text-sm whitespace-pre-wrap leading-relaxed">
                        {msg.content}
                      </p>
                    ) : (
                      <MarkdownContent content={msg.content} />
                    )}

                    {/* Sources Accordion (If chunks available) */}
                    {!isUser && hasSources && (
                      <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                        <button
                          type="button"
                          onClick={() => toggleSources(msg.id)}
                          className="flex items-center space-x-1.5 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>
                            {isSourcesOpen
                              ? `Thu gọn tài liệu (${msg.relevantChunks!.length} ghi chú tham khảo)`
                              : `Xem ${msg.relevantChunks!.length} ghi chú tham khảo liên quan`}
                          </span>
                          {isSourcesOpen ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>

                        {isSourcesOpen && (
                          <div className="space-y-2 pt-1 animate-fadeIn">
                            {msg.relevantChunks!.map((chunk, cIdx) => (
                              <div
                                key={chunk.id || cIdx}
                                className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5 hover:border-indigo-300 transition"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-2">
                                    <FileText className="w-3.5 h-3.5 text-indigo-500" />
                                    <span className="font-bold text-slate-800 text-xs">
                                      {chunk.task_title || 'Ghi chú công việc'}
                                    </span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <span className="text-[10px] font-mono px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded-full font-semibold">
                                      {(chunk.similarity_score * 100).toFixed(0)}% khớp
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onOpenTask(chunk.task_id)}
                                      className="flex items-center space-x-0.5 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition"
                                    >
                                      <span>Mở task</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                                <p className="text-[11px] text-slate-600 font-mono bg-white p-2.5 rounded-lg border border-slate-100 whitespace-pre-wrap leading-relaxed line-clamp-3">
                                  {chunk.content_chunk}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions under AI Bubble */}
                  {!isUser && (
                    <div className="flex items-center space-x-2 px-1">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.id, msg.content)}
                        className="flex items-center space-x-1 text-[11px] text-slate-400 hover:text-slate-600 transition"
                      >
                        {copiedMsgId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span className="text-emerald-500 font-medium">Đã sao chép</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Sao chép</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* AI Thinking Animation */}
          {loading && (
            <div className="flex items-start space-x-3 animate-fadeIn">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-sky-400 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Sparkles className="w-4 h-4 animate-spin text-white" />
              </div>
              <div className="bg-white border border-slate-200/90 rounded-2xl rounded-tl-xs p-4 shadow-xs flex items-center space-x-3">
                <div className="flex space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" />
                  <span
                    className="w-2 h-2 rounded-full bg-purple-500 animate-bounce"
                    style={{ animationDelay: '0.15s' }}
                  />
                  <span
                    className="w-2 h-2 rounded-full bg-sky-400 animate-bounce"
                    style={{ animationDelay: '0.3s' }}
                  />
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  AI đang trích xuất ngữ cảnh RAG và suy luận câu trả lời...
                </span>
              </div>
            </div>
          )}

          {/* Quick Prompts Suggestions (Khi mới bắt đầu) */}
          {messages.length <= 1 && !loading && (
            <div className="pt-4 space-y-3 animate-fadeIn">
              <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>Gợi ý câu hỏi bắt đầu nhanh</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {QUICK_PROMPTS.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(item.prompt)}
                    className="p-3 bg-white hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-300 rounded-xl text-left transition flex items-start space-x-3 shadow-2xs group"
                  >
                    <span className="text-xl shrink-0 group-hover:scale-110 transition">
                      {item.icon}
                    </span>
                    <div className="space-y-0.5">
                      <h4 className="font-bold text-slate-800 text-xs group-hover:text-indigo-600 transition">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        {item.prompt}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. BOTTOM CHAT INPUT BAR                                                  */}
      {/* ========================================================================= */}
      <footer className="p-4 md:p-6 bg-white border-t border-slate-200/90 shrink-0">
        <div className="max-w-4xl mx-auto space-y-2">
          <div className="relative bg-slate-50 border border-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 rounded-2xl shadow-xs transition p-2 flex items-end space-x-2">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Nhập câu hỏi hoặc yêu cầu cho AI (ví dụ: 'Cách giải quyết task này?', 'Tóm tắt các ghi chú tuần qua')..."
              className="w-full text-xs md:text-sm bg-transparent border-0 focus:outline-none p-2 resize-none max-h-32 text-slate-800 placeholder-slate-400 leading-relaxed"
              style={{ minHeight: '38px' }}
            />

            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={loading || !input.trim()}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl shadow-xs transition shrink-0"
              title="Gửi câu hỏi (Enter)"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
            <span>
              💡 Mẹo: Nhấn <kbd className="px-1 py-0.5 bg-slate-100 rounded border border-slate-200 font-mono text-[10px]">Enter</kbd> để gửi, <kbd className="px-1 py-0.5 bg-slate-100 rounded border border-slate-200 font-mono text-[10px]">Shift + Enter</kbd> để xuống dòng
            </span>
            <span>TaskFlow AI RAG Engine</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
