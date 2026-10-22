import React, { useState } from 'react';
import {
  CheckSquare,
  Calendar,
  Sparkles,
  Settings,
  ChevronDown,
  ChevronRight,
  Folder,
  Tag as TagIcon,
  Plus,
  Layers,
  Activity,
  LogIn,
  LogOut,
  User as UserIcon,
} from 'lucide-react';
import { Group, Tag, NavTab, User } from '../types';

interface SidebarProps {
  groups: Group[];
  activeNavTab: NavTab;
  setActiveNavTab: (tab: NavTab) => void;
  selectedTagId: number | null;
  setSelectedTagId: (tagId: number | null) => void;
  selectedGroupId: number | null;
  setSelectedGroupId: (groupId: number | null) => void;
  onRefreshData: () => void;
  onCreateGroup: (name: string, color: string) => Promise<void>;
  onCreateTag: (name: string, color: string, groupId: number) => Promise<void>;
  serverOnline: boolean;
  user: User | null;
  onOpenAuthModal: () => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  groups,
  activeNavTab,
  setActiveNavTab,
  selectedTagId,
  setSelectedTagId,
  selectedGroupId,
  setSelectedGroupId,
  onCreateGroup,
  onCreateTag,
  serverOnline,
  user,
  onOpenAuthModal,
  onLogout,
}) => {
  // Trạng thái mở/gập các nhóm (Accordion state)
  const [collapsedGroups, setCollapsedGroups] = useState<Record<number, boolean>>({});

  // Trạng thái thêm nhóm / tag nhanh
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupColor, setNewGroupColor] = useState('#4f46e5');

  const [addingTagToGroupId, setAddingTagToGroupId] = useState<number | null>(null);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#10b981');

  const toggleGroup = (groupId: number) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const handleSelectAllTasks = () => {
    setActiveNavTab('all_tasks');
    setSelectedTagId(null);
    setSelectedGroupId(null);
  };

  const handleSelectCalendar = () => {
    setActiveNavTab('calendar');
    setSelectedTagId(null);
    setSelectedGroupId(null);
  };

  const handleSelectGroup = (group: Group, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveNavTab('all_tasks');
    setSelectedGroupId(group.id);
    setSelectedTagId(null);
  };

  const handleSelectTag = (tag: Tag, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveNavTab('all_tasks');
    setSelectedTagId(tag.id);
    setSelectedGroupId(tag.group_id);
  };

  const submitCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    await onCreateGroup(newGroupName.trim(), newGroupColor);
    setNewGroupName('');
    setShowAddGroup(false);
  };

  const submitCreateTag = async (groupId: number, e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    await onCreateTag(newTagName.trim(), newTagColor, groupId);
    setNewTagName('');
    setAddingTagToGroupId(null);
  };

  return (
    <aside className="w-72 bg-white border-r border-slate-200 flex flex-col h-screen select-none shrink-0 shadow-sm">
      {/* 1. Logo & App Title */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-400 flex items-center justify-center text-white shadow-md shadow-indigo-100">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-800 text-base leading-tight tracking-tight">
              TaskFlow <span className="text-indigo-600">AI</span>
            </h1>
            <p className="text-xs text-slate-400 font-medium">Smart Task & RAG Notes</p>
          </div>
        </div>
        <div className="flex items-center space-x-1" title={serverOnline ? 'Backend Online' : 'Backend Offline'}>
          <span className={`w-2 h-2 rounded-full ${serverOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
          <span className="text-[10px] text-slate-400 font-mono">{serverOnline ? '5000' : 'Off'}</span>
        </div>
      </div>

      {/* 2. Main Navigation Menu */}
      <div className="px-3 py-3 border-b border-slate-100">
        <p className="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
          Khám phá
        </p>
        <nav className="space-y-1">
          <button
            onClick={handleSelectAllTasks}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all ${
              activeNavTab === 'all_tasks' && selectedTagId === null && selectedGroupId === null
                ? 'bg-indigo-50 text-indigo-700 shadow-sm font-semibold'
                : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center space-x-2.5">
              <CheckSquare className="w-4 h-4 text-indigo-500" />
              <span>Tất cả công việc</span>
            </div>
          </button>

          <button
            onClick={handleSelectCalendar}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all ${
              activeNavTab === 'calendar'
                ? 'bg-indigo-50 text-indigo-700 shadow-sm font-semibold'
                : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center space-x-2.5">
              <Calendar className="w-4 h-4 text-sky-500" />
              <span>Lịch</span>
            </div>
          </button>

          <button
            onClick={() => setActiveNavTab('ai_chat')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all ${
              activeNavTab === 'ai_chat'
                ? 'bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 shadow-sm font-semibold'
                : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center space-x-2.5">
              <Sparkles className="w-4 h-4 text-purple-600 animate-pulse" />
              <span>AI Chat Hub</span>
            </div>
            <span className="px-1.5 py-0.5 text-[10px] bg-purple-100 text-purple-700 rounded-full font-semibold">
              RAG
            </span>
          </button>

          <button
            onClick={() => setActiveNavTab('settings')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all ${
              activeNavTab === 'settings'
                ? 'bg-indigo-50 text-indigo-700 shadow-sm font-semibold'
                : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center space-x-2.5">
              <Settings className="w-4 h-4 text-slate-500" />
              <span>Cài đặt</span>
            </div>
          </button>
        </nav>
      </div>

      {/* 3. Cây thư mục (Accordion Tree) Nhóm công việc & Tags từ Backend */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        <div className="flex items-center justify-between px-3 mb-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Nhóm & Thư mục
          </span>
          <button
            onClick={() => setShowAddGroup(true)}
            className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
            title="Thêm nhóm mới"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Modal tạo nhóm nhanh */}
        {showAddGroup && (
          <form onSubmit={submitCreateGroup} className="p-2 mb-2 bg-slate-50 rounded-lg border border-slate-200">
            <input
              type="text"
              placeholder="Tên nhóm mới..."
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              autoFocus
              className="w-full text-xs px-2 py-1.5 border border-slate-200 rounded mb-2 focus:outline-none focus:border-indigo-500"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1">
                {['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899'].map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setNewGroupColor(c)}
                    className={`w-4 h-4 rounded-full transition-transform ${
                      newGroupColor === c ? 'scale-125 ring-2 ring-slate-400' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex space-x-1">
                <button
                  type="button"
                  onClick={() => setShowAddGroup(false)}
                  className="text-[11px] px-2 py-1 text-slate-500 hover:bg-slate-200 rounded"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="text-[11px] px-2 py-1 bg-indigo-600 text-white rounded font-medium"
                >
                  Lưu
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Danh sách Groups & Tags Accordion */}
        <div className="space-y-1">
          {groups.length === 0 ? (
            <p className="text-xs text-slate-400 italic px-3 py-2">Chưa có nhóm nào</p>
          ) : (
            groups.map((group) => {
              const isCollapsed = collapsedGroups[group.id];
              const isGroupActive = selectedGroupId === group.id && selectedTagId === null;
              const tags = group.tags || [];

              return (
                <div key={group.id} className="group/item">
                  {/* Nhóm Header (Accordion Toggle & Filter) */}
                  <div
                    onClick={() => toggleGroup(group.id)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      isGroupActive
                        ? 'bg-indigo-50 text-indigo-700 font-semibold'
                        : 'text-slate-700 hover:bg-slate-100/70'
                    }`}
                  >
                    <div className="flex items-center space-x-2 truncate">
                      <button
                        type="button"
                        className="p-0.5 text-slate-400 hover:text-slate-600 rounded"
                      >
                        {isCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                        style={{ backgroundColor: group.color || '#4f46e5' }}
                      />
                      <span
                        onClick={(e) => handleSelectGroup(group, e)}
                        className="truncate hover:underline"
                        title={group.name}
                      >
                        {group.name}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0">
                      <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded-full font-mono">
                        {tags.length}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setAddingTagToGroupId(group.id);
                        }}
                        className="opacity-0 group-hover/item:opacity-100 p-0.5 text-slate-400 hover:text-indigo-600 rounded transition"
                        title="Thêm tag vào nhóm này"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Danh sách Tags con bên trong Nhóm này */}
                  {!isCollapsed && (
                    <div className="pl-6 pr-1 py-0.5 space-y-0.5">
                      {/* Form thêm tag nhanh */}
                      {addingTagToGroupId === group.id && (
                        <form
                          onSubmit={(e) => submitCreateTag(group.id, e)}
                          className="p-2 my-1 bg-slate-50 rounded border border-slate-200"
                        >
                          <input
                            type="text"
                            placeholder="Tên tag..."
                            value={newTagName}
                            onChange={(e) => setNewTagName(e.target.value)}
                            autoFocus
                            className="w-full text-xs px-2 py-1 border border-slate-200 rounded mb-1.5 focus:outline-none focus:border-indigo-500"
                          />
                          <div className="flex items-center justify-between">
                            <div className="flex space-x-1">
                              {['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'].map(
                                (c) => (
                                  <button
                                    type="button"
                                    key={c}
                                    onClick={() => setNewTagColor(c)}
                                    className={`w-3.5 h-3.5 rounded-full ${
                                      newTagColor === c ? 'ring-2 ring-slate-400' : ''
                                    }`}
                                    style={{ backgroundColor: c }}
                                  />
                                )
                              )}
                            </div>
                            <div className="flex space-x-1">
                              <button
                                type="button"
                                onClick={() => setAddingTagToGroupId(null)}
                                className="text-[10px] px-1.5 py-0.5 text-slate-500 hover:bg-slate-200 rounded"
                              >
                                Hủy
                              </button>
                              <button
                                type="submit"
                                className="text-[10px] px-2 py-0.5 bg-indigo-600 text-white rounded font-medium"
                              >
                                Lưu
                              </button>
                            </div>
                          </div>
                        </form>
                      )}

                      {tags.length === 0 && addingTagToGroupId !== group.id ? (
                        <p className="text-[11px] text-slate-400 italic py-1">Chưa có tag nào</p>
                      ) : (
                        tags.map((tag) => {
                          const isTagActive = selectedTagId === tag.id;
                          return (
                            <button
                              key={tag.id}
                              onClick={(e) => handleSelectTag(tag, e)}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                                isTagActive
                                  ? 'bg-indigo-100/70 text-indigo-900 font-semibold shadow-xs'
                                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              <div className="flex items-center space-x-2 truncate">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: tag.color || '#6366f1' }}
                                />
                                <span className="truncate">{tag.name}</span>
                              </div>
                              {tag._count?.tasks !== undefined && (
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {tag._count.tasks}
                                </span>
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 3.5. Phần Tài khoản Người dùng (User Authentication Section) */}
      <div className="p-3 border-t border-slate-100 bg-white">
        {user ? (
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition">
            <div className="flex items-center space-x-2.5 min-w-0">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-800 truncate leading-tight">
                  {user.name}
                </p>
                <p className="text-[10px] text-slate-400 truncate font-mono mt-0.5">
                  {user.email}
                </p>
              </div>
            </div>
            <button
              onClick={onLogout}
              title="Đăng xuất tài khoản"
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition shrink-0 ml-1"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={onOpenAuthModal}
            className="w-full flex items-center justify-center space-x-2 py-2 px-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl text-xs font-semibold shadow-xs hover:shadow-indigo-500/20 active:scale-[0.99] transition"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Đăng nhập / Đăng ký</span>
          </button>
        )}
      </div>

      {/* 4. Footer Sidebar */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center space-x-1.5">
          <Activity className="w-3.5 h-3.5 text-slate-400" />
          <span>PostgreSQL + Prisma</span>
        </div>
        <span className="text-[11px] font-mono">v1.0.0</span>
      </div>
    </aside>
  );
};
