import React, { useState, useEffect } from 'react';
import {
  X,
  Clock,
  Play,
  Pause,
  Sparkles,
  Save,
  CheckCircle2,
  Trash2,
  FileText,
  AlertCircle,
  RefreshCw,
  History,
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

  // State chỉnh sửa Task
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [tagId, setTagId] = useState<number | null>(null);

  // State Ghi chú (Notes)
  const [note, setNote] = useState<Note | null>(null);
  const [contentText, setContentText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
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
        const [taskData, noteData] = await Promise.all([
          api.getTaskById(taskId),
          api.getTaskNote(taskId).catch(() => null),
        ]);

        setTask(taskData);
        setTitle(taskData.title);
        setStatus(taskData.status);
        setTagId(taskData.tag_id ?? null);

        setNote(noteData);
        setContentText(noteData?.content_text || '');

        // Lấy lịch sử time logs nếu có
        fetch(`http://localhost:5000/api/time-logs/task/${taskId}`)
          .then((r) => r.json())
          .then((d) => {
            if (d.success && Array.isArray(d.data)) {
              setTimeLogs(d.data);
            }
          })
          .catch(() => {});
      } catch (err: any) {
        console.error('Lỗi khi tải chi tiết task:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [taskId]);

  const isTimerRunning = Boolean(taskId && activeTimer?.task_id === taskId);

  // Tự động làm mới dữ liệu task và lịch sử time logs khi timer của task dừng
  useEffect(() => {
    if (!isTimerRunning && taskId) {
      api.getTaskById(taskId).then(setTask).catch(() => {});
      fetch(`http://localhost:5000/api/time-logs/task/${taskId}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.success && Array.isArray(d.data)) {
            setTimeLogs(d.data);
          }
        })
        .catch(() => {});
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
    } catch {}
  };

  const handleStopTimerClick = async () => {
    if (!task) return;
    await onStopTimer(task.id);
    onTaskUpdated();
    try {
      const [updated, logsRes] = await Promise.all([
        api.getTaskById(task.id),
        fetch(`http://localhost:5000/api/time-logs/task/${task.id}`)
          .then((r) => r.json())
          .catch(() => null),
      ]);
      setTask(updated);
      if (logsRes?.success && Array.isArray(logsRes.data)) {
        setTimeLogs(logsRes.data);
      }
    } catch {}
  };

  const formatSeconds = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs}h ${mins}m ${secs}s`;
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

  const handleSaveNote = async () => {
    if (!task) return;
    setSavingNote(true);
    setNoteMessage(null);
    try {
      const updatedNote = await api.updateTaskNote(task.id, {
        content_text: contentText,
        content_json: note?.content_json || null,
      });
      setNote(updatedNote);
      setNoteMessage({
        text: 'Đã lưu ghi chú thành công! Cờ RAG đã kích hoạt is_indexed = false.',
        type: 'success',
      });
      onTaskUpdated();
    } catch (err: any) {
      setNoteMessage({
        text: err.message || 'Lỗi khi lưu ghi chú',
        type: 'error',
      });
    } finally {
      setSavingNote(false);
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

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/20 backdrop-blur-xs z-40 transition-opacity"
      />

      {/* Slide-over Drawer Panel */}
      <div className="fixed inset-y-0 right-0 w-[540px] md:w-[620px] max-w-[95vw] bg-white shadow-2xl z-50 flex flex-col border-l border-slate-200 transform transition-transform duration-300 ease-in-out">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono font-semibold text-slate-400">#{task?.id}</span>
            <span className="text-sm font-semibold text-slate-700">Chi tiết công việc</span>
          </div>
          <div className="flex items-center space-x-1">
            <button
              onClick={handleDeleteTask}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition"
              title="Xóa công việc"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition"
              title="Đóng (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        {loading || !task ? (
          <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
            Đang tải dữ liệu...
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* 1. Tiêu đề Task */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Tiêu đề
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleSaveTaskMeta}
                className="w-full text-base font-semibold text-slate-800 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>

            {/* 2. Trạng thái & Tag */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Trạng thái
                </label>
                <select
                  value={status}
                  onChange={(e) => {
                    const newStatus = e.target.value as TaskStatus;
                    setStatus(newStatus);
                    api.updateTask(task.id, { status: newStatus }).then(onTaskUpdated);
                  }}
                  className="w-full text-xs font-medium text-slate-700 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                >
                  <option value="todo">Cần làm (Todo)</option>
                  <option value="in_progress">Đang thực hiện (In Progress)</option>
                  <option value="done">Hoàn thành (Done)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Nhãn (Tag)
                </label>
                <select
                  value={tagId ?? ''}
                  onChange={(e) => {
                    const newTagId = e.target.value ? parseInt(e.target.value, 10) : null;
                    setTagId(newTagId);
                    api.updateTask(task.id, { tag_id: newTagId }).then(onTaskUpdated);
                  }}
                  className="w-full text-xs font-medium text-slate-700 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                >
                  <option value="">-- Không gắn nhãn --</option>
                  {tags.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.group?.name || 'Nhóm'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Time Tracking Controller (Live đồng bộ) */}
            <div
              className={`p-4 rounded-xl border transition-all ${
                isTimerRunning
                  ? 'bg-emerald-50/40 border-emerald-300 ring-2 ring-emerald-400/10'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider flex items-center space-x-1.5">
                  <Clock className={`w-4 h-4 ${isTimerRunning ? 'text-emerald-600 animate-spin-slow' : 'text-slate-400'}`} />
                  <span>Theo dõi thời gian</span>
                </span>
                <span className="text-xs font-mono font-bold text-slate-700">
                  Tổng: {formatSeconds(task.total_time_spent)}
                </span>
              </div>

              {/* Đồng hồ số to nếu đang chạy */}
              {isTimerRunning && (
                <div className="my-3 p-3 bg-white rounded-lg border border-emerald-200 shadow-inner flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </span>
                    <span className="text-xs font-semibold text-emerald-800">Phiên hiện tại:</span>
                  </div>
                  <span className="text-xl font-mono font-bold text-emerald-600 tracking-wider">
                    {formatTimeHHMMSS(elapsedSeconds)}
                  </span>
                </div>
              )}

              {/* Nút Bắt đầu / Tạm dừng */}
              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-slate-500">
                  {isTimerRunning
                    ? 'Đang tính thời gian thực tế...'
                    : 'Bấm bắt đầu để kích hoạt bộ đếm thời gian'}
                </p>

                {isTimerRunning ? (
                  <button
                    onClick={handleStopTimerClick}
                    className="flex items-center space-x-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-rose-200 transition active:scale-95"
                  >
                    <Pause className="w-3.5 h-3.5 fill-white" />
                    <span>Tạm dừng</span>
                  </button>
                ) : (
                  <button
                    onClick={handleStartTimerClick}
                    className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-200 transition active:scale-95"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Bắt đầu đếm giờ</span>
                  </button>
                )}
              </div>

              {/* Lịch sử phiên làm việc (TimeLogs) */}
              {timeLogs.length > 0 && (
                <div className="pt-3 mt-3 border-t border-slate-200/80">
                  <div className="flex items-center space-x-1 text-[11px] font-semibold text-slate-500 mb-2">
                    <History className="w-3 h-3" />
                    <span>Lịch sử các phiên ({timeLogs.length}):</span>
                  </div>
                  <div className="max-h-28 overflow-y-auto space-y-1 pr-1 font-mono text-[10px]">
                    {timeLogs.slice(0, 5).map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between p-1.5 bg-white rounded border border-slate-100 text-slate-600"
                      >
                        <span>
                          {new Date(log.start_time).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <span className="font-semibold text-indigo-600">
                          +{Math.floor(log.duration / 60)}p {log.duration % 60}s
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4. Trình soạn thảo Ghi chú Block-based Editor & Context */}
            {(() => {
              const currentTag = tags.find((t) => t.id === tagId);
              const currentGroup = currentTag?.group || groups.find((g) => g.id === currentTag?.group_id);

              return (
                <div className="space-y-3 flex flex-col flex-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-indigo-600" />
                      <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Ghi chú công việc (Block-based Editor)
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      {note?.is_indexed ? (
                        <span
                          className="inline-flex items-center space-x-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full"
                          title="Ghi chú đã được tạo Vector và lập chỉ mục trong module RAG"
                        >
                          <Sparkles className="w-3 h-3 text-emerald-600" />
                          <span>RAG: Đã lập chỉ mục</span>
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center space-x-1 text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full"
                          title="Ghi chú vừa thay đổi, cần lập chỉ mục vector lại"
                        >
                          <AlertCircle className="w-3 h-3 text-amber-600" />
                          <span>RAG: Chờ đồng bộ</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Notion-style Block Editor với Slash command, Inline toolbar & Auto-save 1.5s */}
                  <BlockEditor
                    taskId={task.id}
                    taskTitle={task.title}
                    groupName={currentGroup?.name}
                    tagName={currentTag?.name}
                    tagColor={currentTag?.color}
                    initialContentText={note?.content_text}
                    initialContentJson={note?.content_json}
                    onSaved={() => {
                      setNote((prev) => (prev ? { ...prev, is_indexed: false } : null));
                      onTaskUpdated();
                    }}
                  />

                  {/* Thanh điều khiển Vector RAG */}
                  <div className="p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between">
                    <div className="flex items-center space-x-1.5 text-xs text-slate-600">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                      <span className="text-[11px] font-medium">Gemini Vector Store (768D)</span>
                    </div>

                    <button
                      type="button"
                      disabled={indexingRag}
                      onClick={handleIndexRag}
                      className="flex items-center space-x-1.5 px-3 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-lg text-xs font-semibold transition disabled:opacity-50 shadow-2xs"
                      title="Chuyển ghi chú này thành Vector 768 chiều cho Gemini RAG"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${indexingRag ? 'animate-spin' : ''}`} />
                      <span>{indexingRag ? 'Đang vector hóa...' : '⚡ Đồng bộ RAG'}</span>
                    </button>
                  </div>

                  {noteMessage && (
                    <div
                      className={`text-xs p-2.5 rounded-lg border flex items-center space-x-2 ${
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
              );
            })()}
          </div>
        )}
      </div>
    </>
  );
};
