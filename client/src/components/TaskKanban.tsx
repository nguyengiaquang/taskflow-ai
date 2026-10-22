import React, { useState } from 'react';
import {
  Clock,
  Play,
  Pause,
  FileText,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Tag as TagIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { Task, ActiveTimerData, TaskStatus } from '../types';

interface TaskKanbanProps {
  tasks: Task[];
  activeTimer: ActiveTimerData | null;
  elapsedSeconds: number;
  selectedTaskId: number | null;
  onSelectTask: (taskId: number) => void;
  onUpdateTaskStatus: (taskId: number, newStatus: TaskStatus) => void;
  onStartTimer: (taskId: number, e: React.MouseEvent) => void;
  onStopTimer: (taskId: number, e: React.MouseEvent) => void;
  onOpenCreateModalWithStatus?: (status: TaskStatus) => void;
  onDeleteTask?: (task: Task, e: React.MouseEvent) => void;
}

export const TaskKanban: React.FC<TaskKanbanProps> = ({
  tasks,
  activeTimer,
  elapsedSeconds,
  selectedTaskId,
  onSelectTask,
  onUpdateTaskStatus,
  onStartTimer,
  onStopTimer,
  onOpenCreateModalWithStatus,
  onDeleteTask,
}) => {
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const columns: {
    status: TaskStatus;
    title: string;
    badgeColor: string;
    bg: string;
    borderColor: string;
  }[] = [
    {
      status: 'todo',
      title: 'Cần làm (To Do)',
      badgeColor: 'bg-slate-200 text-slate-700',
      bg: 'bg-slate-100/60',
      borderColor: 'border-slate-300',
    },
    {
      status: 'in_progress',
      title: 'Đang làm (In Progress)',
      badgeColor: 'bg-amber-100 text-amber-800',
      bg: 'bg-amber-50/40',
      borderColor: 'border-amber-300',
    },
    {
      status: 'done',
      title: 'Hoàn thành (Done)',
      badgeColor: 'bg-emerald-100 text-emerald-800',
      bg: 'bg-emerald-50/40',
      borderColor: 'border-emerald-300',
    },
  ];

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

  const handleDragStart = (e: React.DragEvent, taskId: number) => {
    e.dataTransfer.setData('text/plain', taskId.toString());
    e.dataTransfer.effectAllowed = 'move';
    setDraggedTaskId(taskId);
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, colStatus: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== colStatus) {
      setDragOverColumn(colStatus);
    }
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const taskIdStr = e.dataTransfer.getData('text/plain');
    const taskId = parseInt(taskIdStr, 10);

    setDraggedTaskId(null);
    setDragOverColumn(null);

    if (taskId && !isNaN(taskId)) {
      onUpdateTaskStatus(taskId, targetStatus);
    }
  };

  return (
    <div className="flex-1 overflow-x-auto p-6">
      <div className="grid grid-cols-3 gap-5 h-full min-w-[850px]">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.status);
          const isDragOver = dragOverColumn === col.status;

          return (
            <div
              key={col.status}
              onDragOver={(e) => handleDragOver(e, col.status)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, col.status)}
              className={`flex flex-col rounded-2xl p-4 transition-all duration-200 border h-full overflow-hidden ${
                col.bg
              } ${
                isDragOver
                  ? 'ring-2 ring-indigo-500 bg-indigo-50/50 border-indigo-400 scale-[1.01]'
                  : 'border-slate-200 shadow-2xs'
              }`}
            >
              {/* Header Cột */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/80">
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                    {col.title}
                  </h3>
                  <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${col.badgeColor}`}>
                    {colTasks.length}
                  </span>
                </div>

                {onOpenCreateModalWithStatus && (
                  <button
                    onClick={() => onOpenCreateModalWithStatus(col.status)}
                    className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-md transition"
                    title={`Thêm task vào cột ${col.title}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Danh sách Task trong cột (Drop target) */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {colTasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-36 text-center text-xs text-slate-400 border-2 border-dashed border-slate-200/80 rounded-xl m-1">
                    <p className="font-medium">Kéo thả công việc vào đây</p>
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const isTimerRunning = activeTimer?.task_id === task.id;
                    const isSelected = selectedTaskId === task.id;
                    const isBeingDragged = draggedTaskId === task.id;

                    return (
                      <div
                        key={task.id}
                        draggable={true}
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        onDragEnd={handleDragEnd}
                        onClick={() => onSelectTask(task.id)}
                        className={`p-3.5 bg-white rounded-xl border transition-all cursor-grab active:cursor-grabbing shadow-xs hover:shadow-md ${
                          isSelected
                            ? 'border-indigo-500 ring-2 ring-indigo-500/10'
                            : isTimerRunning
                            ? 'border-emerald-400 ring-2 ring-emerald-400/20 bg-emerald-50/15'
                            : 'border-slate-200 hover:border-slate-300'
                        } ${isBeingDragged ? 'opacity-40 scale-95' : 'opacity-100'}`}
                      >
                        {/* Tiêu đề Task & Action Buttons */}
                        <div className="flex items-start justify-between space-x-2 mb-2">
                          <p className="text-xs font-semibold text-slate-800 line-clamp-2 leading-snug">
                            {task.title}
                          </p>
                          <div className="flex items-center space-x-1 shrink-0">
                            {task.note && (
                              <span title="Có ghi chú" className="text-slate-400">
                                <FileText className="w-3.5 h-3.5" />
                              </span>
                            )}
                            {onDeleteTask && (
                              <button
                                type="button"
                                onClick={(e) => onDeleteTask(task, e)}
                                className="p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-md transition opacity-0 group-hover:opacity-100 cursor-pointer"
                                title="Xóa công việc"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Tag & Nhóm Badge */}
                        <div className="flex items-center space-x-1.5 mb-3 flex-wrap gap-y-1">
                          {task.tag && (
                            <span
                              className="inline-flex items-center space-x-1 px-2 py-0.5 text-[10px] font-medium rounded text-white shadow-2xs"
                              style={{ backgroundColor: task.tag.color || '#6366f1' }}
                            >
                              <TagIcon className="w-2.5 h-2.5" />
                              <span className="truncate max-w-[90px]">{task.tag.name}</span>
                            </span>
                          )}

                          {task.tag?.group && (
                            <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded truncate max-w-[80px]">
                              {task.tag.group.name}
                            </span>
                          )}
                        </div>

                        {/* Footer Card: Live Timer Controller + Status Moves */}
                        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                          {/* Live Timer / Total Time */}
                          {isTimerRunning ? (
                            <div className="flex items-center space-x-1 text-emerald-700 font-mono text-[10px] font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 animate-pulse">
                              <Clock className="w-3 h-3 text-emerald-600 animate-spin-slow" />
                              <span>{formatTimeHHMMSS(elapsedSeconds)}</span>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-1 font-mono text-[10px] text-slate-500">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{formatSeconds(task.total_time_spent)}</span>
                            </div>
                          )}

                          {/* Quick Controls: Nút Bắt đầu / Tạm dừng */}
                          <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                            {isTimerRunning ? (
                              <button
                                onClick={(e) => onStopTimer(task.id, e)}
                                className="flex items-center space-x-1 px-2 py-0.5 bg-rose-50 text-rose-600 border border-rose-200 rounded-md text-[10px] font-semibold hover:bg-rose-100 transition"
                                title="Tạm dừng đếm giờ"
                              >
                                <Pause className="w-2.5 h-2.5 fill-rose-600" />
                                <span>Tạm dừng</span>
                              </button>
                            ) : (
                              <button
                                onClick={(e) => onStartTimer(task.id, e)}
                                className="flex items-center space-x-1 px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md text-[10px] font-semibold hover:bg-indigo-100 transition"
                                title="Bắt đầu đếm giờ"
                              >
                                <Play className="w-2.5 h-2.5 fill-indigo-600 text-indigo-600" />
                                <span>Bắt đầu</span>
                              </button>
                            )}

                            {/* Nút chuyển trạng thái nhanh (Buttons) */}
                            {col.status === 'todo' && (
                              <button
                                onClick={() => onUpdateTaskStatus(task.id, 'in_progress')}
                                className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-amber-600"
                                title="Chuyển sang Đang làm"
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}

                            {col.status === 'in_progress' && (
                              <>
                                <button
                                  onClick={() => onUpdateTaskStatus(task.id, 'todo')}
                                  className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600"
                                  title="Quay lại Cần làm"
                                >
                                  <ArrowLeft className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => onUpdateTaskStatus(task.id, 'done')}
                                  className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-emerald-600"
                                  title="Hoàn thành"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                </button>
                              </>
                            )}

                            {col.status === 'done' && (
                              <button
                                onClick={() => onUpdateTaskStatus(task.id, 'in_progress')}
                                className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-amber-600"
                                title="Mở lại làm tiếp"
                              >
                                <ArrowLeft className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
