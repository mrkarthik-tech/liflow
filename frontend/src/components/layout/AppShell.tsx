import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckSquare,
  Mic,
  Calendar,
  HeartPulse,
  Flame,
  BarChart3,
  Settings,
  Search,
  Plus,
  Sparkles,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/ai-inbox', label: 'AI Inbox', icon: Mic },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/wellness', label: 'Wellness', icon: HeartPulse },
  { to: '/habits', label: 'Habits', icon: Flame },
  { to: '/insights', label: 'Insights', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [collapsed, setCollapsed] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickMode, setQuickMode] = useState<'task' | 'voice'>('task');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState('Medium');
  const [quickCategory, setQuickCategory] = useState('Work');
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleQuickCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    setSubmitting(true);
    try {
      if (quickMode === 'task') {
        await apiRequest('/tasks', {
          method: 'POST',
          body: JSON.stringify({
            title: quickTitle.trim(),
            priority: quickPriority,
            category: quickCategory,
          }),
        });
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        queryClient.invalidateQueries({ queryKey: ['tasks'] });
      } else {
        await apiRequest('/voice/transcripts', {
          method: 'POST',
          body: JSON.stringify({ raw_text: quickTitle.trim(), source: 'manual' }),
        });
        queryClient.invalidateQueries({ queryKey: ['inbox'] });
        navigate('/ai-inbox');
      }
      setQuickTitle('');
      setQuickOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/tasks?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const activeNav = NAV_ITEMS.find((n) => location.pathname.startsWith(n.to)) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#0D0D0F] text-[#F5F5F7] flex">
      {/* Collapsible Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-white/[0.06] bg-[#111114] transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-60'
        } p-4 shrink-0`}
      >
        <div className="flex items-center justify-between mb-6 px-1">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-10 h-10 rounded-full bg-[#E5C6F6] text-[#141417] flex items-center justify-center font-bold text-lg shadow-sm">
              ✳
            </div>
            {!collapsed && (
              <span className="font-bold tracking-tight text-lg text-white">LIFLOW</span>
            )}
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/[0.06]"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#E5C6F6] text-[#141417] shadow-sm'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-white/[0.06] space-y-2">
          <button
            onClick={() => navigate('/assistant')}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium bg-[#C6D8F6]/15 text-[#C6D8F6] hover:bg-[#C6D8F6]/25 transition-all"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            {!collapsed && <span>AI Assistant</span>}
          </button>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium text-zinc-400 hover:text-rose-400 hover:bg-white/[0.04] transition-all"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Pill Header (Inspired by reference UI) */}
        <header className="sticky top-0 z-30 bg-[#0D0D0F]/85 backdrop-blur-xl border-b border-white/[0.05] px-4 lg:px-7 py-3.5">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
            {/* Left Pill Cluster */}
            <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
              <button
                onClick={() => navigate('/dashboard')}
                className="lg:hidden w-9 h-9 rounded-full bg-[#E5C6F6] text-[#141417] flex items-center justify-center font-bold shrink-0"
              >
                ✳
              </button>
              <div className="px-4 py-1.5 rounded-full bg-[#E5C6F6] text-[#141417] text-xs font-bold uppercase tracking-wider flex items-center gap-2 shrink-0">
                <activeNav.icon className="w-3.5 h-3.5" />
                <span>{activeNav.label}</span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5">
                {NAV_ITEMS.slice(1, 5).map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname.startsWith(item.to);
                  return (
                    <button
                      key={item.to}
                      onClick={() => navigate(item.to)}
                      title={item.label}
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                        active
                          ? 'bg-[#C6D8F6] text-[#141417]'
                          : 'bg-[#18181C] text-zinc-300 hover:bg-[#23232A] hover:text-white border border-white/[0.06]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Action Cluster */}
            <div className="flex items-center gap-2.5 shrink-0">
              <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks..."
                  className="bg-[#18181C] border border-white/[0.06] rounded-full pl-9 pr-4 py-1.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E5C6F6]/60 w-44 lg:w-56"
                />
              </form>

              <button
                onClick={() => setQuickOpen(true)}
                className="pill-btn bg-[#E5C6F6] text-[#141417] px-3.5 py-1.5 text-xs font-semibold hover:opacity-90"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quick Capture</span>
              </button>

              <button
                onClick={() => navigate('/assistant')}
                title="AI Assistant"
                className="w-9 h-9 rounded-full bg-[#18181C] border border-white/[0.06] flex items-center justify-center text-[#C6D8F6] hover:bg-[#23232A]"
              >
                <Sparkles className="w-4 h-4" />
              </button>

              <button
                onClick={() => navigate('/notifications')}
                title="Notifications"
                className="w-9 h-9 rounded-full bg-[#18181C] border border-white/[0.06] flex items-center justify-center text-zinc-300 hover:text-white hover:bg-[#23232A]"
              >
                <Bell className="w-4 h-4" />
              </button>

              <button
                onClick={() => navigate('/settings/profile')}
                title={user?.full_name || 'Profile'}
                className="w-9 h-9 rounded-full bg-[#C6D8F6] text-[#141417] font-bold text-xs flex items-center justify-center"
              >
                {user?.full_name?.slice(0, 2).toUpperCase() || 'LF'}
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 lg:px-7 py-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Floating Quick-Capture Button */}
      <button
        onClick={() => setQuickOpen(true)}
        className="lg:hidden fixed right-5 bottom-20 z-40 w-13 h-13 p-3.5 rounded-full bg-[#E5C6F6] text-[#141417] shadow-lg shadow-black/50 flex items-center justify-center"
        aria-label="Quick capture"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#121215]/95 backdrop-blur-xl border-t border-white/[0.06] flex justify-around py-2 px-2">
        {[NAV_ITEMS[0], NAV_ITEMS[1], NAV_ITEMS[2], NAV_ITEMS[3], NAV_ITEMS[4]].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl text-[11px] font-medium ${
                  isActive ? 'text-[#E5C6F6]' : 'text-zinc-400'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label.split(' ')[0]}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Quick Capture Modal */}
      {quickOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bento-card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Quick Capture</h3>
              <button onClick={() => setQuickOpen(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setQuickMode('task')}
                className={`pill-btn px-4 py-1.5 text-xs ${
                  quickMode === 'task' ? 'bg-[#E5C6F6] text-[#141417]' : 'bg-white/[0.06] text-zinc-300'
                }`}
              >
                New Task
              </button>
              <button
                type="button"
                onClick={() => setQuickMode('voice')}
                className={`pill-btn px-4 py-1.5 text-xs ${
                  quickMode === 'voice' ? 'bg-[#C6D8F6] text-[#141417]' : 'bg-white/[0.06] text-zinc-300'
                }`}
              >
                Natural-Language / Voice Note
              </button>
            </div>
            <form onSubmit={handleQuickCapture} className="space-y-4">
              {quickMode === 'task' ? (
                <>
                  <input
                    autoFocus
                    type="text"
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="What needs to be done?"
                    className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#E5C6F6]"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={quickPriority}
                      onChange={(e) => setQuickPriority(e.target.value)}
                      className="bg-[#111114] border border-white/[0.08] rounded-2xl px-3 py-2.5 text-sm text-white"
                    >
                      <option>Critical</option>
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </select>
                    <select
                      value={quickCategory}
                      onChange={(e) => setQuickCategory(e.target.value)}
                      className="bg-[#111114] border border-white/[0.08] rounded-2xl px-3 py-2.5 text-sm text-white"
                    >
                      <option>Work</option>
                      <option>Study</option>
                      <option>Projects</option>
                      <option>Personal</option>
                      <option>Health</option>
                      <option>Finance</option>
                    </select>
                  </div>
                </>
              ) : (
                <textarea
                  autoFocus
                  rows={3}
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder='e.g. "Tomorrow at 1:30 PM I have a meeting with the client. I also need to finish the project report before that."'
                  className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#C6D8F6]"
                />
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setQuickOpen(false)}
                  className="pill-btn px-4 py-2 text-sm bg-white/[0.06] text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="pill-btn px-5 py-2 text-sm bg-[#E5C6F6] text-[#141417] font-semibold"
                >
                  {submitting ? 'Saving...' : quickMode === 'task' ? 'Add Task' : 'Extract to AI Inbox'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
