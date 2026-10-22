import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  Calendar as CalendarIcon,
  Tag as TagIcon,
} from 'lucide-react';
import { Task } from '../types';

interface TaskCalendarProps {
  tasks: Task[];
  onSelectTask: (taskId: number) => void;
}

export const TaskCalendar: React.FC<TaskCalendarProps> = ({ tasks, onSelectTask }) => {
  // Chế độ xem: 'month' | 'week'
  const [calendarMode, setCalendarMode] = useState<'month' | 'week'>('month');

  // Ngày neo (current pivot date)
  const [currentDate, setCurrentDate] = useState(new Date());

  // Điều hướng tháng/tuần
  const prevPeriod = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev);
      if (calendarMode === 'month') {
        d.setMonth(d.getMonth() - 1);
      } else {
        d.setDate(d.getDate() - 7);
      }
      return d;
    });
  };

  const nextPeriod = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev);
      if (calendarMode === 'month') {
        d.setMonth(d.getMonth() + 1);
      } else {
        d.setDate(d.getDate() + 7);
      }
      return d;
    });
  };

  const resetToday = () => {
    setCurrentDate(new Date());
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Tiêu đề tháng
  const monthTitle = currentDate.toLocaleDateString('vi-VN', {
    month: 'long',
    year: 'numeric',
  });

  const dayNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

  // Helper so sánh 2 ngày có cùng ngày/tháng/năm
  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  };

  const today = new Date();

  // -----------------------------------------------------------------
  // 1. Tính toán Lưới Tháng (Month Grid)
  // -----------------------------------------------------------------
  // Ngày đầu tiên của tháng
  const firstDayOfMonth = new Date(year, month, 1);
  // Ngày cuối cùng của tháng
  const lastDayOfMonth = new Date(year, month + 1, 0);

  // Thứ của ngày đầu tiên (0: Chủ nhật, 1: T2, ..., 6: T7) -> chuẩn hóa Thứ 2 là 0
  let startDayOfWeek = firstDayOfMonth.getDay() - 1;
  if (startDayOfWeek === -1) startDayOfWeek = 6; // Chủ nhật là index 6

  // Danh sách các ô ngày trong tháng (bao gồm ngày đệm trước và sau)
  const monthDays: { date: Date; isCurrentMonth: boolean }[] = [];

  // Các ngày đệm của tháng trước
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const d = new Date(year, month, -i);
    monthDays.push({ date: d, isCurrentMonth: false });
  }

  // Các ngày của tháng này
  for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
    const d = new Date(year, month, i);
    monthDays.push({ date: d, isCurrentMonth: true });
  }

  // Các ngày đệm của tháng sau để đủ số hàng (42 ô = 6 hàng)
  const remainingCells = 42 - monthDays.length;
  for (let i = 1; i <= remainingCells; i++) {
    const d = new Date(year, month + 1, i);
    monthDays.push({ date: d, isCurrentMonth: false });
  }

  // -----------------------------------------------------------------
  // 2. Tính toán Lưới Tuần (Week Grid)
  // -----------------------------------------------------------------
  // Lấy Thứ 2 của tuần hiện tại
  let currentDayOfWeek = currentDate.getDay() - 1;
  if (currentDayOfWeek === -1) currentDayOfWeek = 6;
  const mondayOfWeek = new Date(currentDate);
  mondayOfWeek.setDate(currentDate.getDate() - currentDayOfWeek);

  const weekDays: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(mondayOfWeek);
    d.setDate(mondayOfWeek.getDate() + i);
    weekDays.push(d);
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col space-y-4">
      {/* Calendar Header Navigation */}
      <div className="flex items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-800 capitalize leading-tight">
              {monthTitle}
            </h3>
            <p className="text-xs text-slate-400">
              {calendarMode === 'month' ? 'Toàn cảnh các mốc công việc trong tháng' : 'Tiến độ công việc 7 ngày trong tuần'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* Toggle Month / Week */}
          <div className="flex items-center p-1 bg-slate-100 rounded-lg text-xs font-semibold">
            <button
              onClick={() => setCalendarMode('month')}
              className={`px-3 py-1 rounded-md transition-all ${
                calendarMode === 'month'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Tháng
            </button>
            <button
              onClick={() => setCalendarMode('week')}
              className={`px-3 py-1 rounded-md transition-all ${
                calendarMode === 'week'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Tuần
            </button>
          </div>

          {/* Nav Controls */}
          <div className="flex items-center space-x-1 border border-slate-200 rounded-lg p-0.5">
            <button
              onClick={prevPeriod}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition"
              title="Kỳ trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={resetToday}
              className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded transition"
            >
              Hôm nay
            </button>
            <button
              onClick={nextPeriod}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition"
              title="Kỳ sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 1. VIEW LỊCH THÁNG (Month View Grid)                          */}
      {/* ------------------------------------------------------------- */}
      {calendarMode === 'month' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col flex-1">
          {/* Day Names Header */}
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80 text-center text-[11px] font-bold text-slate-500 uppercase tracking-wider py-2.5">
            {dayNames.map((name) => (
              <div key={name}>{name}</div>
            ))}
          </div>

          {/* Month Cells Grid */}
          <div className="grid grid-cols-7 grid-rows-6 flex-1 divide-x divide-y divide-slate-100 min-h-[560px]">
            {monthDays.map(({ date, isCurrentMonth }, idx) => {
              const dayTasks = tasks.filter((t) => isSameDay(new Date(t.created_at), date));
              const isCurrentDay = isSameDay(date, today);

              return (
                <div
                  key={idx}
                  className={`p-2 flex flex-col transition-colors min-h-[90px] ${
                    isCurrentMonth ? 'bg-white' : 'bg-slate-50/40 text-slate-300'
                  } ${isCurrentDay ? 'bg-indigo-50/20' : ''}`}
                >
                  {/* Ô Ngày */}
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-xs font-mono font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                        isCurrentDay
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : isCurrentMonth
                          ? 'text-slate-700'
                          : 'text-slate-300'
                      }`}
                    >
                      {date.getDate()}
                    </span>

                    {dayTasks.length > 0 && (
                      <span className="text-[10px] font-mono text-slate-400">
                        {dayTasks.length} việc
                      </span>
                    )}
                  </div>

                  {/* Danh sách Task trong ngày */}
                  <div className="space-y-1 overflow-y-auto max-h-[85px] pr-0.5">
                    {dayTasks.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => onSelectTask(t.id)}
                        className="group flex items-center space-x-1 px-1.5 py-0.5 rounded text-[11px] font-medium cursor-pointer transition truncate border shadow-2xs hover:shadow-xs"
                        style={{
                          backgroundColor: `${t.tag?.color || '#6366f1'}15`,
                          borderColor: `${t.tag?.color || '#6366f1'}35`,
                          color: t.tag?.color || '#4338ca',
                        }}
                        title={t.title}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: t.tag?.color || '#6366f1' }}
                        />
                        <span className={`truncate ${t.status === 'done' ? 'line-through opacity-60' : ''}`}>
                          {t.title}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 2. VIEW LỊCH TUẦN (Week View Grid)                            */}
      {/* ------------------------------------------------------------- */}
      {calendarMode === 'week' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col flex-1">
          <div className="grid grid-cols-7 divide-x divide-slate-200 flex-1 min-h-[500px]">
            {weekDays.map((date, idx) => {
              const dayTasks = tasks.filter((t) => isSameDay(new Date(t.created_at), date));
              const isCurrentDay = isSameDay(date, today);

              return (
                <div
                  key={idx}
                  className={`flex flex-col p-3 ${isCurrentDay ? 'bg-indigo-50/30' : 'bg-white'}`}
                >
                  {/* Header ngày của tuần */}
                  <div className="text-center pb-2.5 mb-2.5 border-b border-slate-100">
                    <p className="text-[11px] font-bold uppercase text-slate-400">
                      {dayNames[idx]}
                    </p>
                    <p
                      className={`text-lg font-mono font-bold mt-0.5 inline-block px-2 rounded-full ${
                        isCurrentDay ? 'bg-indigo-600 text-white' : 'text-slate-800'
                      }`}
                    >
                      {date.getDate()}
                    </p>
                  </div>

                  {/* Tasks trong ngày của tuần */}
                  <div className="flex-1 overflow-y-auto space-y-2">
                    {dayTasks.length === 0 ? (
                      <div className="text-center py-8 text-[11px] text-slate-400 italic">
                        Trống
                      </div>
                    ) : (
                      dayTasks.map((t) => (
                        <div
                          key={t.id}
                          onClick={() => onSelectTask(t.id)}
                          className="p-2 bg-slate-50 rounded-lg border border-slate-200 hover:border-indigo-400 transition cursor-pointer space-y-1 shadow-2xs"
                        >
                          <div className="flex items-center justify-between text-[10px]">
                            {t.tag && (
                              <span
                                className="px-1.5 py-0.2 rounded text-white font-medium"
                                style={{ backgroundColor: t.tag.color || '#6366f1' }}
                              >
                                {t.tag.name}
                              </span>
                            )}
                            <span className="font-mono text-slate-400">
                              {Math.floor(t.total_time_spent / 60)}p
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-800 line-clamp-2">
                            {t.title}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
