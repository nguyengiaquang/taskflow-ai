import React from 'react';
import {
  List,
  Kanban,
  Calendar as CalendarIcon,
  Search,
  Filter,
  Plus,
  X,
} from 'lucide-react';
import { ViewMode, TaskStatus, Group, Tag, ActiveTimerData } from '../types';
import { ActiveTimerWidget } from './ActiveTimerWidget';

interface WorkspaceHeaderProps {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  statusFilter: TaskStatus | 'all';
  setStatusFilter: (status: TaskStatus | 'all') => void;
  selectedGroup: Group | null;
  selectedTag: Tag | null;
  onClearFilters: () => void;
  onOpenCreateTaskModal: () => void;
  activeTimer: ActiveTimerData | null;
  onStopTimer: (taskId: number) => Promise<void>;
  onSelectTask: (taskId: number) => void;
  taskCount: number;
}

export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
  viewMode,
  setViewMode,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  selectedGroup,
  selectedTag,
  onClearFilters,
  onOpenCreateTaskModal,
  activeTimer,
  onStopTimer,
  onSelectTask,
  taskCount,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col space-y-4 shrink-0 shadow-xs">
      {/* Hàng 1: Tiêu đề + Active Timer + Nút hành động */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-slate-800">
                {selectedTag
                  ? selectedTag.name
                  : selectedGroup
                  ? selectedGroup.name
                  : viewMode === 'calendar'
                  ? 'Lịch biểu công việc'
                  : 'Tất cả công việc'}
              </h2>

              {selectedTag && (
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: selectedTag.color || '#6366f1' }}
                />
              )}

              <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full">
                {taskCount} việc
              </span>

              {(selectedTag || selectedGroup) && (
                <button
                  onClick={onClearFilters}
                  className="flex items-center space-x-1 text-xs text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded transition"
                >
                  <X className="w-3 h-3" />
                  <span>Xóa lọc</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {selectedTag
                ? `Thuộc nhóm: ${selectedTag.group?.name || 'Không xác định'}`
                : selectedGroup
                ? `Lọc theo nhóm công việc`
                : viewMode === 'calendar'
                ? 'Theo dõi và quản lý tiến độ công việc theo lịch tháng và tuần'
                : 'Quản lý tiến độ, ghi chú block và theo dõi thời gian realtime'}
            </p>
          </div>
        </div>

        {/* Live Active Timer Widget & Nút Thêm công việc */}
        <div className="flex items-center space-x-3">
          <ActiveTimerWidget
            activeTimer={activeTimer}
            onStopTimer={onStopTimer}
            onSelectTask={onSelectTask}
          />

          <button
            onClick={onOpenCreateTaskModal}
            className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm hover:shadow transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm công việc</span>
          </button>
        </div>
      </div>

      {/* Hàng 2: Bộ chuyển đổi View + Thanh tìm kiếm + Bộ lọc trạng thái */}
      <div className="flex items-center justify-between pt-1">
        {/* Bộ chuyển đổi View: List, Kanban, Calendar */}
        <div className="flex items-center p-1 bg-slate-100 rounded-lg space-x-1">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              viewMode === 'list'
                ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Danh sách</span>
          </button>

          <button
            onClick={() => setViewMode('kanban')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              viewMode === 'kanban'
                ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" />
            <span>Bảng Kanban</span>
          </button>

          <button
            onClick={() => setViewMode('calendar')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              viewMode === 'calendar'
                ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Lịch biểu</span>
          </button>
        </div>

        {/* Thanh tìm kiếm & Bộ lọc trạng thái */}
        <div className="flex items-center space-x-3">
          {/* Thanh tìm kiếm */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tiêu đề..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg w-56 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Status */}
          <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 p-1 rounded-lg">
            <Filter className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-1" />
            {(['all', 'todo', 'in_progress', 'done'] as const).map((st) => {
              const labels = {
                all: 'Tất cả',
                todo: 'Chờ làm',
                in_progress: 'Đang làm',
                done: 'Xong',
              };
              return (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2 py-1 rounded text-xs transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {labels[st]}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
};
