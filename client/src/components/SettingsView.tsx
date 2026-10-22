import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Key,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  FolderPlus,
  Tag as TagIcon,
  Edit2,
  Trash2,
  Plus,
  RotateCcw,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Layers,
  Bot,
  Palette,
  Cpu,
  ChevronRight,
  Info,
  X,
  Loader2,
} from 'lucide-react';
import { Group, Tag, UserSettings, AiPersona } from '../types';
import { api } from '../services/api';

interface SettingsViewProps {
  groups: Group[];
  serverOnline: boolean;
  onRefreshData: () => Promise<void>;
}

const PRESET_PERSONAS: AiPersona[] = [
  {
    id: 'pm',
    name: 'Cố vấn Kế hoạch & Dự án',
    icon: '👔',
    badge: 'Chuyên nghiệp & Logic',
    description:
      'Tập trung phân rã công việc WBS, cấu trúc tuần tự, ước lượng thời gian và cảnh báo rủi ro tiến độ.',
    instructionTemplate:
      'Bạn là một Chuyên gia Cố vấn Quản lý Dự án & Kỹ sư Cấp cao. Hãy hỗ trợ người dùng phân rã công việc logic theo mô hình WBS, tư vấn các bước thực hiện tuần tự, cảnh báo các rủi ro kỹ thuật hoặc thời gian, và đề xuất các mốc kiểm tra (milestones) rõ ràng. Luôn duy trì phong cách làm việc chuyên nghiệp, logic, dẫn chứng cụ thể từ ghi chú công việc.',
  },
  {
    id: 'encourager',
    name: 'Trợ lý Khích lệ & Đồng hành',
    icon: '🌟',
    badge: 'Thân thiện & Tích cực',
    description:
      'Giao tiếp gần gũi, ấm áp, truyền cảm hứng hành động và giúp bạn duy trì kỷ luật tích cực mỗi ngày.',
    instructionTemplate:
      'Bạn là người bạn đồng hành tích cực và tận tâm trong công việc của tôi. Khi phản hồi, hãy dùng giọng điệu thân thiện, ấm áp và khích lệ. Hãy giúp tôi giữ vững tinh thần, gợi ý từng bước nhỏ dễ làm để vượt qua sự trì hoãn, và luôn chúc mừng khi tôi hoàn thành các nhiệm vụ.',
  },
  {
    id: 'minimalist',
    name: 'Chuyên gia Tối giản & Năng suất',
    icon: '⚡',
    badge: 'Ngắn gọn & Trực diện',
    description:
      'Chỉ trả lời hành động cốt lõi (Action Items), gạch đầu dòng súc tích, loại bỏ hoàn toàn rườm rà.',
    instructionTemplate:
      'Bạn là chuyên gia tối giản hóa và tăng năng suất cá nhân (GTD). Nguyên tắc phản hồi: CỰC KỲ NGẮN GỌN, đi thẳng vào trọng tâm, không giải thích dài dòng hay chào hỏi rườm rà. Định dạng đầu ra dưới dạng danh sách gạch đầu dòng các việc cần làm ngay (Action Items).',
  },
  {
    id: 'engineer',
    name: 'Kiến trúc sư Phần mềm & Clean Code',
    icon: '💻',
    badge: 'Kỹ thuật & Kiến trúc',
    description:
      'Tư vấn giải pháp kỹ thuật theo Clean Architecture, SOLID, gợi ý mã nguồn chuẩn và chú ý bảo mật.',
    instructionTemplate:
      'Bạn là một Kiến trúc sư Hệ thống và Lập trình viên Fullstack dày dặn kinh nghiệm. Hãy tư vấn giải pháp kỹ thuật theo chuẩn Clean Architecture, SOLID và Design Patterns. Khi đưa ra giải pháp, hãy phân tích trade-off, cấu trúc code mẫu chuẩn TypeScript/NodeJS/React, và lưu ý về bảo mật & hiệu năng.',
  },
  {
    id: 'custom',
    name: 'Tùy chỉnh cá nhân hóa',
    icon: '🎯',
    badge: 'Linh hoạt',
    description: 'Tự do sáng tạo và thiết lập hướng dẫn chi tiết theo đặc thù công việc riêng của bạn.',
    instructionTemplate:
      'Bạn là trợ lý AI thông minh quản lý công việc và dự án TaskFlow AI. Hãy hỗ trợ tôi đạt hiệu quả công việc cao nhất.',
  },
];

const PRESET_COLORS = [
  '#4F46E5', // Indigo
  '#0EA5E9', // Sky
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#F43F5E', // Rose
  '#8B5CF6', // Purple
  '#06B6D4', // Cyan
  '#F97316', // Orange
  '#64748B', // Slate
  '#EC4899', // Pink
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  groups,
  serverOnline,
  onRefreshData,
}) => {
  const [activeTab, setActiveTab] = useState<'ai' | 'groups_tags' | 'system'>('ai');

  // AI & Token State
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [systemInstruction, setSystemInstruction] = useState('');
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>('pm');
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [testResult, setTestResult] = useState<{
    valid: boolean;
    message: string;
    sample?: string;
  } | null>(null);

  // Group Management State
  const [isAddingGroup, setIsAddingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupColor, setNewGroupColor] = useState('#4F46E5');
  const [editingGroupId, setEditingGroupId] = useState<number | null>(null);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupColor, setEditGroupColor] = useState('#4F46E5');
  const [groupActionLoading, setGroupActionLoading] = useState(false);

  // Tag Management State
  const [addingTagGroupId, setAddingTagGroupId] = useState<number | null>(null);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#10B981');
  const [editingTagId, setEditingTagId] = useState<number | null>(null);
  const [editTagName, setEditTagName] = useState('');
  const [editTagColor, setEditTagColor] = useState('#10B981');
  const [editTagGroupId, setEditTagGroupId] = useState<number>(0);
  const [tagActionLoading, setTagActionLoading] = useState(false);

  // Delete Modals
  const [deletingGroup, setDeletingGroup] = useState<Group | null>(null);
  const [deletingTag, setDeletingTag] = useState<Tag | null>(null);

  // Load User Settings
  useEffect(() => {
    const loadSettings = async () => {
      setLoadingSettings(true);
      try {
        const settings = await api.getSettings();
        if (settings) {
          setApiKey(settings.gemini_api_key || '');
          setSystemInstruction(
            settings.system_instruction || PRESET_PERSONAS[0].instructionTemplate
          );

          // Detect matching persona
          const matched = PRESET_PERSONAS.find(
            (p) => p.instructionTemplate.trim() === (settings.system_instruction || '').trim()
          );
          if (matched) {
            setSelectedPersonaId(matched.id);
          } else {
            setSelectedPersonaId('custom');
          }
        }
      } catch (err) {
        console.error('Lỗi khi tải cấu hình:', err);
      } finally {
        setLoadingSettings(false);
      }
    };

    loadSettings();
  }, []);

  // Handle Save Settings
  const handleSaveSettings = async () => {
    setSavingSettings(true);
    setSaveSuccessMsg('');
    setTestResult(null);
    try {
      await api.updateSettings({
        gemini_api_key: apiKey.trim(),
        system_instruction: systemInstruction.trim(),
      });
      setSaveSuccessMsg('Đã lưu cấu hình AI thành công!');
      setTimeout(() => setSaveSuccessMsg(''), 4000);
    } catch (err: any) {
      alert(`Lỗi khi lưu cấu hình: ${err?.message || 'Có lỗi xảy ra'}`);
    } finally {
      setSavingSettings(false);
    }
  };

  // Handle Test Gemini Key
  const handleTestKey = async () => {
    if (!apiKey.trim()) {
      alert('Vui lòng nhập Gemini API Key trước khi kiểm tra!');
      return;
    }

    if (apiKey.trim().startsWith('AIzaSyDemo') || apiKey.trim().length < 30) {
      setTestResult({
        valid: false,
        message:
          'Khóa API này là khóa mẫu demo. Vui lòng truy cập https://aistudio.google.com/app/apikey để tạo và dán khóa API thật (bắt đầu bằng AIzaSy... và dài khoảng 39 ký tự).',
      });
      return;
    }

    setTestingKey(true);
    setTestResult(null);
    try {
      const res = await api.testGeminiKey(apiKey.trim());
      setTestResult(res);
    } catch (err: any) {
      setTestResult({
        valid: false,
        message: err?.message || 'Kiểm tra thất bại. Vui lòng kiểm tra lại API Key.',
      });
    } finally {
      setTestingKey(false);
    }
  };

  // Select Persona Preset
  const handleSelectPersona = (persona: AiPersona) => {
    setSelectedPersonaId(persona.id);
    if (persona.id !== 'custom') {
      setSystemInstruction(persona.instructionTemplate);
    }
  };

  // Reset System Instruction
  const handleResetInstruction = () => {
    const persona = PRESET_PERSONAS.find((p) => p.id === selectedPersonaId) || PRESET_PERSONAS[0];
    setSystemInstruction(persona.instructionTemplate);
  };

  // ================= GROUP ACTIONS =================
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    setGroupActionLoading(true);
    try {
      await api.createGroup(newGroupName.trim(), newGroupColor);
      setNewGroupName('');
      setIsAddingGroup(false);
      await onRefreshData();
    } catch (err: any) {
      alert(`Lỗi tạo nhóm: ${err?.message || 'Không thể tạo nhóm'}`);
    } finally {
      setGroupActionLoading(false);
    }
  };

  const handleStartEditGroup = (group: Group) => {
    setEditingGroupId(group.id);
    setEditGroupName(group.name);
    setEditGroupColor(group.color);
  };

  const handleUpdateGroup = async (id: number) => {
    if (!editGroupName.trim()) return;

    setGroupActionLoading(true);
    try {
      await api.updateGroup(id, {
        name: editGroupName.trim(),
        color: editGroupColor,
      });
      setEditingGroupId(null);
      await onRefreshData();
    } catch (err: any) {
      alert(`Lỗi cập nhật nhóm: ${err?.message || 'Không thể cập nhật'}`);
    } finally {
      setGroupActionLoading(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!deletingGroup) return;

    setGroupActionLoading(true);
    try {
      await api.deleteGroup(deletingGroup.id);
      setDeletingGroup(null);
      await onRefreshData();
    } catch (err: any) {
      alert(`Lỗi xóa nhóm: ${err?.message || 'Không thể xóa nhóm'}`);
    } finally {
      setGroupActionLoading(false);
    }
  };

  // ================= TAG ACTIONS =================
  const handleCreateTag = async (groupId: number, e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;

    setTagActionLoading(true);
    try {
      await api.createTag(newTagName.trim(), newTagColor, groupId);
      setNewTagName('');
      setAddingTagGroupId(null);
      await onRefreshData();
    } catch (err: any) {
      alert(`Lỗi tạo nhãn: ${err?.message || 'Không thể tạo nhãn'}`);
    } finally {
      setTagActionLoading(false);
    }
  };

  const handleStartEditTag = (tag: Tag) => {
    setEditingTagId(tag.id);
    setEditTagName(tag.name);
    setEditTagColor(tag.color);
    setEditTagGroupId(tag.group_id);
  };

  const handleUpdateTag = async (id: number) => {
    if (!editTagName.trim()) return;

    setTagActionLoading(true);
    try {
      await api.updateTag(id, {
        name: editTagName.trim(),
        color: editTagColor,
        group_id: editTagGroupId,
      });
      setEditingTagId(null);
      await onRefreshData();
    } catch (err: any) {
      alert(`Lỗi cập nhật nhãn: ${err?.message || 'Không thể cập nhật'}`);
    } finally {
      setTagActionLoading(false);
    }
  };

  const handleDeleteTag = async () => {
    if (!deletingTag) return;

    setTagActionLoading(true);
    try {
      await api.deleteTag(deletingTag.id);
      setDeletingTag(null);
      await onRefreshData();
    } catch (err: any) {
      alert(`Lỗi xóa nhãn: ${err?.message || 'Không thể xóa nhãn'}`);
    } finally {
      setTagActionLoading(false);
    }
  };

  // Flat tags count
  const totalTagsCount = groups.reduce((acc, g) => acc + (g.tags?.length || 0), 0);

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 min-h-0">
      <div className="max-w-5xl mx-auto p-6 md:p-8 space-y-8">
        {/* Header Settings */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold mb-2">
              <Cpu className="w-3.5 h-3.5 text-indigo-600" />
              <span>Trung tâm Điều khiển & Cấu hình</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Cài đặt Hệ thống</h1>
            <p className="text-sm text-slate-500 mt-1">
              Quản lý Gemini AI API Token, thiết lập tính cách trợ lý, và quản lý các Nhóm & Nhãn công việc.
            </p>
          </div>

          {/* Quick tab switcher */}
          <div className="flex items-center p-1 bg-slate-200/70 rounded-xl self-start shrink-0">
            <button
              onClick={() => setActiveTab('ai')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'ai'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span>Trợ lý AI & Gemini</span>
            </button>
            <button
              onClick={() => setActiveTab('groups_tags')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'groups_tags'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-4 h-4 text-indigo-600" />
              <span>Nhóm & Nhãn ({groups.length}/{totalTagsCount})</span>
            </button>
            <button
              onClick={() => setActiveTab('system')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'system'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Info className="w-4 h-4 text-slate-500" />
              <span>Hệ thống</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: CẤU HÌNH AI & GEMINI TOKEN                                         */}
        {/* ========================================================================= */}
        {activeTab === 'ai' && (
          <div className="space-y-6 animate-fadeIn">
            {/* CARD 1: GEMINI API TOKEN */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-100">
                    <Key className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">
                      Google Gemini API Token
                    </h2>
                    <p className="text-xs text-slate-500">
                      Sử dụng cho mô hình nhúng <code className="text-indigo-600 font-mono">text-embedding-004</code> và mô hình ngôn ngữ <code className="text-purple-600 font-mono">gemini-2.0-flash / 2.5-flash</code>.
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-1.5">
                  <span
                    className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                      apiKey && apiKey.length > 10
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        apiKey && apiKey.length > 10 ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    <span>{apiKey && apiKey.length > 10 ? 'Đã có Token' : 'Chưa nhập Token'}</span>
                  </span>
                </div>
              </div>

              {/* Input Token Box */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Gemini API Key (Google AI Studio)
                </label>
                <div className="flex items-center space-x-2">
                  <div className="relative flex-1">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={apiKey}
                      onChange={(e) => {
                        setApiKey(e.target.value);
                        setTestResult(null);
                      }}
                      placeholder="AIzaSy..."
                      className="w-full text-sm font-mono px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition pr-10 text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                      title={showApiKey ? 'Ẩn token' : 'Hiện token'}
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Nút Test Key */}
                  <button
                    type="button"
                    onClick={handleTestKey}
                    disabled={testingKey || !apiKey.trim()}
                    className="flex items-center space-x-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition disabled:opacity-50 shrink-0 border border-slate-200"
                  >
                    {testingKey ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                        <span>Đang thử nghiệm...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4 text-indigo-600" />
                        <span>Kiểm tra kết nối</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Kết quả Test Key */}
                {testResult && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-start space-x-2.5 transition animate-fadeIn ${
                      testResult.valid
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {testResult.valid ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold">{testResult.message}</p>
                      {testResult.sample && (
                        <p className="mt-1 text-[11px] opacity-80 font-mono">
                          Phản hồi từ Gemini: "{testResult.sample}"
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Hướng dẫn lấy key */}
              <div className="bg-gradient-to-r from-indigo-50/70 via-purple-50/70 to-sky-50/70 p-4 rounded-xl border border-indigo-100/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <span className="font-bold text-indigo-900">Chưa có Gemini API Token?</span>
                  <p className="text-slate-600">
                    Google cung cấp gói miễn phí với hàng triệu ký tự mỗi tháng. Đăng ký trong vòng 30 giây không cần thẻ tín dụng.
                  </p>
                </div>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition shrink-0"
                >
                  <span>Lấy API Key tại AI Studio</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* CARD 2: CÀI ĐẶT TÍNH CÁCH AI (PERSONA) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-white shadow-md shadow-rose-100">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-800">
                    Phong cách & Tính cách Trợ lý AI (Persona)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Chọn phong cách phù hợp nhất với cách bạn tư duy và tổ chức công việc.
                  </p>
                </div>
              </div>

              {/* Lưới các Presets */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                {PRESET_PERSONAS.map((persona) => {
                  const isSelected = selectedPersonaId === persona.id;
                  return (
                    <div
                      key={persona.id}
                      onClick={() => handleSelectPersona(persona)}
                      className={`cursor-pointer p-4 rounded-xl border transition-all relative flex flex-col justify-between ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-500/20 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <span className="text-2xl">{persona.icon}</span>
                          <div>
                            <h3 className="font-bold text-slate-800 text-sm leading-snug">
                              {persona.name}
                            </h3>
                            <span className="inline-block text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md font-semibold mt-0.5">
                              {persona.badge}
                            </span>
                          </div>
                        </div>

                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 leading-relaxed mt-1">
                        {persona.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CARD 3: HƯỚNG DẪN HỆ THỐNG CHO AI (SYSTEM INSTRUCTION) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-sky-100">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">
                      Hướng dẫn Hệ thống (System Instruction / Prompt)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Chỉ dẫn cụ thể cho AI về cách phản hồi, xưng hô, định dạng và các nguyên tắc làm việc.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleResetInstruction}
                  className="flex items-center space-x-1.5 text-xs text-slate-500 hover:text-indigo-600 transition font-medium px-2.5 py-1.5 rounded-lg hover:bg-slate-100"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục mẫu</span>
                </button>
              </div>

              <div className="space-y-2">
                <textarea
                  rows={5}
                  value={systemInstruction}
                  onChange={(e) => {
                    setSystemInstruction(e.target.value);
                    setSelectedPersonaId('custom');
                  }}
                  placeholder="Ví dụ: Bạn là trợ lý quản lý công việc TaskFlow AI. Hãy trả lời bằng tiếng Việt lịch sự, dùng bullet points rõ ràng..."
                  className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 leading-relaxed text-slate-800"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    💡 Mẹo: Nhắc nhở AI tập trung vào các ghi chú được lưu trong TaskFlow để tăng tính chính xác.
                  </span>
                  <span>{systemInstruction.length} ký tự</span>
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  {saveSuccessMsg && (
                    <span className="inline-flex items-center space-x-1.5 text-xs text-emerald-600 font-semibold animate-fadeIn">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span>{saveSuccessMsg}</span>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={savingSettings}
                  className="flex items-center space-x-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-100 transition disabled:opacity-50"
                >
                  {savingSettings ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[2.5]" />
                      <span>Lưu Cấu hình AI</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: QUẢN LÝ NHÓM & NHÃN CÔNG VIỆC                                      */}
        {/* ========================================================================= */}
        {activeTab === 'groups_tags' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Top Bar Quản lý nhóm */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-800">
                  Danh sách Nhóm & Nhãn công việc
                </h2>
                <p className="text-xs text-slate-500">
                  Tổ chức dự án theo các Nhóm lớn và phân loại chi tiết bằng các Nhãn (Tag).
                </p>
              </div>

              {!isAddingGroup && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingGroup(true);
                    setNewGroupName('');
                    setNewGroupColor('#4F46E5');
                  }}
                  className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm Nhóm mới</span>
                </button>
              )}
            </div>

            {/* FORM THÊM NHÓM MỚI (INLINE) */}
            {isAddingGroup && (
              <form
                onSubmit={handleCreateGroup}
                className="bg-white p-5 rounded-2xl border-2 border-indigo-500/40 shadow-sm space-y-4 animate-fadeIn"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center space-x-2">
                    <FolderPlus className="w-4 h-4 text-indigo-600" />
                    <span>Tạo Nhóm công việc mới</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsAddingGroup(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tên nhóm công việc *
                    </label>
                    <input
                      type="text"
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      placeholder="Ví dụ: Dự án Tốt Nghiệp, Khách Hàng, Cá Nhân..."
                      className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Màu sắc đại diện
                    </label>
                    <div className="flex items-center space-x-2">
                      <div className="flex items-center space-x-1.5">
                        {PRESET_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setNewGroupColor(c)}
                            className={`w-6 h-6 rounded-full border-2 transition ${
                              newGroupColor === c
                                ? 'border-indigo-600 scale-110 shadow-sm'
                                : 'border-transparent hover:scale-105'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      <input
                        type="color"
                        value={newGroupColor}
                        onChange={(e) => setNewGroupColor(e.target.value)}
                        className="w-7 h-7 rounded border border-slate-200 cursor-pointer ml-1"
                        title="Tùy chọn mã màu bất kỳ"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsAddingGroup(false)}
                    className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={groupActionLoading || !newGroupName.trim()}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition disabled:opacity-50"
                  >
                    {groupActionLoading ? 'Đang tạo...' : 'Tạo nhóm'}
                  </button>
                </div>
              </form>
            )}

            {/* DANH SÁCH NHÓM & TAGS */}
            <div className="space-y-4">
              {groups.length === 0 && (
                <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
                  Chưa có nhóm công việc nào. Hãy bấm "Thêm Nhóm mới" để bắt đầu!
                </div>
              )}

              {groups.map((group) => {
                const isEditingGroup = editingGroupId === group.id;
                const isAddingTag = addingTagGroupId === group.id;

                return (
                  <div
                    key={group.id}
                    className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden"
                  >
                    {/* Header Group */}
                    <div className="p-4 bg-slate-50/60 border-b border-slate-100 flex items-center justify-between">
                      {isEditingGroup ? (
                        <div className="flex-1 flex items-center space-x-3 mr-4">
                          <input
                            type="text"
                            value={editGroupName}
                            onChange={(e) => setEditGroupName(e.target.value)}
                            className="text-xs font-bold px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 flex-1 max-w-xs"
                            autoFocus
                          />
                          <div className="flex items-center space-x-1">
                            {PRESET_COLORS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setEditGroupColor(c)}
                                className={`w-5 h-5 rounded-full border ${
                                  editGroupColor === c ? 'border-slate-800 scale-110' : 'border-transparent'
                                }`}
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleUpdateGroup(group.id)}
                            className="px-3 py-1 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
                          >
                            Lưu
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingGroupId(null)}
                            className="px-2.5 py-1 text-slate-500 text-xs hover:bg-slate-200 rounded-lg"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full shadow-xs shrink-0"
                            style={{ backgroundColor: group.color }}
                          />
                          <h3 className="font-bold text-slate-800 text-sm">{group.name}</h3>
                          <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                            {group.tags?.length || 0} nhãn
                          </span>
                        </div>
                      )}

                      {!isEditingGroup && (
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => {
                              setAddingTagGroupId(group.id);
                              setNewTagName('');
                              setNewTagColor(group.color);
                            }}
                            className="flex items-center space-x-1 px-2.5 py-1 text-xs text-indigo-600 hover:bg-indigo-50 rounded-lg font-medium transition"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Thêm nhãn</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEditGroup(group)}
                            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                            title="Sửa tên hoặc màu nhóm"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingGroup(group)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Xóa nhóm"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Form thêm Tag con inline */}
                    {isAddingTag && (
                      <form
                        onSubmit={(e) => handleCreateTag(group.id, e)}
                        className="p-3 bg-indigo-50/50 border-b border-indigo-100 flex items-center space-x-2 animate-fadeIn"
                      >
                        <TagIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0 ml-1" />
                        <input
                          type="text"
                          value={newTagName}
                          onChange={(e) => setNewTagName(e.target.value)}
                          placeholder="Tên nhãn mới (ví dụ: Frontend, Nghiên cứu, Gấp)..."
                          className="text-xs px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 flex-1"
                          autoFocus
                        />
                        <div className="flex items-center space-x-1 shrink-0">
                          {PRESET_COLORS.slice(0, 5).map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setNewTagColor(c)}
                              className={`w-4 h-4 rounded-full border ${
                                newTagColor === c ? 'border-slate-800 scale-110' : 'border-transparent'
                              }`}
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                        <button
                          type="submit"
                          disabled={tagActionLoading || !newTagName.trim()}
                          className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition disabled:opacity-50"
                        >
                          Tạo nhãn
                        </button>
                        <button
                          type="button"
                          onClick={() => setAddingTagGroupId(null)}
                          className="p-1.5 text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </form>
                    )}

                    {/* Danh sách Tags con */}
                    <div className="p-4">
                      {(!group.tags || group.tags.length === 0) ? (
                        <p className="text-xs text-slate-400 italic">
                          Chưa có nhãn (tag) nào trong nhóm này. Bấm "Thêm nhãn" để tạo mới.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {group.tags.map((tag) => {
                            const isEditingTag = editingTagId === tag.id;

                            if (isEditingTag) {
                              return (
                                <div
                                  key={tag.id}
                                  className="flex items-center space-x-2 p-2 bg-slate-50 border border-indigo-300 rounded-xl animate-fadeIn"
                                >
                                  <input
                                    type="text"
                                    value={editTagName}
                                    onChange={(e) => setEditTagName(e.target.value)}
                                    className="text-xs px-2 py-1 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 w-32"
                                    autoFocus
                                  />
                                  <div className="flex items-center space-x-1">
                                    {PRESET_COLORS.slice(0, 5).map((c) => (
                                      <button
                                        key={c}
                                        type="button"
                                        onClick={() => setEditTagColor(c)}
                                        className={`w-3.5 h-3.5 rounded-full border ${
                                          editTagColor === c ? 'border-slate-800 scale-110' : 'border-transparent'
                                        }`}
                                        style={{ backgroundColor: c }}
                                      />
                                    ))}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateTag(tag.id)}
                                    className="px-2 py-1 bg-indigo-600 text-white text-[11px] font-semibold rounded-md"
                                  >
                                    Lưu
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingTagId(null)}
                                    className="text-slate-400 hover:text-slate-600 text-xs px-1"
                                  >
                                    ✕
                                  </button>
                                </div>
                              );
                            }

                            return (
                              <div
                                key={tag.id}
                                className="group flex items-center space-x-2 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-xl transition text-xs"
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: tag.color }}
                                />
                                <span className="font-semibold text-slate-700">{tag.name}</span>
                                <span className="text-[10px] text-slate-400 bg-white px-1.5 py-0.5 rounded-full border border-slate-100">
                                  {tag._count?.tasks || 0} task
                                </span>

                                <div className="opacity-0 group-hover:opacity-100 flex items-center space-x-1 pl-1 transition">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditTag(tag)}
                                    className="text-slate-400 hover:text-slate-600"
                                    title="Sửa nhãn"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingTag(tag)}
                                    className="text-slate-400 hover:text-rose-600"
                                    title="Xóa nhãn"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: THÔNG TIN HỆ THỐNG & VECTOR STORE                                  */}
        {/* ========================================================================= */}
        {activeTab === 'system' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-6 animate-fadeIn">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-slate-700 to-slate-900 flex items-center justify-center text-white shadow-md">
                <Info className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-800">
                  Thông tin Trạng thái Hệ thống
                </h2>
                <p className="text-xs text-slate-500">
                  Tổng quan về cơ sở dữ liệu PostgreSQL, Vector Store và kết nối Backend API.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Backend API Server
                </span>
                <div className="flex items-center space-x-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      serverOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                    }`}
                  />
                  <span className="font-bold text-slate-800 text-sm">
                    {serverOnline ? 'Đang hoạt động (Online)' : 'Mất kết nối (Offline)'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-mono">http://localhost:5000/api</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Cơ sở dữ liệu
                </span>
                <p className="font-bold text-slate-800 text-sm">PostgreSQL + Prisma</p>
                <p className="text-[11px] text-slate-500 font-mono">Database: tttn_task_db</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Mô hình Nhúng Vector (RAG)
                </span>
                <p className="font-bold text-slate-800 text-sm">Google text-embedding-004</p>
                <p className="text-[11px] text-slate-500 font-mono">Vector Dimension: 768D</p>
              </div>
            </div>

            <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 text-xs text-slate-600 leading-relaxed">
              <p className="font-semibold text-indigo-900 mb-1">
                🔒 Chính sách Cô lập Dữ liệu Người dùng (User Isolation)
              </p>
              Mỗi tài khoản người dùng được cô lập hoàn toàn: Các nhóm công việc, nhãn, thẻ công việc, ghi chú, nhật ký thời gian và các vector RAG đều chỉ hiển thị cho chủ sở hữu tài khoản.
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL XÁC NHẬN XÓA NHÓM                                                   */}
      {/* ========================================================================= */}
      {deletingGroup && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-slate-200 animate-fadeIn">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>

            <div>
              <h3 className="font-bold text-slate-800 text-base">Xóa Nhóm công việc?</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Bạn có chắc chắn muốn xóa nhóm <strong className="text-slate-800">"{deletingGroup.name}"</strong>? Toàn bộ các nhãn thuộc nhóm này sẽ bị xóa theo.
              </p>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingGroup(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleDeleteGroup}
                disabled={groupActionLoading}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {groupActionLoading ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL XÁC NHẬN XÓA NHÃN (TAG)                                             */}
      {/* ========================================================================= */}
      {deletingTag && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-slate-200 animate-fadeIn">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>

            <div>
              <h3 className="font-bold text-slate-800 text-base">Xóa Nhãn (Tag)?</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Bạn có chắc chắn muốn xóa nhãn <strong className="text-slate-800">"{deletingTag.name}"</strong>?
              </p>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingTag(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleDeleteTag}
                disabled={tagActionLoading}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {tagActionLoading ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
