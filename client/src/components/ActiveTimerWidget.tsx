import React, { useEffect, useState } from 'react';
import { Play, Square, Clock } from 'lucide-react';
import { ActiveTimerData } from '../types';

interface ActiveTimerWidgetProps {
  activeTimer: ActiveTimerData | null;
  onStopTimer: (taskId: number) => Promise<void>;
  onSelectTask: (taskId: number) => void;
}

export const ActiveTimerWidget: React.FC<ActiveTimerWidgetProps> = ({
  activeTimer,
  onStopTimer,
  onSelectTask,
}) => {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!activeTimer) {
      setSeconds(0);
      return;
    }

    // Khởi tạo số giây ban đầu
    setSeconds(activeTimer.current_elapsed_seconds);

    // Tăng mỗi giây
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [activeTimer]);

  if (!activeTimer) return null;

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs > 0 ? `${hrs.toString().padStart(2, '0')}:` : ''}${mins
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex items-center space-x-3 px-3 py-1.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-full shadow-md shadow-indigo-200 animate-fadeIn">
      <div className="flex items-center space-x-1.5 cursor-pointer" onClick={() => onSelectTask(activeTimer.task_id)}>
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
        </span>
        <Clock className="w-3.5 h-3.5 text-indigo-100" />
        <span className="text-xs font-semibold max-w-[140px] truncate" title={activeTimer.task?.title}>
          {activeTimer.task?.title}
        </span>
      </div>

      <div className="text-xs font-mono font-bold tracking-wider px-2 py-0.5 bg-white/20 rounded-md">
        {formatTime(seconds)}
      </div>

      <button
        onClick={() => onStopTimer(activeTimer.task_id)}
        className="p-1 hover:bg-white/20 rounded-full transition-colors"
        title="Dừng đếm giờ và lưu thời gian"
      >
        <Square className="w-3.5 h-3.5 fill-white text-white" />
      </button>
    </div>
  );
};
