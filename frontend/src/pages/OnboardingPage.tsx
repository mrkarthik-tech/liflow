import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';

export function OnboardingPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [workStart, setWorkStart] = useState('09:00');
  const [workEnd, setWorkEnd] = useState('18:00');
  const [reminderTime, setReminderTime] = useState('08:30');
  const [waterGoal, setWaterGoal] = useState(3500);
  const [proteinGoal, setProteinGoal] = useState(120);
  const [prodGoals, setProdGoals] = useState<string[]>(['Deep Work', 'Clear Overdue Tasks']);
  const [fitGoals, setFitGoals] = useState<string[]>(['Gym 4x/week', '3.5L Hydration']);
  const [saving, setSaving] = useState(false);

  const toggleGoal = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/auth/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName || user?.full_name || 'User',
          timezone,
          working_hours_start: workStart,
          working_hours_end: workEnd,
          daily_reminder_time: reminderTime,
          productivity_goals: prodGoals,
          fitness_goals: fitGoals,
          water_goal_ml: waterGoal,
          protein_goal_g: proteinGoal,
        }),
      });
      await refreshUser();
      navigate('/dashboard');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0D0F] flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="bento-card w-full max-w-2xl p-8 space-y-6">
        <div>
          <span className="px-3 py-1 rounded-full bg-[#E5C6F6] text-[#141417] text-xs font-bold">SETUP</span>
          <h1 className="text-2xl font-bold mt-3">Personalize Your LIFLOW OS</h1>
          <p className="text-sm text-zinc-400">Configure your schedule, timezone, and wellness targets. Optional integrations can be connected later in Settings.</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-zinc-400 block mb-1.5">Your Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1.5">Timezone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm text-white"
            >
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York (EST)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
              <option value="Europe/London">Europe/London (GMT)</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1.5">Working Hours Start</label>
            <input type="time" value={workStart} onChange={(e) => setWorkStart(e.target.value)} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm text-white" />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1.5">Working Hours End</label>
            <input type="time" value={workEnd} onChange={(e) => setWorkEnd(e.target.value)} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm text-white" />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1.5">Daily Reminder Time</label>
            <input type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm text-white" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-zinc-400 block mb-1.5">Water Goal (ml)</label>
              <input type="number" value={waterGoal} onChange={(e) => setWaterGoal(Number(e.target.value))} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-3 py-2.5 text-sm text-white" />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1.5">Protein (g)</label>
              <input type="number" value={proteinGoal} onChange={(e) => setProteinGoal(Number(e.target.value))} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-3 py-2.5 text-sm text-white" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-zinc-400 block">Main Productivity Goals</label>
          <div className="flex flex-wrap gap-2">
            {['Deep Work', 'Clear Overdue Tasks', 'Voice-First Capture', 'Exam/Study Consistency'].map((g) => (
              <button
                type="button"
                key={g}
                onClick={() => toggleGoal(prodGoals, setProdGoals, g)}
                className={`pill-btn px-3.5 py-1.5 text-xs ${
                  prodGoals.includes(g) ? 'bg-[#E5C6F6] text-[#141417] font-semibold' : 'bg-white/[0.06] text-zinc-300'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-zinc-400 block">Fitness & Wellness Goals</label>
          <div className="flex flex-wrap gap-2">
            {['Gym 4x/week', '3.5L Hydration', 'Hit Protein Target', 'Consistent Sleep'].map((g) => (
              <button
                type="button"
                key={g}
                onClick={() => toggleGoal(fitGoals, setFitGoals, g)}
                className={`pill-btn px-3.5 py-1.5 text-xs ${
                  fitGoals.includes(g) ? 'bg-[#C6D8F6] text-[#141417] font-semibold' : 'bg-white/[0.06] text-zinc-300'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-between items-center pt-2">
          <button type="button" onClick={() => navigate('/dashboard')} className="text-xs text-zinc-400 hover:text-white">
            Skip for now
          </button>
          <button type="submit" disabled={saving} className="pill-btn px-7 py-3 bg-[#E5C6F6] text-[#141417] font-semibold text-sm">
            {saving ? 'Saving...' : 'Complete Setup'}
          </button>
        </div>
      </form>
    </div>
  );
}
