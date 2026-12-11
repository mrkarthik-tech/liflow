import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Sparkles, Send, Check, X } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, AreaChart, Area } from 'recharts';
import { apiRequest } from '@/lib/api';

interface AssistantMsg {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  pending_action_json?: {
    action_id: string;
    action_type: string;
    summary: string;
  } | null;
}

export function AssistantPage() {
  const queryClient = useQueryClient();
  const [input, setInput] = useState('');

  const { data: messages = [] } = useQuery<AssistantMsg[]>({
    queryKey: ['assistant-history'],
    queryFn: () => apiRequest('/intelligence/assistant/history'),
  });

  const chatMutation = useMutation({
    mutationFn: (message: string) =>
      apiRequest('/intelligence/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({ message }),
      }),
    onSuccess: () => {
      setInput('');
      queryClient.invalidateQueries({ queryKey: ['assistant-history'] });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: ({ message_id, approve }: { message_id: number; approve: boolean }) =>
      apiRequest('/intelligence/assistant/confirm', {
        method: 'POST',
        body: JSON.stringify({ message_id, approve }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assistant-history'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const prompts = [
    'What should I focus on today?',
    'Show my overdue tasks.',
    'What meetings do I have tomorrow?',
    'How many workouts have I done this week?',
    'Create a task to complete my assignment by Sunday',
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-[#E5C6F6]" /> AI Personal Assistant
        </h1>
        <p className="text-xs text-zinc-400">Grounded strictly in your real tasks, calendar, and wellness logs.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {prompts.map((p) => (
          <button
            key={p}
            onClick={() => chatMutation.mutate(p)}
            className="pill-btn px-3.5 py-1.5 bg-[#18181C] border border-white/[0.08] text-xs text-zinc-300 hover:border-[#E5C6F6]"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="bento-card p-5 space-y-4 min-h-[380px] max-h-[520px] overflow-y-auto">
        {messages.length === 0 ? (
          <div className="text-center py-16 text-sm text-zinc-400">
            Ask me anything about your schedule, priorities, or habits!
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[80%] px-4 py-3 rounded-2xl text-xs whitespace-pre-line leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#E5C6F6] text-[#141417] font-medium'
                    : 'bg-[#111114] border border-white/[0.06] text-zinc-200'
                }`}
              >
                {m.content}
              </div>
              {m.pending_action_json && (
                <div className="mt-2 p-3 rounded-2xl bg-[#C6D8F6]/15 border border-[#C6D8F6]/30 flex items-center gap-3 text-xs">
                  <span className="text-[#C6D8F6] font-medium">{m.pending_action_json.summary}</span>
                  <button
                    onClick={() => confirmMutation.mutate({ message_id: m.id, approve: true })}
                    className="pill-btn px-3 py-1 bg-[#E5C6F6] text-[#141417] font-semibold"
                  >
                    <Check className="w-3 h-3" /> Confirm
                  </button>
                  <button
                    onClick={() => confirmMutation.mutate({ message_id: m.id, approve: false })}
                    className="pill-btn px-3 py-1 bg-white/[0.08] text-zinc-300"
                  >
                    <X className="w-3 h-3" /> Cancel
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) chatMutation.mutate(input.trim());
        }}
        className="flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask LIFLOW Assistant..."
          className="flex-1 bg-[#18181C] border border-white/[0.08] rounded-full px-5 py-3 text-sm text-white focus:outline-none focus:border-[#E5C6F6]"
        />
        <button type="submit" disabled={chatMutation.isPending} className="pill-btn px-6 bg-[#E5C6F6] text-[#141417] font-semibold text-sm">
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

export function InsightsPage() {
  const { data } = useQuery<{
    tasks_completed_week: number;
    tasks_completed_month: number;
    overdue_count: number;
    completion_percentage: number;
    workouts_week: number;
    daily_trend: { day: string; tasks_completed: number; water_liters: number }[];
    weekly_ai_report: string;
  }>({
    queryKey: ['insights'],
    queryFn: () => apiRequest('/intelligence/insights'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Insights & Analytics</h1>
        <p className="text-xs text-zinc-400">Productivity execution, habit consistency, and weekly AI summary from actual records.</p>
      </div>

      <div className="pastel-lilac p-6 space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#141417] text-white">
          Weekly AI Report
        </span>
        <p className="text-sm font-semibold pt-1">{data?.weekly_ai_report || 'Generating weekly summary...'}</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card p-5">
          <p className="text-xs text-zinc-400">Completed This Week</p>
          <p className="text-2xl font-bold mt-1">{data?.tasks_completed_week ?? 0}</p>
        </div>
        <div className="bento-card p-5">
          <p className="text-xs text-zinc-400">Completed This Month</p>
          <p className="text-2xl font-bold mt-1">{data?.tasks_completed_month ?? 0}</p>
        </div>
        <div className="bento-card p-5">
          <p className="text-xs text-zinc-400">Completion Rate</p>
          <p className="text-2xl font-bold mt-1 text-[#E5C6F6]">{data?.completion_percentage ?? 0}%</p>
        </div>
        <div className="bento-card p-5">
          <p className="text-xs text-zinc-400">Gym Sessions (7d)</p>
          <p className="text-2xl font-bold mt-1 text-[#C6D8F6]">{data?.workouts_week ?? 0}</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="bento-card p-6 space-y-4">
          <h2 className="text-sm font-semibold">Tasks Completed (Last 7 Days)</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.daily_trend || []}>
                <XAxis dataKey="day" stroke="#71717a" fontSize={12} />
                <Tooltip contentStyle={{ background: '#18181C', border: '1px solid #27272a', borderRadius: '12px' }} />
                <Bar dataKey="tasks_completed" fill="#E5C6F6" radius={[8, 8, 8, 8]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bento-card p-6 space-y-4">
          <h2 className="text-sm font-semibold">Hydration Trend (Liters / Day)</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.daily_trend || []}>
                <XAxis dataKey="day" stroke="#71717a" fontSize={12} />
                <Tooltip contentStyle={{ background: '#18181C', border: '1px solid #27272a', borderRadius: '12px' }} />
                <Area type="monotone" dataKey="water_liters" stroke="#C6D8F6" fill="#C6D8F6" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
