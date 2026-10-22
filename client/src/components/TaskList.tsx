import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Play,
  Pause,
  FileText,
  Plus,
  Trash2,
  Tag as TagIcon,
} from 'lucide-react';
import { Task, Tag, ActiveTimerData } from '../types';

interface TaskListProps {
  tasks: Task[];
  tags: Tag[];
  defaultTagId: number | null;
  activeTimer: ActiveTimerData | null;
  elapsedSeconds: number;
  selectedTaskId: number | null;
  onSelectTask: (taskId: number) => void;
  onToggleTaskStatus: (task: Task, e: React.MouseEvent) => void;
  onStartTimer: (taskId: number, e: React.MouseEvent) => void;
  onStopTimer: (taskId: number, e: React.MouseEvent) => void;
  onQuickAddTask: (title: string, tagId: number | null) => Promise<void>;
  onDeleteTask: (task: Task, e: React.MouseEvent) => void;
}

export const TaskList: React.FC<TaskListProps> = ({
  tasks,
  tags,
  defaultTagId,
  activeTimer,
  elapsedSeconds,
  selectedTaskId,
  onSelectTask,
  onToggleTaskStatus,
  onStartTimer,
  onStopTimer,
  onQuickAddTask,
  onDeleteTask,
}) => {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickTagId, setQuickTagId] = useState<number | null>(defaultTagId);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onQuickAddTask(quickTitle.trim(), quickTagId);
      setQuickTitle('');
    } catch (err) {
      console.error('Lỗi khi thêm nhanh task:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatSeconds = (totalSeconds: number) => {
    if (!totalSeconds) return '0p';
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m`;
  };

  const formatTimeHHMMSS = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-4">
      {/* 1. Form Quick Add Task ngay đầu danh sách */}
      <form
        onSubmit={handleQuickSubmit}
        className="flex items-center space-x-2 p-2.5 bg-white rounded-xl border border-slate-200/90 shadow-xs focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/10 transition"
      >
        <div className="pl-2 text-indigo-500">
          <Plus className="w-4 h-4" />
        </div>
        <input
          type="text"
          placeholder="Thêm nhanh công việc mới... (Nhập tiêu đề và nhấn Enter)"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          className="flex-1 text-xs py-1.5 px-2 bg-transparent focus:outline-none text-slate-800 placeholder-slate-400 font-medium"
        />

        <select
          value={quickTagId ?? ''}
          onChange={(e) => setQuickTagId(e.target.value ? parseInt(e.target.value, 10) : null)}
          className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 focus:outline-none focus:border-indigo-500 font-medium"
        >
          <option value="">-- Gắn nhãn --</option>
          {tags.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={!quickTitle.trim() || isSubmitting}
          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-2xs transition disabled:opacity-40"
        >
          {isSubmitting ? 'Đang thêm...' : 'Thêm'}
        </button>
      </form>

      {/* 2. Bảng công việc gọn gàng */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-3 px-4 py-3 bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-400 uppercase tracking-wider select-none">
          <div className="col-span-4 flex items-center space-x-2">
            <span>Tiêu đề công việc</span>
          </div>
          <div className="col-span-2">Nhãn (Tag)</div>
          <div className="col-span-2">Nhóm</div>
          <div className="col-span-2 text-center">Bộ đếm thời gian</div>
          <div className="col-span-1 text-center">Ngày tạo</div>
          <div className="col-span-1 text-right">Thao tác</div>
        </div>

        {/* Table Rows */}
        <div className="divide-y divide-slate-100">
          {tasks.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <p className="font-medium text-slate-500">Chưa có công việc nào trong danh sách</p>
              <p className="mt-1 text-slate-400">Hãy nhập tiêu đề ở ô trên để thêm việc mới ngay</p>
            </div>
          ) : (
            tasks.map((task) => {
              const isTimerRunning = activeTimer?.task_id === task.id;
              const isSelected = selectedTaskId === task.id;

              return (
                <div
                  key={task.id}
                  onClick={() => onSelectTask(task.id)}
                  className={`grid grid-cols-12 gap-3 items-center px-4 py-3 transition-colors cursor-pointer group hover:bg-slate-50/80 ${
                    isSelected ? 'bg-indigo-50/40' : ''
                  } ${isTimerRunning ? 'bg-emerald-50/20' : ''}`}
                >
                  {/* Cột 1: Checkbox + Tiêu đề + Icon note */}
                  <div className="col-span-4 flex items-center space-x-3 min-w-0 pr-2">
                    <button
                      type="button"
                      onClick={(e) => onToggleTaskStatus(task, e)}
                      className="text-slate-300 hover:text-indigo-600 transition shrink-0"
                    >
                      {task.status === 'done' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 fill-emerald-50" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300 hover:stroke-indigo-600" />
                      )}
                    </button>

                    <div className="flex items-center space-x-1.5 min-w-0">
                      <span
                        className={`text-xs font-medium truncate ${
                          task.status === 'done'
                            ? 'line-through text-slate-400'
                            : 'text-slate-800 group-hover:text-indigo-600'
                        }`}
                        title={task.title}
                      >
                        {task.title}
                      </span>
                      {task.note && (
                        <span title="Có ghi chú kèm theo" className="shrink-0">
                          <FileText className="w-3.5 h-3.5 text-slate-400" />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Cột 2: Tag Badge */}
                  <div className="col-span-2">
                    {task.tag ? (
                      <span
                        className="inline-flex items-center space-x-1 px-2 py-0.5 text-[10px] font-medium rounded-md text-white shadow-2xs"
                        style={{ backgroundColor: task.tag.color || '#6366f1' }}
                      >
                        <TagIcon className="w-2.5 h-2.5" />
                        <span className="truncate max-w-[100px]">{task.tag.name}</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400 italic">--</span>
                    )}
                  </div>

                  {/* Cột 3: Nhóm */}
                  <div className="col-span-2 flex items-center space-x-1.5 min-w-0">
                    {task.tag?.group ? (
                      <>
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: task.tag.group.color || '#4f46e5' }}
                        />
                        <span className="text-xs text-slate-600 truncate font-medium">
                          {task.tag.group.name}
                        </span>
                      </>
                    ) : (
                      <span className="text-[11px] text-slate-400 italic">--</span>
                    )}
                  </div>

                  {/* Cột 4: Nút [ ▶ Bắt đầu ] / [ ⏸ Tạm dừng ] + Thời gian */}
                  <div className="col-span-2 flex items-center justify-center space-x-2">
                    {isTimerRunning ? (
                      <button
                        type="button"
                        onClick={(e) => onStopTimer(task.id, e)}
                        className="flex items-center space-x-1 px-2.5 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 rounded-lg text-xs font-semibold shadow-2xs transition animate-pulse"
                        title="Tạm dừng đếm giờ cho công việc này"
                      >
                        <Pause className="w-3 h-3 fill-rose-600" />
                        <span>Tạm dừng</span>
                        <span className="font-mono text-[11px] font-bold text-rose-700 ml-1">
                          ({formatTimeHHMMSS(elapsedSeconds)})
                        </span>
                      </button>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={(e) => onStartTimer(task.id, e)}
                          className="flex items-center space-x-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-lg text-xs font-semibold transition"
                          title="Bắt đầu tính giờ cho công việc này"
                        >
                          <Play className="w-3 h-3 fill-indigo-600 text-indigo-600" />
                          <span>Bắt đầu</span>
                        </button>
                        <span className="text-[11px] font-mono text-slate-500 font-medium">
                          {formatSeconds(task.total_time_spent)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Cột 5: Ngày tạo */}
                  <div className="col-span-1 text-center text-[11px] text-slate-500 font-mono">
                    {formatDate(task.created_at)}
                  </div>

                  {/* Cột 6: Thao tác (Xóa) */}
                  <div className="col-span-1 flex items-center justify-end space-x-1">
                    <button
                      type="button"
                      onClick={(e) => onDeleteTask(task, e)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg opacity-0 group-hover:opacity-100 transition cursor-pointer"
                      title="Xóa công việc"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
