import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Sparkles,
  Plus,
  Minus,
  Droplets,
  Dumbbell,
  Calendar as CalendarIcon,
  ArrowUpRight,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, Tooltip } from 'recharts';
import { apiRequest } from '@/lib/api';
import { DashboardData } from '@/types';

export function DashboardPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: () => apiRequest('/intelligence/dashboard'),
  });

  const { data: insights } = useQuery<{
    daily_trend: { day: string; tasks_completed: number; water_liters: number }[];
  }>({
    queryKey: ['insights'],
    queryFn: () => apiRequest('/intelligence/insights'),
  });

  const waterMutation = useMutation({
    mutationFn: (amount_ml: number) =>
      apiRequest('/wellness/water', {
        method: 'POST',
        body: JSON.stringify({ amount_ml }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['insights'] });
    },
  });

  const completeTaskMutation = useMutation({
    mutationFn: (taskId: number) =>
      apiRequest(`/tasks/${taskId}/complete`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-pulse">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bento-card h-52 bg-[#18181C]" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bento-card p-8 text-center space-y-3">
        <p className="text-rose-400 font-medium">Could not load dashboard data.</p>
        <button onClick={() => queryClient.invalidateQueries({ queryKey: ['dashboard'] })} className="pill-btn px-5 py-2 bg-[#E5C6F6] text-[#141417] text-sm">
          Retry
        </button>
      </div>
    );
  }

  const waterPct = Math.min(100, Math.round((data.wellness.water_ml / Math.max(1, data.wellness.water_goal_ml)) * 100));
  const proteinPct = Math.min(100, Math.round((data.wellness.protein_g / Math.max(1, data.wellness.protein_goal_g)) * 100));

  return (
    <div className="space-y-6">
      {/* Greeting & AI Daily Insight Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-zinc-400 uppercase tracking-wider">{data.local_date} • {data.timezone}</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">{data.greeting}</h1>
          <p className="text-sm text-zinc-400">{data.subtitle}</p>
        </div>

        <div className="bento-card px-5 py-3.5 flex items-start gap-3 max-w-xl border-[#E5C6F6]/20">
          <div className="w-8 h-8 rounded-full bg-[#E5C6F6] text-[#141417] flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-xs leading-relaxed text-zinc-300">
            <span className="font-semibold text-[#E5C6F6] block mb-0.5">AI Daily Briefing</span>
            {data.ai_daily_insight}
          </div>
        </div>
      </div>

      {/* Main 3-Column Bento Grid (Matching Reference Image Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN (4 cols): Nutrition/Protein Ring + Today's Overview Metrics + Overdue */}
        <div className="lg:col-span-4 space-y-5">
          {/* Nutrition & Protein Measurement Card */}
          <div className="bento-card p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-200">Nutrition & Fuel</h2>
              <Link to="/wellness/nutrition" className="text-xs text-[#E5C6F6] hover:underline flex items-center gap-1">
                Log <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-zinc-400">Calories</p>
                  <p className="text-xl font-bold">{data.wellness.calories_kcal} <span className="text-xs font-normal text-zinc-400">kcal</span></p>
                </div>
                <div>
                  <p className="text-xs text-zinc-400">Protein</p>
                  <p className="text-xl font-bold text-[#E5C6F6]">{data.wellness.protein_g}g <span className="text-xs font-normal text-zinc-400">/ {data.wellness.protein_goal_g}g</span></p>
                </div>
              </div>
              <div className="relative w-24 h-24 rounded-full border-[6px] border-white/[0.08] flex items-center justify-center">
                <div
                  className="absolute inset-0 rounded-full border-[6px] border-[#C6D8F6]"
                  style={{ clipPath: `inset(${100 - proteinPct}% 0 0 0)` }}
                />
                <div className="text-center">
                  <span className="text-sm font-bold block">{proteinPct}%</span>
                  <span className="text-[10px] text-zinc-400">protein</span>
                </div>
              </div>
            </div>
          </div>

          {/* Today's Task Overview Pills */}
          <div className="bento-card p-5 grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-2xl bg-[#111114]">
              <p className="text-xl font-bold text-white">{data.overview.pending_tasks}</p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Pending</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#111114]">
              <p className="text-xl font-bold text-[#E5C6F6]">{data.overview.completed_tasks}</p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Completed</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#111114]">
              <p className="text-xl font-bold text-rose-400">{data.overview.overdue_tasks}</p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Overdue</p>
            </div>
          </div>

          {/* Overdue Tasks Alert Card */}
          <div className="bento-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <h2 className="text-sm font-semibold">Overdue Tasks</h2>
              </div>
              <Link to="/tasks?view=overdue" className="text-xs text-zinc-400 hover:text-white">View all</Link>
            </div>
            {data.overdue_list.length === 0 ? (
              <p className="text-xs text-zinc-500 py-2">No overdue tasks. Great consistency!</p>
            ) : (
              <div className="space-y-2">
                {data.overdue_list.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#111114]">
                    <div className="min-w-0">
                      <Link to={`/tasks/${t.id}`} className="text-xs font-medium text-white hover:text-[#E5C6F6] truncate block">
                        {t.title}
                      </Link>
                      <span className="text-[10px] text-rose-400">{t.priority} • {t.category}</span>
                    </div>
                    <button
                      onClick={() => completeTaskMutation.mutate(t.id)}
                      className="p-1.5 rounded-full bg-white/[0.06] hover:bg-[#E5C6F6] hover:text-[#141417] transition-colors"
                      title="Mark completed"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CENTER COLUMN (4 cols): Priority Focus + Pastel Lilac Habit Matrix + Pastel Periwinkle Trend Chart */}
        <div className="lg:col-span-4 space-y-5">
          {/* Priority Focus ("Focus on these first") */}
          <div className="bento-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Focus on these first</h2>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#E5C6F6]/15 text-[#E5C6F6]">Explainable AI</span>
            </div>
            {data.priority_focus.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4">No active tasks in your queue. Use Quick Capture to add one.</p>
            ) : (
              <div className="space-y-3">
                {data.priority_focus.map((item) => (
                  <div key={item.task.id} className="p-3.5 rounded-2xl bg-[#111114] border border-white/[0.04] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Link to={`/tasks/${item.task.id}`} className="text-sm font-semibold text-white hover:text-[#E5C6F6] truncate">
                        {item.task.title}
                      </Link>
                      <button
                        onClick={() => completeTaskMutation.mutate(item.task.id)}
                        className="text-zinc-400 hover:text-[#E5C6F6] shrink-0"
                        title="Complete task"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{item.explanation}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Signature Pastel Lilac Card (#E5C6F6) — Habit Consistency Dot Matrix */}
          <div className="pastel-lilac p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{data.wellness.habits_completed_today}/{data.wellness.habits_total}</p>
                <p className="text-xs font-medium opacity-80">Habits completed today</p>
              </div>
              <Link to="/habits" className="px-3 py-1.5 rounded-full bg-[#141417] text-white text-xs font-medium">
                Track
              </Link>
            </div>
            <div className="grid grid-cols-7 gap-2 pt-1">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, idx) => (
                <div key={d} className="flex flex-col items-center gap-1.5">
                  <div className="space-y-1">
                    {[0, 1, 2].map((dot) => (
                      <div
                        key={dot}
                        className={`w-3 h-3 rounded-full ${
                          idx < 5 && dot <= 2 ? 'bg-[#141417]' : 'bg-[#141417]/20'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-semibold opacity-75">{d}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Signature Pastel Periwinkle Card (#C6D8F6) — Weekly Productivity Trend */}
          <div className="pastel-periwinkle p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider opacity-70">7-Day Execution</p>
                <p className="text-xl font-bold">{data.overview.completed_tasks} tasks done</p>
              </div>
              <Link to="/insights" className="px-3 py-1 rounded-full bg-[#141417] text-white text-xs font-medium">
                Insights
              </Link>
            </div>
            <div className="h-28 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={insights?.daily_trend || []}>
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#141417' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#141417', border: 'none', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                  />
                  <Area type="monotone" dataKey="tasks_completed" stroke="#141417" strokeWidth={2.5} fill="#141417" fillOpacity={0.12} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols): Water Capsule Tracker + Today's Schedule + Gym Status */}
        <div className="lg:col-span-4 space-y-5">
          {/* Water Capsule Measurement Card (Exact Reference UI Style) */}
          <div className="bento-card p-6 flex items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Droplets className="w-3.5 h-3.5 text-[#C6D8F6]" />
                <span>Water measurement</span>
              </div>
              <p className="text-2xl font-bold">{data.wellness.water_ml} ml</p>
              <p className="text-xs text-zinc-400">of daily goal {(data.wellness.water_goal_ml / 1000).toFixed(1)}L</p>
              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={() => waterMutation.mutate(250)}
                  disabled={waterMutation.isPending}
                  className="w-9 h-9 rounded-full bg-[#C6D8F6] text-[#141417] flex items-center justify-center font-bold hover:opacity-90"
                  title="Add 250 ml"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => waterMutation.mutate(500)}
                  disabled={waterMutation.isPending}
                  className="px-3 h-9 rounded-full bg-white/[0.06] text-xs font-medium hover:bg-white/[0.1]"
                >
                  +500ml
                </button>
              </div>
            </div>

            {/* Capsule Visual */}
            <div className="w-16 h-36 rounded-full bg-[#111114] border border-white/[0.08] overflow-hidden flex flex-col justify-end relative">
              <div
                className="w-full bg-[#C6D8F6] transition-all duration-500 flex items-center justify-center"
                style={{ height: `${Math.max(18, waterPct)}%` }}
              >
                <span className="text-xs font-bold text-[#141417]">{waterPct}%</span>
              </div>
            </div>
          </div>

          {/* Today's Schedule Timeline */}
          <div className="bento-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#E5C6F6]" />
                <h2 className="text-sm font-semibold">Today's Schedule</h2>
              </div>
              <Link to="/calendar" className="text-xs text-[#C6D8F6] hover:underline">Calendar</Link>
            </div>
            {data.todays_schedule.length === 0 ? (
              <p className="text-xs text-zinc-500 py-3">No events scheduled for today.</p>
            ) : (
              <div className="space-y-2.5">
                {data.todays_schedule.map((ev) => (
                  <div key={ev.id} className="flex items-center gap-3 p-3 rounded-2xl bg-[#111114]">
                    <div className="w-1.5 h-8 rounded-full" style={{ backgroundColor: ev.color || '#C6D8F6' }} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white truncate">{ev.title}</p>
                      <p className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                        <Clock className="w-3 h-3" />
                        {new Date(ev.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {ev.event_type}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Gym & Fitness Consistency */}
          <div className="bento-card p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#E5C6F6]/15 text-[#E5C6F6] flex items-center justify-center">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">{data.wellness.workouts_this_week} Gym Session(s)</p>
                <p className="text-xs text-zinc-400">Logged in the last 7 days</p>
              </div>
            </div>
            <Link to="/wellness/gym" className="pill-btn px-3.5 py-1.5 bg-white/[0.06] text-xs hover:bg-white/[0.1]">
              Log Gym
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
