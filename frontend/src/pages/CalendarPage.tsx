import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar as CalendarIcon, Plus, Trash2, Sparkles, Clock } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { CalendarEvent } from '@/types';

export function CalendarPage() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<'day' | 'week' | 'month' | 'agenda'>('agenda');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('Meeting');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [location, setLocation] = useState('');

  const { data: events = [] } = useQuery<CalendarEvent[]>({
    queryKey: ['events'],
    queryFn: () => apiRequest('/calendar/events'),
  });

  const { data: tomorrowEvents = [] } = useQuery<CalendarEvent[]>({
    queryKey: ['tomorrow-events'],
    queryFn: () => apiRequest('/calendar/tomorrow'),
  });

  const { data: slotsData, refetch: fetchSlots } = useQuery<{
    suggested_slots: { start: string; end: string }[];
  }>({
    queryKey: ['suggest-slots'],
    queryFn: () =>
      apiRequest('/calendar/suggest-slots', {
        method: 'POST',
        body: JSON.stringify({ duration_min: 60 }),
      }),
    enabled: false,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/calendar/events', {
        method: 'POST',
        body: JSON.stringify({
          title,
          event_type: eventType,
          start_time: new Date(startTime).toISOString(),
          end_time: new Date(endTime).toISOString(),
          location,
          color: eventType === 'Meeting' ? '#E5C6F6' : '#C6D8F6',
        }),
      }),
    onSuccess: () => {
      setTitle('');
      setShowCreate(false);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['tomorrow-events'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/calendar/events/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['tomorrow-events'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Intelligent Calendar</h1>
          <p className="text-xs text-zinc-400">Meetings, gym sessions, task deadlines, and smart scheduling.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex bg-[#18181C] rounded-full p-1 border border-white/[0.06]">
            {(['day', 'week', 'month', 'agenda'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-3 py-1 rounded-full text-xs capitalize ${
                  view === v ? 'bg-[#E5C6F6] text-[#141417] font-semibold' : 'text-zinc-400'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <button onClick={() => fetchSlots()} className="pill-btn px-4 py-2 bg-[#18181C] border border-white/[0.08] text-xs text-[#C6D8F6]">
            <Sparkles className="w-3.5 h-3.5" /> Suggest Free Slots
          </button>
          <button onClick={() => setShowCreate(!showCreate)} className="pill-btn px-4 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold">
            <Plus className="w-4 h-4" /> New Event
          </button>
        </div>
      </div>

      {showCreate && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="bento-card p-6 grid sm:grid-cols-2 gap-4"
        >
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm" />
          <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm">
            <option>Meeting</option>
            <option>Personal</option>
            <option>Gym</option>
            <option>TaskDeadline</option>
            <option>Break</option>
          </select>
          <input required type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm" />
          <input required type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm" />
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location / Meeting Link" className="bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm" />
          <div className="flex justify-end">
            <button type="submit" className="pill-btn px-6 py-2.5 bg-[#E5C6F6] text-[#141417] text-xs font-semibold">Save Event</button>
          </div>
        </form>
      )}

      {slotsData && (
        <div className="bento-card p-4 space-y-2 border-[#C6D8F6]/30">
          <p className="text-xs font-semibold text-[#C6D8F6]">Recommended 60-min Focus Slots Today</p>
          <div className="flex flex-wrap gap-2">
            {slotsData.suggested_slots.length === 0 ? (
              <span className="text-xs text-zinc-400">No open 60-min slots remaining within working hours today.</span>
            ) : (
              slotsData.suggested_slots.map((s, idx) => (
                <span key={idx} className="px-3 py-1.5 rounded-full bg-[#C6D8F6]/15 text-[#C6D8F6] text-xs">
                  {new Date(s.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — {new Date(s.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              ))
            )}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Main Events List */}
        <div className="lg:col-span-8 bento-card p-6 space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-[#E5C6F6]" /> Scheduled Events ({events.length}) — <span className="capitalize text-zinc-400">{view} view</span>
          </h2>
          {events.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6">No events scheduled yet.</p>
          ) : (
            <div className="space-y-3">
              {events.map((ev) => (
                <div key={ev.id} className="p-4 rounded-2xl bg-[#111114] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-1.5 h-10 rounded-full shrink-0" style={{ backgroundColor: ev.color || '#C6D8F6' }} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{ev.title}</p>
                      <p className="text-xs text-zinc-400 flex items-center gap-2">
                        <Clock className="w-3 h-3" />
                        {new Date(ev.start_time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                        {ev.location && ` • ${ev.location}`}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (window.confirm(`Delete "${ev.title}"?`)) deleteMutation.mutate(ev.id);
                    }}
                    className="p-2 rounded-full hover:bg-rose-500/15 text-zinc-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tomorrow at a Glance */}
        <div className="lg:col-span-4 pastel-lilac p-6 space-y-4 h-fit">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#141417] text-white">
              Tomorrow at a glance
            </span>
            <h3 className="text-lg font-bold mt-3">Upcoming Schedule</h3>
          </div>
          {tomorrowEvents.length === 0 ? (
            <p className="text-xs opacity-75">No events scheduled for tomorrow yet.</p>
          ) : (
            <div className="space-y-2.5">
              {tomorrowEvents.map((ev) => (
                <div key={ev.id} className="p-3 rounded-2xl bg-[#141417]/10">
                  <p className="text-xs font-bold">
                    {new Date(ev.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — {ev.title}
                  </p>
                  <p className="text-[11px] opacity-75">{ev.event_type}{ev.location ? ` • ${ev.location}` : ''}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
