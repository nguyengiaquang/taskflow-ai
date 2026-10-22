import React, { useState, useEffect } from 'react';
import {
  X,
  Clock,
  Play,
  Pause,
  Sparkles,
  CheckCircle2,
  Trash2,
  FileText,
  AlertCircle,
  RefreshCw,
  History,
  Maximize2,
  Minimize2,
  Calendar,
  Tag as TagIcon,
} from 'lucide-react';
import { Task, Tag, Group, TaskStatus, ActiveTimerData, Note, TimeLog } from '../types';
import { api } from '../services/api';
import { BlockEditor } from './editor/BlockEditor';

interface TaskDrawerProps {
  taskId: number | null;
  onClose: () => void;
  tags: Tag[];
  groups: Group[];
  activeTimer: ActiveTimerData | null;
  elapsedSeconds: number;
  onStartTimer: (taskId: number) => Promise<void>;
  onStopTimer: (taskId: number) => Promise<void>;
  onTaskUpdated: () => void;
  onTaskDeleted: (taskId: number) => void;
  onRequestDelete?: (task: Task) => void;
}

export const TaskDrawer: React.FC<TaskDrawerProps> = ({
  taskId,
  onClose,
  tags,
  groups,
  activeTimer,
  elapsedSeconds,
  onStartTimer,
  onStopTimer,
  onTaskUpdated,
  onTaskDeleted,
  onRequestDelete,
}) => {
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(false);

  // UX State: Phóng to toàn màn hình & Chuyển Tab
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'notes' | 'overview'>('notes');

  // State chỉnh sửa Task
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [tagId, setTagId] = useState<number | null>(null);

  // State Ghi chú (Notes)
  const [note, setNote] = useState<Note | null>(null);
  const [contentText, setContentText] = useState('');
  const [indexingRag, setIndexingRag] = useState(false);
  const [noteMessage, setNoteMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // State lịch sử TimeLogs
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);

  // Load chi tiết Task & Note & TimeLogs khi taskId thay đổi
  useEffect(() => {
    if (!taskId) {
      setTask(null);
      setNote(null);
      setTimeLogs([]);
      return;
    }

    const loadData = async () => {
      setLoading(true);
      setNoteMessage(null);
      try {
        const [taskData, noteData, logsData] = await Promise.all([
          api.getTaskById(taskId),
          api.getTaskNote(taskId).catch(() => null),
          api.getTimeLogs(taskId).catch(() => []),
        ]);

        setTask(taskData);
        setTitle(taskData.title);
        setStatus(taskData.status);
        setTagId(taskData.tag_id ?? null);

        setNote(noteData);
        setContentText(noteData?.content_text || '');
        setTimeLogs(logsData);
      } catch (err: any) {
        console.error('Lỗi khi tải chi tiết task:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [taskId]);

  const isTimerRunning = Boolean(taskId && activeTimer?.task_id === taskId);

  // Tự động làm mới dữ liệu task và lịch sử time logs khi timer của task dừng hoặc chuyển trạng thái
  useEffect(() => {
    if (!isTimerRunning && taskId) {
      api.getTaskById(taskId).then(setTask).catch(() => {});
      api.getTimeLogs(taskId).then(setTimeLogs).catch(() => {});
    }
  }, [isTimerRunning, taskId]);

  const handleStartTimerClick = async () => {
    if (!task) return;
    await onStartTimer(task.id);
    onTaskUpdated();
    try {
      const updated = await api.getTaskById(task.id);
      setTask(updated);
      setStatus(updated.status);
      const logs = await api.getTimeLogs(task.id).catch(() => []);
      setTimeLogs(logs);
    } catch {}
  };

  const handleStopTimerClick = async () => {
    if (!task) return;
    await onStopTimer(task.id);
    onTaskUpdated();
    try {
      const [updated, logs] = await Promise.all([
        api.getTaskById(task.id),
        api.getTimeLogs(task.id).catch(() => []),
      ]);
      setTask(updated);
      setTimeLogs(logs);
    } catch {}
  };

  const handleDeleteTimeLog = async (logId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.deleteTimeLog(logId);
      if (taskId) {
        const [updated, logs] = await Promise.all([
          api.getTaskById(taskId),
          api.getTimeLogs(taskId).catch(() => []),
        ]);
        setTask(updated);
        setTimeLogs(logs);
        onTaskUpdated();
      }
    } catch (err) {
      console.error('Lỗi khi xóa time log:', err);
    }
  };

  const formatSeconds = (totalSeconds: number) => {
    if (!totalSeconds) return '0p';
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m ${secs}s`;
  };

  const formatLogDuration = (duration: number) => {
    if (duration <= 0) return '< 1 giây';
    const hrs = Math.floor(duration / 3600);
    const mins = Math.floor((duration % 3600) / 60);
    const secs = duration % 60;
    if (hrs > 0) return `${hrs}h ${mins}p ${secs > 0 ? `${secs}s` : ''}`.trim();
    if (mins > 0) return `${mins}p ${secs > 0 ? `${secs}s` : ''}`.trim();
    return `${secs} giây`;
  };

  const formatTimeHHMMSS = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSaveTaskMeta = async () => {
    if (!task) return;
    try {
      await api.updateTask(task.id, {
        title: title.trim(),
        status,
        tag_id: tagId,
      });
      onTaskUpdated();
    } catch (err) {
      console.error('Lỗi khi lưu task:', err);
    }
  };

  const handleIndexRag = async () => {
    if (!task) return;
    setIndexingRag(true);
    setNoteMessage(null);
    try {
      const res = await api.indexTask(task.id);
      setNoteMessage({
        text: `${res.message} (Cờ RAG: is_indexed = true).`,
        type: 'success',
      });
      const refreshedNote = await api.getTaskNote(task.id);
      setNote(refreshedNote);
    } catch (err: any) {
      setNoteMessage({
        text: err.message || 'Lỗi khi lập chỉ mục Vector',
        type: 'error',
      });
    } finally {
      setIndexingRag(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!task) return;
    if (onRequestDelete) {
      onRequestDelete(task);
      return;
    }
    try {
      await api.deleteTask(task.id);
      onTaskDeleted(task.id);
      onClose();
    } catch (err) {
      console.error('Lỗi khi xóa task:', err);
    }
  };

  if (!taskId) return null;

  const currentTag = tags.find((t) => t.id === tagId);
  const currentGroup = currentTag?.group || groups.find((g) => g.id === currentTag?.group_id);

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-40 transition-opacity"
      />

      {/* Slide-over Drawer Panel (Hỗ trợ mở rộng Fullscreen linh hoạt) */}
      <div
        className={`fixed inset-y-0 right-0 bg-white shadow-2xl z-50 flex flex-col border-l border-slate-200 transform transition-all duration-300 ease-in-out ${
          isExpanded ? 'w-[96vw] md:w-[90vw] lg:w-[84vw]' : 'w-[580px] md:w-[660px] max-w-[95vw]'
        }`}
      >
        {/* ============================================================= */}
        {/* 1. DRAWER TOP HEADER (Controls: Maximize, Delete, Close)       */}
        {/* ============================================================= */}
        <div className="px-6 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono font-bold px-2 py-0.5 bg-slate-200/80 text-slate-700 rounded-md">
              #{task?.id}
            </span>
            <span className="text-xs font-semibold text-slate-600">
              {activeTab === 'notes' ? 'Ghi chú & Tài liệu công việc' : 'Thông tin & Bấm giờ'}
            </span>
          </div>

          <div className="flex items-center space-x-1">
            {/* Nút Phóng to / Thu nhỏ toàn màn hình */}
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
              title={isExpanded ? 'Thu nhỏ bảng chi tiết' : 'Phóng to mở rộng toàn màn hình để viết tài liệu'}
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Nút Xóa công việc */}
            <button
              type="button"
              onClick={handleDeleteTask}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
              title="Xóa công việc"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            {/* Nút Đóng */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition cursor-pointer"
              title="Đóng (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Loading Spinner */}
        {loading || !task ? (
          <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
            Đang tải dữ liệu...
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* ============================================================= */}
            {/* 2. COMPACT TASK INFO BAR: Tiêu đề, Tag, Status & Quick Timer  */}
            {/* ============================================================= */}
            <div className="px-6 py-4 bg-white border-b border-slate-100 space-y-3 shrink-0">
              {/* Tiêu đề Task (Inline input không viền) */}
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleSaveTaskMeta}
                placeholder="Nhập tiêu đề công việc..."
                className="w-full text-lg font-bold text-slate-900 bg-transparent px-1 py-0.5 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/15 transition"
              />

              {/* Hàng điều khiển nhanh: Tag + Status + Live Quick Timer Controller */}
              <div className="flex items-center justify-between gap-3 flex-wrap text-xs">
                {/* Trạng thái & Nhãn */}
                <div className="flex items-center space-x-2">
                  {/* Select Trạng thái */}
                  <select
                    value={status}
                    onChange={(e) => {
                      const newStatus = e.target.value as TaskStatus;
                      setStatus(newStatus);
                      api.updateTask(task.id, { status: newStatus }).then(onTaskUpdated);
                    }}
                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg border focus:outline-none cursor-pointer ${
                      status === 'done'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : status === 'in_progress'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    <option value="todo">Cần làm (Todo)</option>
                    <option value="in_progress">Đang làm (In Progress)</option>
                    <option value="done">Hoàn thành (Done)</option>
                  </select>

                  {/* Select Tag */}
                  <select
                    value={tagId ?? ''}
                    onChange={(e) => {
                      const newTagId = e.target.value ? parseInt(e.target.value, 10) : null;
                      setTagId(newTagId);
                      api.updateTask(task.id, { tag_id: newTagId }).then(onTaskUpdated);
                    }}
                    className="text-xs font-medium text-slate-700 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="">-- Gắn nhãn --</option>
                    {tags.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.group?.name || 'Nhóm'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Nút bấm giờ nhanh (Quick Live Timer) */}
                <div>
                  {isTimerRunning ? (
                    <button
                      type="button"
                      onClick={handleStopTimerClick}
                      className="flex items-center space-x-1.5 px-3 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 rounded-lg text-xs font-semibold shadow-2xs transition animate-pulse cursor-pointer"
                      title="Tạm dừng đếm giờ"
                    >
                      <Pause className="w-3 h-3 fill-rose-600" />
                      <span>Tạm dừng</span>
                      <span className="font-mono text-xs font-bold text-rose-700 ml-1">
                        ({formatTimeHHMMSS(elapsedSeconds)})
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStartTimerClick}
                      className="flex items-center space-x-1.5 px-3 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-lg text-xs font-semibold transition cursor-pointer"
                      title="Bắt đầu tính giờ cho công việc này"
                    >
                      <Play className="w-3 h-3 fill-indigo-600 text-indigo-600" />
                      <span>Bắt đầu đếm giờ</span>
                      <span className="text-[11px] font-mono text-slate-500 font-normal ml-1">
                        ({formatSeconds(task.total_time_spent)})
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* ============================================================= */}
            {/* 3. TABS SWITCHER: [Ghi chú & Tài liệu] vs [Thời gian & Lịch sử] */}
            {/* ============================================================= */}
            <div className="px-6 border-b border-slate-200 bg-white flex items-center space-x-1 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('notes')}
                className={`flex items-center space-x-2 py-2.5 px-4 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                  activeTab === 'notes'
                    ? 'border-indigo-600 text-indigo-700 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Ghi chú & Tài liệu</span>
                {note?.is_indexed ? (
                  <span className="w-2 h-2 rounded-full bg-emerald-500" title="RAG đã lập chỉ mục" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" title="RAG chờ đồng bộ" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`flex items-center space-x-2 py-2.5 px-4 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                  activeTab === 'overview'
                    ? 'border-indigo-600 text-indigo-700 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>Thời gian & Chi tiết</span>
                <span className="px-1.5 py-0.2 bg-slate-100 text-slate-600 text-[10px] font-mono rounded-full font-bold">
                  {formatSeconds(task.total_time_spent)}
                </span>
              </button>
            </div>

            {/* ============================================================= */}
            {/* 4. TAB 1: GHI CHÚ & TÀI LIỆU (Tập trung không gian soạn thảo)   */}
            {/* ============================================================= */}
            {activeTab === 'notes' && (
              <div className="flex-1 flex flex-col min-h-0 p-4 overflow-hidden">
                <BlockEditor
                  taskId={task.id}
                  taskTitle={task.title}
                  groupName={currentGroup?.name}
                  tagName={currentTag?.name}
                  tagColor={currentTag?.color}
                  initialContentText={note?.content_text}
                  initialContentJson={note?.content_json}
                  isIndexed={note?.is_indexed}
                  onIndexRag={handleIndexRag}
                  indexingRag={indexingRag}
                  onSaved={() => {
                    setNote((prev) => (prev ? { ...prev, is_indexed: false } : null));
                    onTaskUpdated();
                  }}
                />

                {/* Thông báo cập nhật RAG nếu có */}
                {noteMessage && (
                  <div
                    className={`mt-2 text-xs p-2.5 rounded-lg border flex items-center space-x-2 shrink-0 ${
                      noteMessage.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{noteMessage.text}</span>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================= */}
            {/* 5. TAB 2: THỜI GIAN & LỊCH SỬ PHIÊN (Time Tracking Detail)    */}
            {/* ============================================================= */}
            {activeTab === 'overview' && (
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Time Tracking Big Card */}
                <div
                  className={`p-5 rounded-2xl border transition-all ${
                    isTimerRunning
                      ? 'bg-emerald-50/40 border-emerald-300 ring-2 ring-emerald-400/10'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider flex items-center space-x-1.5">
                      <Clock className={`w-4 h-4 ${isTimerRunning ? 'text-emerald-600 animate-spin-slow' : 'text-slate-400'}`} />
                      <span>Thời gian thực tế làm việc</span>
                    </span>
                    <span className="text-sm font-mono font-bold text-slate-800">
                      Tổng: {formatSeconds(task.total_time_spent)}
                    </span>
                  </div>

                  {/* Đồng hồ số to nếu đang chạy */}
                  {isTimerRunning ? (
                    <div className="my-4 p-4 bg-white rounded-xl border border-emerald-200 shadow-inner flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="relative flex h-3.5 w-3.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
                        </span>
                        <span className="text-xs font-bold text-emerald-800">Phiên đang chạy:</span>
                      </div>
                      <span className="text-2xl font-mono font-bold text-emerald-600 tracking-wider">
                        {formatTimeHHMMSS(elapsedSeconds)}
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 mb-4">
                      Bấm bắt đầu để kích hoạt bộ đếm thời gian. Khi dừng, thời gian thực tế sẽ tự động lưu vào nhật ký và cộng dồn.
                    </p>
                  )}

                  {/* Nút hành động */}
                  <div className="flex items-center space-x-3">
                    {isTimerRunning ? (
                      <button
                        type="button"
                        onClick={handleStopTimerClick}
                        className="flex-1 flex items-center justify-center space-x-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-rose-200 transition cursor-pointer"
                      >
                        <Pause className="w-4 h-4 fill-white" />
                        <span>Tạm dừng phiên làm việc</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStartTimerClick}
                        className="flex-1 flex items-center justify-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-200 transition cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        <span>Bắt đầu bấm giờ</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Lịch sử các phiên làm việc (TimeLogs) */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-xs font-semibold text-slate-700">
                      <History className="w-4 h-4 text-indigo-600" />
                      <span>Nhật ký các phiên ({timeLogs.length})</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Mới nhất lên đầu
                    </span>
                  </div>

                  {timeLogs.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                      <Clock className="w-6 h-6 mx-auto mb-1.5 opacity-30 text-slate-400" />
                      <p>Chưa có phiên làm việc nào được ghi lại cho công việc này.</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Bấm &quot;Bắt đầu bấm giờ&quot; để ghi nhận phiên mới</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {timeLogs.map((log) => {
                        const isRunning = !log.end_time;
                        return (
                          <div
                            key={log.id}
                            className={`flex items-center justify-between p-2.5 rounded-xl border text-xs transition group ${
                              isRunning
                                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900 ring-1 ring-emerald-300/40'
                                : 'bg-slate-50/70 hover:bg-slate-50 border-slate-100 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center space-x-2.5 min-w-0">
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                  isRunning
                                    ? 'bg-emerald-100 text-emerald-600'
                                    : 'bg-indigo-50 text-indigo-600'
                                }`}
                              >
                                <Clock className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center space-x-1.5 font-medium truncate">
                                  <span>
                                    {new Date(log.start_time).toLocaleDateString('vi-VN', {
                                      day: '2-digit',
                                      month: '2-digit',
                                    })}
                                  </span>
                                  <span className="text-slate-300">•</span>
                                  <span className="font-mono text-slate-600">
                                    {new Date(log.start_time).toLocaleTimeString('vi-VN', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                    {log.end_time && (
                                      <> - {new Date(log.end_time).toLocaleTimeString('vi-VN', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}</>
                                    )}
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-400 mt-0.5">
                                  {isRunning ? 'Phiên đang diễn ra...' : 'Đã hoàn thành'}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2 shrink-0 ml-2">
                              {isRunning ? (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold animate-pulse">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                  <span>Đang bấm giờ</span>
                                </span>
                              ) : (
                                <span className="font-mono font-bold text-indigo-600 px-2 py-0.5 bg-indigo-50/80 rounded-md">
                                  +{formatLogDuration(log.duration)}
                                </span>
                              )}

                              {!isRunning && (
                                <button
                                  type="button"
                                  onClick={(e) => handleDeleteTimeLog(log.id, e)}
                                  title="Xóa phiên làm việc này"
                                  className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Thông tin metadata hệ thống */}
                <div className="bg-slate-50/60 rounded-xl p-3 border border-slate-100 text-[11px] text-slate-400 space-y-1">
                  <div className="flex justify-between">
                    <span>Thời gian tạo:</span>
                    <span className="font-mono text-slate-600">
                      {new Date(task.created_at).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cập nhật lần cuối:</span>
                    <span className="font-mono text-slate-600">
                      {new Date(task.updated_at).toLocaleString('vi-VN')}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};
