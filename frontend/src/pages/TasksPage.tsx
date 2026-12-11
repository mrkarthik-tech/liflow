import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  CheckCircle2,
  Trash2,
  Copy,
  Columns3,
  List,
  Search,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { Task } from '@/types';

const VIEWS = [
  { key: 'all', label: 'All' },
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'completed', label: 'Completed' },
];

const KANBAN_COLS = ['Pending', 'In Progress', 'Overdue', 'Completed'] as const;

export function TasksPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [view, setView] = useState(searchParams.get('view') || 'all');
  const [layout, setLayout] = useState<'list' | 'kanban'>('list');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Work');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState('');
  const [duration, setDuration] = useState(30);

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ['tasks', view, categoryFilter, priorityFilter, search],
    queryFn: () => {
      const params = new URLSearchParams();
      if (view !== 'all') params.set('view', view);
      if (categoryFilter) params.set('category', categoryFilter);
      if (priorityFilter) params.set('priority', priorityFilter);
      if (search) params.set('search', search);
      return apiRequest(`/tasks?${params.toString()}`);
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          category,
          priority,
          due_date: dueDate ? new Date(dueDate).toISOString() : null,
          estimated_duration_min: duration,
        }),
      }),
    onSuccess: () => {
      setTitle('');
      setDescription('');
      setDueDate('');
      setShowCreate(false);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const completeMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/tasks/${id}/complete`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiRequest(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/tasks/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/tasks/${id}/duplicate`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const bulkMutation = useMutation({
    mutationFn: (action: 'complete' | 'delete') =>
      apiRequest('/tasks/bulk', {
        method: 'POST',
        body: JSON.stringify({ task_ids: selectedIds, action }),
      }),
    onSuccess: () => {
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const priorityBadge = (p: string) => {
    if (p === 'Critical') return 'bg-rose-500/20 text-rose-300';
    if (p === 'High') return 'bg-[#E5C6F6]/20 text-[#E5C6F6]';
    if (p === 'Medium') return 'bg-[#C6D8F6]/20 text-[#C6D8F6]';
    return 'bg-white/[0.08] text-zinc-400';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Tasks</h1>
          <p className="text-xs text-zinc-400">Manage priorities, deadlines, recurring work, and Kanban boards.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLayout(layout === 'list' ? 'kanban' : 'list')}
            className="pill-btn px-4 py-2 bg-[#18181C] border border-white/[0.08] text-xs"
          >
            {layout === 'list' ? <Columns3 className="w-4 h-4" /> : <List className="w-4 h-4" />}
            <span>{layout === 'list' ? 'Kanban Board' : 'List View'}</span>
          </button>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="pill-btn px-4 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Create Task Drawer */}
      {showCreate && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (title.trim()) createMutation.mutate();
          }}
          className="bento-card p-6 space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title..."
              className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm text-white"
            />
            <input
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm text-white"
            />
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description or notes..."
            rows={2}
            className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm text-white"
          />
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex flex-wrap gap-2">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-[#111114] border border-white/[0.08] rounded-full px-3 py-1.5 text-xs">
                {['Work', 'Study', 'Projects', 'Personal', 'Meetings', 'Health', 'Finance', 'Other'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} className="bg-[#111114] border border-white/[0.08] rounded-full px-3 py-1.5 text-xs">
                {['Critical', 'High', 'Medium', 'Low'].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-24 bg-[#111114] border border-white/[0.08] rounded-full px-3 py-1.5 text-xs"
                title="Estimated minutes"
              />
            </div>
            <button type="submit" disabled={createMutation.isPending} className="pill-btn px-5 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold">
              {createMutation.isPending ? 'Creating...' : 'Save Task'}
            </button>
          </div>
        </form>
      )}

      {/* Filters & Views Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              className={`pill-btn px-3.5 py-1.5 text-xs ${
                view === v.key ? 'bg-[#E5C6F6] text-[#141417] font-semibold' : 'bg-[#18181C] text-zinc-400 hover:text-white'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter tasks..."
              className="bg-[#18181C] border border-white/[0.06] rounded-full pl-8 pr-3 py-1.5 text-xs text-white"
            />
          </div>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="bg-[#18181C] border border-white/[0.06] rounded-full px-3 py-1.5 text-xs text-zinc-300">
            <option value="">All Categories</option>
            {['Work', 'Study', 'Projects', 'Personal', 'Meetings', 'Health', 'Finance', 'Other'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="bg-[#18181C] border border-white/[0.06] rounded-full px-3 py-1.5 text-xs text-zinc-300">
            <option value="">All Priorities</option>
            {['Critical', 'High', 'Medium', 'Low'].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedIds.length > 0 && (
        <div className="bento-card px-4 py-2.5 flex items-center justify-between bg-[#E5C6F6]/10 border-[#E5C6F6]/30">
          <span className="text-xs font-medium">{selectedIds.length} task(s) selected</span>
          <div className="flex gap-2">
            <button onClick={() => bulkMutation.mutate('complete')} className="pill-btn px-3 py-1 bg-[#E5C6F6] text-[#141417] text-xs font-semibold">
              Complete Selected
            </button>
            <button onClick={() => bulkMutation.mutate('delete')} className="pill-btn px-3 py-1 bg-rose-500/20 text-rose-300 text-xs">
              Delete Selected
            </button>
          </div>
        </div>
      )}

      {/* Task List or Kanban */}
      {isLoading ? (
        <div className="bento-card p-8 text-center text-xs text-zinc-400">Loading tasks...</div>
      ) : layout === 'list' ? (
        <div className="space-y-2.5">
          {tasks.length === 0 ? (
            <div className="bento-card p-10 text-center text-sm text-zinc-400">No tasks match your filters.</div>
          ) : (
            tasks.map((t) => (
              <div key={t.id} className="bento-card-hover p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(t.id)}
                    onChange={() => toggleSelect(t.id)}
                    className="rounded accent-[#E5C6F6]"
                  />
                  <button
                    onClick={() => completeMutation.mutate(t.id)}
                    className={`shrink-0 ${t.status === 'Completed' ? 'text-[#E5C6F6]' : 'text-zinc-500 hover:text-white'}`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/tasks/${t.id}`}
                        className={`text-sm font-semibold truncate hover:text-[#E5C6F6] ${
                          t.status === 'Completed' ? 'line-through text-zinc-500' : 'text-white'
                        }`}
                      >
                        {t.title}
                      </Link>
                      {t.is_demo && <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.08] text-zinc-400">DEMO</span>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-zinc-400">
                      <span className={`px-2 py-0.5 rounded-full font-medium ${priorityBadge(t.priority)}`}>{t.priority}</span>
                      <span>{t.category}</span>
                      <span>• {t.status}</span>
                      {t.due_date && <span>• Due {new Date(t.due_date).toLocaleDateString()}</span>}
                    </div>
                    {t.priority_explanation && t.status !== 'Completed' && (
                      <p className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#E5C6F6]" />
                        {t.priority_explanation}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => duplicateMutation.mutate(t.id)} className="p-2 rounded-full hover:bg-white/[0.06] text-zinc-400 hover:text-white" title="Duplicate">
                    <Copy className="w-4 h-4" />
                  </button>
                  <button onClick={() => deleteMutation.mutate(t.id)} className="p-2 rounded-full hover:bg-rose-500/15 text-zinc-400 hover:text-rose-400" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {KANBAN_COLS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            return (
              <div
                key={col}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const id = Number(e.dataTransfer.getData('text/plain'));
                  if (id) statusMutation.mutate({ id, status: col });
                }}
                className="bento-card p-4 space-y-3 min-h-[320px]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">{col}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-white/[0.06] text-zinc-400">{colTasks.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', String(t.id))}
                      className="p-3.5 rounded-2xl bg-[#111114] border border-white/[0.05] cursor-grab space-y-1.5"
                    >
                      <Link to={`/tasks/${t.id}`} className="text-xs font-semibold text-white hover:text-[#E5C6F6] block">
                        {t.title}
                      </Link>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={`px-2 py-0.5 rounded-full ${priorityBadge(t.priority)}`}>{t.priority}</span>
                        <span className="text-zinc-500">{t.category}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
