import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bell, Check, Download, Trash2, Plug, User as UserIcon, Sliders } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { data: logs = [] } = useQuery<{
    id: number;
    channel: string;
    title: string;
    body: string;
    delivery_status: string;
    error_detail?: string;
    is_read: boolean;
    created_at: string;
  }[]>({
    queryKey: ['notifications'],
    queryFn: () => apiRequest('/reminders/notifications'),
  });

  const eodMutation = useMutation({
    mutationFn: () => apiRequest('/reminders/eod-briefing', { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/reminders/notifications/${id}/read`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications & Reminders</h1>
          <p className="text-xs text-zinc-400">In-app alerts, delivery status logs, and end-of-day briefings.</p>
        </div>
        <button onClick={() => eodMutation.mutate()} className="pill-btn px-4 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold">
          Trigger End-of-Day Briefing
        </button>
      </div>

      <div className="space-y-3">
        {logs.length === 0 ? (
          <div className="bento-card p-8 text-center text-sm text-zinc-400">No notifications yet.</div>
        ) : (
          logs.map((l) => (
            <div key={l.id} className="bento-card p-4 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Bell className="w-4 h-4 text-[#E5C6F6] mt-1" />
                <div>
                  <p className="text-sm font-semibold">{l.title}</p>
                  <p className="text-xs text-zinc-400">{l.body}</p>
                  <p className="text-[10px] text-zinc-500 mt-1">
                    Channel: {l.channel} • Status: {l.delivery_status} • {new Date(l.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              {!l.is_read && (
                <button onClick={() => markReadMutation.mutate(l.id)} className="pill-btn px-3 py-1 bg-white/[0.06] text-xs">
                  <Check className="w-3 h-3" /> Read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function SettingsHubPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>
      <div className="grid sm:grid-cols-3 gap-4">
        <Link to="/settings/integrations" className="bento-card-hover p-6 space-y-2">
          <Plug className="w-5 h-5 text-[#E5C6F6]" />
          <h3 className="text-base font-semibold">Integrations</h3>
          <p className="text-xs text-zinc-400">Whisper MCP, Google Calendar, Firebase FCM, WhatsApp Cloud API.</p>
        </Link>
        <Link to="/settings/profile" className="bento-card-hover p-6 space-y-2">
          <UserIcon className="w-5 h-5 text-[#C6D8F6]" />
          <h3 className="text-base font-semibold">Profile & Data</h3>
          <p className="text-xs text-zinc-400">Name, JSON data export, demo data controls, and account deletion.</p>
        </Link>
        <Link to="/settings/general" className="bento-card-hover p-6 space-y-2">
          <Sliders className="w-5 h-5 text-[#E5C6F6]" />
          <h3 className="text-base font-semibold">General & Preferences</h3>
          <p className="text-xs text-zinc-400">Timezone, working hours, quiet hours, and wellness goals.</p>
        </Link>
      </div>
    </div>
  );
}

export function IntegrationsSettingsPage() {
  const { data } = useQuery<Record<string, { status: string; setup_note?: string; message?: string }>>({
    queryKey: ['integrations-status'],
    queryFn: () => apiRequest('/integrations/status'),
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-bold">Integration Settings</h1>
      <p className="text-xs text-zinc-400">Honest live status of external integrations. Missing credentials are clearly reported.</p>
      <div className="grid sm:grid-cols-2 gap-4">
        {data &&
          Object.entries(data).map(([key, val]) => (
            <div key={key} className="bento-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold capitalize">{key.replace('_', ' ')}</h3>
                <span
                  className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase ${
                    val.status === 'connected' || val.status === 'configured'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {val.status}
                </span>
              </div>
              <p className="text-xs text-zinc-400">{val.setup_note || val.message}</p>
            </div>
          ))}
      </div>
    </div>
  );
}

export function ProfileSettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState(user?.full_name || '');
  const [msg, setMsg] = useState('');

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/auth/profile', { method: 'PATCH', body: JSON.stringify({ full_name: name }) });
    await refreshUser();
    setMsg('Profile updated.');
  };

  const clearDemo = async () => {
    await apiRequest('/auth/demo/clear', { method: 'POST' });
    queryClient.invalidateQueries();
    setMsg('All demo records removed.');
  };

  const exportData = async () => {
    const data = await apiRequest('/auth/export');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'liflow-export.json';
    a.click();
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Profile & Data Privacy</h1>
      {msg && <div className="p-3 rounded-2xl bg-[#E5C6F6]/15 text-[#E5C6F6] text-xs">{msg}</div>}

      <form onSubmit={saveProfile} className="bento-card p-6 space-y-4">
        <div>
          <label className="text-xs text-zinc-400 block mb-1">Full Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm" />
        </div>
        <button type="submit" className="pill-btn px-5 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold">Save Profile</button>
      </form>

      <div className="bento-card p-6 space-y-3">
        <h3 className="text-sm font-semibold">Data Controls</h3>
        <div className="flex flex-wrap gap-3">
          <button onClick={exportData} className="pill-btn px-4 py-2 bg-[#C6D8F6] text-[#141417] text-xs font-semibold">
            <Download className="w-3.5 h-3.5" /> Export My Data (JSON)
          </button>
          <button onClick={clearDemo} className="pill-btn px-4 py-2 bg-white/[0.06] text-xs">
            Remove Demo Data
          </button>
          <button
            onClick={async () => {
              if (window.confirm('Permanently deactivate your account?')) {
                await apiRequest('/auth/account', { method: 'DELETE' });
                logout();
              }
            }}
            className="pill-btn px-4 py-2 bg-rose-500/20 text-rose-300 text-xs"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}

export function GeneralSettingsPage() {
  const { user, refreshUser } = useAuth();
  const [timezone, setTimezone] = useState(user?.preferences?.timezone || 'Asia/Kolkata');
  const [eodTime, setEodTime] = useState(user?.preferences?.eod_summary_time || '21:00');
  const [waterGoal, setWaterGoal] = useState(user?.preferences?.water_goal_ml || 3500);
  const [saved, setSaved] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ timezone, eod_summary_time: eodTime, water_goal_ml: waterGoal }),
    });
    await refreshUser();
    setSaved(true);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">General Settings</h1>
      {saved && <div className="p-3 rounded-2xl bg-[#E5C6F6]/15 text-[#E5C6F6] text-xs">Preferences saved.</div>}
      <form onSubmit={save} className="bento-card p-6 space-y-4">
        <div>
          <label className="text-xs text-zinc-400 block mb-1">Timezone</label>
          <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm">
            <option value="Asia/Kolkata">Asia/Kolkata</option>
            <option value="UTC">UTC</option>
            <option value="America/New_York">America/New_York</option>
            <option value="Europe/London">Europe/London</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-zinc-400 block mb-1">End-of-Day Summary Time</label>
          <input type="time" value={eodTime} onChange={(e) => setEodTime(e.target.value)} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="text-xs text-zinc-400 block mb-1">Daily Water Goal (ml)</label>
          <input type="number" value={waterGoal} onChange={(e) => setWaterGoal(Number(e.target.value))} className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm" />
        </div>
        <button type="submit" className="pill-btn px-6 py-2.5 bg-[#E5C6F6] text-[#141417] text-xs font-semibold">Save Preferences</button>
      </form>
    </div>
  );
}
