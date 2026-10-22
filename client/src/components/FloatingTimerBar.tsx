import React from 'react';
import {
  Pause,
  Clock,
  ExternalLink,
  ChevronUp,
} from 'lucide-react';
import { ActiveTimerData } from '../types';

interface FloatingTimerBarProps {
  activeTimer: ActiveTimerData | null;
  elapsedSeconds: number;
  onPauseTimer: (taskId: number) => Promise<void>;
  onOpenTaskDetail: (taskId: number) => void;
}

export const FloatingTimerBar: React.FC<FloatingTimerBarProps> = ({
  activeTimer,
  elapsedSeconds,
  onPauseTimer,
  onOpenTaskDetail,
}) => {
  if (!activeTimer) return null;

  // Format sang chuẩn HH:MM:SS
  const formatTimeHHMMSS = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed bottom-6 right-8 z-50 animate-bounce-subtle">
      <div className="flex items-center space-x-4 px-5 py-3.5 bg-slate-900/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border border-slate-700/70 ring-1 ring-white/10 transition-all hover:border-indigo-500/50">
        {/* Indicator Live Recording (Chấm xanh nhấp nháy) */}
        <div className="relative flex h-3.5 w-3.5 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 shadow-xs shadow-emerald-400"></span>
        </div>

        {/* Thông tin Task đang đếm giờ */}
        <div
          onClick={() => onOpenTaskDetail(activeTimer.task_id)}
          className="flex flex-col cursor-pointer group max-w-[220px] min-w-[140px]"
          title="Nhấp để xem chi tiết công việc"
        >
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 font-mono">
              Đang tính giờ
            </span>
            <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-white transition" />
          </div>
          <span className="text-xs font-semibold text-slate-100 truncate group-hover:text-indigo-300 transition">
            {activeTimer.task?.title || `Task #${activeTimer.task_id}`}
          </span>
          {activeTimer.task?.tag && (
            <div className="flex items-center space-x-1 mt-0.5">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: activeTimer.task.tag.color || '#6366f1' }}
              />
              <span className="text-[10px] text-slate-400 truncate">
                {activeTimer.task.tag.name}
              </span>
            </div>
          )}
        </div>

        {/* Đồng hồ số to chuẩn HH:MM:SS */}
        <div className="px-3 py-1 bg-slate-800/90 rounded-xl border border-slate-700/80 shadow-inner flex items-center space-x-2">
          <Clock className="w-4 h-4 text-emerald-400 animate-spin-slow" />
          <span className="text-base font-mono font-bold tracking-widest text-emerald-300 tabular-nums">
            {formatTimeHHMMSS(elapsedSeconds)}
          </span>
        </div>

        {/* Nút Tạm dừng / Dừng đếm giờ */}
        <button
          onClick={() => onPauseTimer(activeTimer.task_id)}
          className="flex items-center space-x-1.5 px-3.5 py-2 bg-rose-600/90 hover:bg-rose-600 text-white rounded-xl text-xs font-semibold shadow-md shadow-rose-900/30 transition active:scale-95 shrink-0"
          title="Tạm dừng đếm giờ và lưu vào hệ thống"
        >
          <Pause className="w-3.5 h-3.5 fill-white" />
          <span>Tạm dừng</span>
        </button>
      </div>
    </div>
  );
};
