import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { WorkspaceHeader } from './components/WorkspaceHeader';
import { TaskList } from './components/TaskList';
import { TaskKanban } from './components/TaskKanban';
import { TaskCalendar } from './components/TaskCalendar';
import { TaskDrawer } from './components/TaskDrawer';
import { CreateTaskModal } from './components/CreateTaskModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { AiChatHub } from './components/AiChatHub';
import { FloatingTimerBar } from './components/FloatingTimerBar';
import { AuthModal } from './components/AuthModal';
import { AuthScreen } from './components/AuthScreen';
import { Sparkles } from 'lucide-react';
import {
  Group,
  Tag,
  Task,
  ViewMode,
  NavTab,
  TaskStatus,
  ActiveTimerData,
  User,
} from './types';
import { api } from './services/api';

export function App() {
  // Authentication states
  const [user, setUser] = useState<User | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  // Navigation & Selection states
  const [activeNavTab, setActiveNavTab] = useState<NavTab>('all_tasks');
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [selectedTagId, setSelectedTagId] = useState<number | null>(null);

  // View mode: 'list' | 'kanban' | 'calendar' (Bảo toàn State bộ lọc khi chuyển đổi)
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  // Filter & Search states (Giữ nguyên khi chuyển qua lại giữa các view)
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');

  // Data states
  const [groups, setGroups] = useState<Group[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTimer, setActiveTimer] = useState<ActiveTimerData | null>(null);

  // Live Timer Counter (nhảy từng giây trên toàn ứng dụng)
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Drawer & Modal states
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createModalInitialStatus, setCreateModalInitialStatus] = useState<TaskStatus>('todo');

  // Delete confirmation modal states
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [isDeletingTask, setIsDeletingTask] = useState(false);

  // Server health state
  const [serverOnline, setServerOnline] = useState(true);

  // 1. Tải danh sách Groups (kèm Tags con) từ Backend
  const loadGroups = useCallback(async () => {
    try {
      const data = await api.getGroups();
      setGroups(data);
      setServerOnline(true);
    } catch (err) {
      console.error('Lỗi khi tải Groups:', err);
      setServerOnline(false);
    }
  }, []);

  // 2. Tải danh sách Tasks (áp dụng bộ lọc tag, group, status, search)
  const loadTasks = useCallback(async () => {
    try {
      const data = await api.getTasks({
        status: statusFilter === 'all' ? undefined : statusFilter,
        tag_id: selectedTagId ?? undefined,
        group_id: selectedGroupId ?? undefined,
        search: searchQuery.trim() || undefined,
      });
      setTasks(data);
      setServerOnline(true);
    } catch (err) {
      console.error('Lỗi khi tải Tasks:', err);
      setServerOnline(false);
    }
  }, [statusFilter, selectedTagId, selectedGroupId, searchQuery]);

  // 3. Tải thông tin bộ đếm giờ đang hoạt động (Active Timer)
  const loadActiveTimer = useCallback(async () => {
    try {
      const timer = await api.getActiveTimer();
      setActiveTimer(timer);
      if (timer) {
        setElapsedSeconds(timer.current_elapsed_seconds || 0);
      } else {
        setElapsedSeconds(0);
      }
    } catch (err) {
      console.error('Lỗi khi tải Active Timer:', err);
    }
  }, []);

  // Timer Tick: Khi có activeTimer, tính elapsedSeconds chính xác theo chênh lệch thời gian thực
  useEffect(() => {
    if (!activeTimer) {
      setElapsedSeconds(0);
      return;
    }

    const calcElapsed = () => {
      const startMs = new Date(activeTimer.start_time).getTime();
      const nowMs = Date.now();
      return Math.max(0, Math.floor((nowMs - startMs) / 1000));
    };

    setElapsedSeconds(calcElapsed());

    const interval = setInterval(() => {
      setElapsedSeconds(calcElapsed());
    }, 1000);

    return () => clearInterval(interval);
  }, [activeTimer]);

  // Khởi động load dữ liệu
  // 0. Kiểm tra phiên đăng nhập hiện tại từ Cookie HTTP-Only
  const checkAuth = useCallback(async () => {
    try {
      const currentUser = await api.auth.getMe();
      setUser(currentUser);
    } catch {
      setUser(null);
    } finally {
      setIsCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const handleAuthSuccess = (loggedUser: User) => {
    setUser(loggedUser);
    setSelectedGroupId(null);
    setSelectedTagId(null);
    setSelectedTaskId(null);
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
    } catch (err) {
      console.error('Lỗi khi đăng xuất:', err);
    } finally {
      setUser(null);
      setSelectedGroupId(null);
      setSelectedTagId(null);
      setSelectedTaskId(null);
      setGroups([]);
      setTasks([]);
      setActiveTimer(null);
    }
  };

  // Nạp dữ liệu tự động khi có user hoặc khi bộ lọc tìm kiếm/tag/nhóm thay đổi
  useEffect(() => {
    if (user?.id) {
      loadGroups();
      loadActiveTimer();
      loadTasks();
    }
  }, [user?.id, loadGroups, loadActiveTimer, loadTasks]);

  // Lấy danh sách phẳng tất cả Tags
  const allTags = groups.flatMap((g) => g.tags || []);

  // Nhóm hoặc Tag đang được chọn
  const selectedGroup = groups.find((g) => g.id === selectedGroupId) || null;
  const selectedTag = allTags.find((t) => t.id === selectedTagId) || null;

  // Handlers
  const handleClearFilters = () => {
    setSelectedTagId(null);
    setSelectedGroupId(null);
    setSearchQuery('');
    setStatusFilter('all');
  };

  const handleCreateGroup = async (name: string, color: string) => {
    try {
      await api.createGroup(name, color);
      await loadGroups();
    } catch (err) {
      console.error('Lỗi khi tạo nhóm:', err);
    }
  };

  const handleCreateTag = async (name: string, color: string, groupId: number) => {
    try {
      await api.createTag(name, color, groupId);
      await loadGroups();
    } catch (err) {
      console.error('Lỗi khi tạo tag:', err);
    }
  };

  const handleCreateTask = async (data: {
    title: string;
    tag_id?: number | null;
    status?: TaskStatus;
  }) => {
    try {
      const newTask = await api.createTask(data);
      await loadTasks();
      await loadGroups();
      setSelectedTaskId(newTask.id);
    } catch (err) {
      console.error('Lỗi khi tạo task:', err);
    }
  };

  const handleQuickAddTask = async (title: string, tagId: number | null) => {
    try {
      const newTask = await api.createTask({
        title,
        tag_id: tagId || selectedTagId || null,
        status: 'todo',
      });
      await loadTasks();
      await loadGroups();
      setSelectedTaskId(newTask.id);
    } catch (err) {
      console.error('Lỗi thêm nhanh task:', err);
    }
  };

  const handleRequestDeleteTask = (task: Task, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setTaskToDelete(task);
  };

  const handleConfirmDeleteTask = async () => {
    if (!taskToDelete) return;
    setIsDeletingTask(true);
    try {
      await api.deleteTask(taskToDelete.id);
      if (selectedTaskId === taskToDelete.id) {
        setSelectedTaskId(null);
      }
      if (activeTimer?.task_id === taskToDelete.id) {
        setActiveTimer(null);
        setElapsedSeconds(0);
      }
      await loadTasks();
      await loadGroups();
      await loadActiveTimer();
      setTaskToDelete(null);
    } catch (err) {
      console.error('Lỗi khi xóa task:', err);
    } finally {
      setIsDeletingTask(false);
    }
  };

  const handleToggleTaskStatus = async (task: Task, e: React.MouseEvent) => {
    e.stopPropagation();
    const newStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done';
    try {
      await api.updateTask(task.id, { status: newStatus });
      await loadTasks();
    } catch (err) {
      console.error('Lỗi cập nhật status:', err);
    }
  };

  const handleUpdateTaskStatus = async (taskId: number, newStatus: TaskStatus) => {
    try {
      await api.updateTask(taskId, { status: newStatus });
      await loadTasks();
    } catch (err) {
      console.error('Lỗi cập nhật status:', err);
    }
  };

  // -----------------------------------------------------------------
  // Live Time Tracking Controllers: Start & Stop/Pause
  // -----------------------------------------------------------------
  const handleStartTimer = async (taskId: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await api.startTimer(taskId);
      // Cập nhật ngay lập tức activeTimer và thời gian bắt đầu
      setActiveTimer({
        time_log_id: res.time_log.id,
        task_id: taskId,
        start_time: res.time_log.start_time,
        current_elapsed_seconds: 0,
        task: res.task,
      });
      setElapsedSeconds(0);
      // Reload danh sách tasks để cập nhật trạng thái các task bị auto-pause
      await loadTasks();
    } catch (err) {
      console.error('Lỗi khi bắt đầu timer:', err);
    }
  };

  const handleStopTimer = async (taskId: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await api.stopTimer(taskId);
      // Tắt bộ đếm
      setActiveTimer(null);
      setElapsedSeconds(0);
      // Reload danh sách tasks để cập nhật total_time_spent
      await loadTasks();
    } catch (err) {
      console.error('Lỗi khi dừng timer:', err);
    }
  };

  // -----------------------------------------------------------------
  // Điều hướng đồng bộ giữa Sidebar và WorkspaceHeader View Switcher
  // -----------------------------------------------------------------
  const handleNavTabChange = (tab: NavTab) => {
    setActiveNavTab(tab);
    if (tab === 'calendar') {
      setViewMode('calendar');
    } else if (tab === 'all_tasks') {
      if (viewMode === 'calendar') {
        setViewMode('list');
      }
    }
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    if (mode === 'calendar') {
      setActiveNavTab('calendar');
    } else {
      if (activeNavTab === 'calendar') {
        setActiveNavTab('all_tasks');
      }
    }
  };

  // 1. Màn hình chờ khi đang kiểm tra session cookie
  if (isCheckingAuth) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950 text-white font-sans">
        <div className="flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-xl shadow-indigo-500/30 animate-pulse mb-4">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <p className="text-sm font-semibold tracking-wide text-slate-200">Đang khởi tạo TaskFlow AI...</p>
          <p className="text-xs text-slate-500 mt-1">Đang kiểm tra phiên xác thực người dùng</p>
        </div>
      </div>
    );
  }

  // 2. Chế độ Bắt buộc Đăng nhập (Phương án 1 - Strict Auth): Chưa đăng nhập thì hiển thị AuthScreen
  if (!user) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100 font-sans relative">
      {/* ============================================================= */}
      {/* CỘT 1: SIDEBAR TRÁI                                            */}
      {/* Logo, Menu Navigation, Accordion Tree Nhóm & Tags từ Backend    */}
      {/* ============================================================= */}
      <Sidebar
        groups={groups}
        activeNavTab={activeNavTab}
        setActiveNavTab={handleNavTabChange}
        selectedTagId={selectedTagId}
        setSelectedTagId={setSelectedTagId}
        selectedGroupId={selectedGroupId}
        setSelectedGroupId={setSelectedGroupId}
        onRefreshData={() => {
          loadGroups();
          loadTasks();
        }}
        onCreateGroup={handleCreateGroup}
        onCreateTag={handleCreateTag}
        serverOnline={serverOnline}
        user={user}
        onOpenAuthModal={() => {
          setAuthModalMode('login');
          setIsAuthModalOpen(true);
        }}
        onLogout={handleLogout}
      />

      {/* ============================================================= */}
      {/* CỘT 2: MAIN WORKSPACE                                         */}
      {/* Header bar (View switcher, Search, Filter) + Task Views       */}
      {/* ============================================================= */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 min-w-0">
        {activeNavTab === 'ai_chat' ? (
          <AiChatHub
            groups={groups}
            tags={allTags}
            onOpenTask={(taskId) => {
              handleNavTabChange('all_tasks');
              setSelectedTaskId(taskId);
            }}
          />
        ) : activeNavTab === 'settings' ? (
          <div className="flex-1 flex items-center justify-center p-8 text-center text-slate-500">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-md">
              <h3 className="font-bold text-slate-800 text-base mb-2">Cấu hình Hệ thống</h3>
              <p className="text-xs text-slate-500 mb-4">
                Backend đang kết nối tới PostgreSQL <code>tttn_task_db</code> và Gemini Embedding <code>text-embedding-004</code>.
              </p>
              <div className="text-left text-xs space-y-2 bg-slate-50 p-3 rounded-lg border border-slate-100 font-mono">
                <div>API URL: http://localhost:5000/api</div>
                <div>Status: {serverOnline ? 'Connected ✅' : 'Disconnected ❌'}</div>
                <div>Vector Dimension: 768</div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Header Workspace */}
            <WorkspaceHeader
              viewMode={viewMode}
              setViewMode={handleViewModeChange}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              selectedGroup={selectedGroup}
              selectedTag={selectedTag}
              onClearFilters={handleClearFilters}
              onOpenCreateTaskModal={() => {
                setCreateModalInitialStatus('todo');
                setIsCreateModalOpen(true);
              }}
              activeTimer={activeTimer}
              onStopTimer={handleStopTimer}
              onSelectTask={(id) => setSelectedTaskId(id)}
              taskCount={tasks.length}
            />

            {/* 1. Chế độ Danh sách (List View) */}
            {viewMode === 'list' && (
              <TaskList
                tasks={tasks}
                tags={allTags}
                defaultTagId={selectedTagId}
                activeTimer={activeTimer}
                elapsedSeconds={elapsedSeconds}
                selectedTaskId={selectedTaskId}
                onSelectTask={(id) => setSelectedTaskId(id)}
                onToggleTaskStatus={handleToggleTaskStatus}
                onStartTimer={handleStartTimer}
                onStopTimer={handleStopTimer}
                onQuickAddTask={handleQuickAddTask}
                onDeleteTask={handleRequestDeleteTask}
              />
            )}

            {/* 2. Chế độ Bảng Kanban (Kanban View) */}
            {viewMode === 'kanban' && (
              <TaskKanban
                tasks={tasks}
                activeTimer={activeTimer}
                elapsedSeconds={elapsedSeconds}
                selectedTaskId={selectedTaskId}
                onSelectTask={(id) => setSelectedTaskId(id)}
                onUpdateTaskStatus={handleUpdateTaskStatus}
                onStartTimer={handleStartTimer}
                onStopTimer={handleStopTimer}
                onOpenCreateModalWithStatus={(st) => {
                  setCreateModalInitialStatus(st);
                  setIsCreateModalOpen(true);
                }}
                onDeleteTask={handleRequestDeleteTask}
              />
            )}

            {/* 3. Chế độ Lịch biểu (Calendar View) */}
            {viewMode === 'calendar' && (
              <TaskCalendar
                tasks={tasks}
                onSelectTask={(id) => setSelectedTaskId(id)}
              />
            )}
          </>
        )}
      </main>

      {/* ============================================================= */}
      {/* CỘT 3: TASK DETAIL SLIDE-OVER DRAWER                          */}
      {/* Panel trượt từ phải sang (Task info, Timer, Note, RAG Sync)   */}
      {/* ============================================================= */}
      <TaskDrawer
        taskId={selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
        tags={allTags}
        groups={groups}
        activeTimer={activeTimer}
        elapsedSeconds={elapsedSeconds}
        onStartTimer={handleStartTimer}
        onStopTimer={handleStopTimer}
        onTaskUpdated={() => {
          loadTasks();
          loadGroups();
          loadActiveTimer();
        }}
        onTaskDeleted={() => {
          loadTasks();
          loadGroups();
        }}
        onRequestDelete={handleRequestDeleteTask}
      />

      {/* ============================================================= */}
      {/* FLOATING MINI-TIMER WIDGET NỔI CỐ ĐỊNH Ở ĐÁY MÀN HÌNH         */}
      {/* Xuất hiện xuyên suốt trên toàn ứng dụng khi có timer đang chạy */}
      {/* ============================================================= */}
      <FloatingTimerBar
        activeTimer={activeTimer}
        elapsedSeconds={elapsedSeconds}
        onPauseTimer={handleStopTimer}
        onOpenTaskDetail={(taskId) => setSelectedTaskId(taskId)}
      />

      {/* Modal tạo task nhanh */}
      <CreateTaskModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        tags={allTags}
        defaultTagId={selectedTagId}
        onCreateTask={handleCreateTask}
      />

      {/* Modal xác nhận xóa task */}
      <DeleteConfirmModal
        isOpen={!!taskToDelete}
        taskTitle={taskToDelete?.title || ''}
        loading={isDeletingTask}
        onConfirm={handleConfirmDeleteTask}
        onClose={() => setTaskToDelete(null)}
      />

      {/* Modal Xác thực tài khoản (Đăng nhập & Đăng ký với JWT Cookie) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        initialMode={authModalMode}
      />
    </div>
  );
}

export default App;
