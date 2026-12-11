import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Trash2 } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { Task } from '@/types';

export function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: task, isLoading } = useQuery<Task>({
    queryKey: ['task', id],
    queryFn: () => apiRequest(`/tasks/${id}`),
  });

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [status, setStatus] = useState('Pending');
  const [category, setCategory] = useState('Work');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || '');
      setPriority(task.priority);
      setStatus(task.status);
      setCategory(task.category);
    }
  }, [task]);

  const updateMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/tasks/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title, description, priority, status, category }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', id] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiRequest(`/tasks/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      navigate('/tasks');
    },
  });

  if (isLoading) return <div className="bento-card p-8 text-sm text-zinc-400">Loading task...</div>;
  if (!task) return <div className="bento-card p-8 text-sm text-rose-400">Task not found.</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <button onClick={() => navigate('/tasks')} className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to My Tasks
      </button>

      <div className="bento-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-xs px-3 py-1 rounded-full bg-[#E5C6F6]/15 text-[#E5C6F6] font-medium">Source: {task.source}</span>
          <button onClick={() => deleteMutation.mutate()} className="text-xs text-rose-400 hover:underline flex items-center gap-1">
            <Trash2 className="w-3.5 h-3.5" /> Delete Task
          </button>
        </div>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-3 text-lg font-semibold text-white"
        />

        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add detailed notes..."
          className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-3 text-sm text-white"
        />

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-3 py-2 text-sm">
              {['Inbox', 'Pending', 'In Progress', 'Completed', 'Overdue', 'Deferred', 'Cancelled'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-3 py-2 text-sm">
              {['Critical', 'High', 'Medium', 'Low'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-3 py-2 text-sm">
              {['Work', 'Study', 'Projects', 'Personal', 'Meetings', 'Health', 'Finance', 'Other'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {task.priority_explanation && (
          <div className="p-3.5 rounded-2xl bg-[#111114] text-xs text-zinc-400">
            <span className="text-[#E5C6F6] font-semibold">AI Priority Note:</span> {task.priority_explanation}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            onClick={() => updateMutation.mutate()}
            disabled={updateMutation.isPending}
            className="pill-btn px-6 py-2.5 bg-[#E5C6F6] text-[#141417] text-sm font-semibold"
          >
            <CheckCircle2 className="w-4 h-4" />
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
