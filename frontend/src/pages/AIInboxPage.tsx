import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Mic, Check, X, Sparkles, Upload, CheckCheck, FileText } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { ExtractedItem, VoiceTranscript } from '@/types';

export function AIInboxPage() {
  const queryClient = useQueryClient();
  const [rawText, setRawText] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  const { data: adapterStatus } = useQuery<{ status: string; message: string }>({
    queryKey: ['whisper-status'],
    queryFn: () => apiRequest('/voice/adapter-status'),
  });

  const { data: inboxItems = [], isLoading } = useQuery<ExtractedItem[]>({
    queryKey: ['inbox'],
    queryFn: () => apiRequest('/voice/inbox?status=pending'),
  });

  const { data: transcripts = [] } = useQuery<VoiceTranscript[]>({
    queryKey: ['transcripts'],
    queryFn: () => apiRequest('/voice/transcripts'),
  });

  const ingestMutation = useMutation({
    mutationFn: () =>
      apiRequest('/voice/transcripts', {
        method: 'POST',
        body: JSON.stringify({ raw_text: rawText, source: 'manual' }),
      }),
    onSuccess: () => {
      setRawText('');
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey: ['inbox'] });
      queryClient.invalidateQueries({ queryKey: ['transcripts'] });
    },
    onError: (e: Error) => setErrorMsg(e.message),
  });

  const approveMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/voice/inbox/${id}/approve`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inbox'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/voice/inbox/${id}/reject`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['inbox'] }),
  });

  const approveAllMutation = useMutation({
    mutationFn: () => apiRequest('/voice/inbox/approve-all', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inbox'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const approveSelectedMutation = useMutation({
    mutationFn: () =>
      apiRequest('/voice/inbox/approve-bulk', {
        method: 'POST',
        body: JSON.stringify({ item_ids: selectedIds }),
      }),
    onSuccess: () => {
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['inbox'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    const form = new FormData();
    form.append('file', file);
    try {
      await apiRequest('/voice/upload-audio', { method: 'POST', body: form });
      queryClient.invalidateQueries({ queryKey: ['inbox'] });
      queryClient.invalidateQueries({ queryKey: ['transcripts'] });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Audio upload failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">AI Inbox & Voice Intelligence</h1>
          <p className="text-xs text-zinc-400">
            Review extracted tasks, meetings, and reminders before they enter your schedule.
          </p>
        </div>
        {inboxItems.length > 0 && (
          <div className="flex gap-2">
            {selectedIds.length > 0 && (
              <button
                onClick={() => approveSelectedMutation.mutate()}
                className="pill-btn px-4 py-2 bg-[#C6D8F6] text-[#141417] text-xs font-semibold"
              >
                Approve Selected ({selectedIds.length})
              </button>
            )}
            <button
              onClick={() => approveAllMutation.mutate()}
              className="pill-btn px-4 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold"
            >
              <CheckCheck className="w-4 h-4" />
              Approve All
            </button>
          </div>
        )}
      </div>

      {/* Whisper MCP Status Banner */}
      {adapterStatus && (
        <div className="bento-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#C6D8F6] text-[#141417] flex items-center justify-center">
              <Mic className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <span className="font-semibold text-white">Whisper / MCP Adapter: </span>
              <span className="text-zinc-400">{adapterStatus.message}</span>
            </div>
          </div>
          <label className="pill-btn px-3.5 py-1.5 bg-white/[0.06] hover:bg-white/[0.1] text-xs cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Audio</span>
            <input type="file" accept="audio/*" className="hidden" onChange={handleAudioUpload} />
          </label>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">{errorMsg}</div>
      )}

      {/* Voice / Natural Language Capture Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (rawText.trim()) ingestMutation.mutate();
        }}
        className="bento-card p-5 space-y-3"
      >
        <label className="text-xs font-semibold text-[#E5C6F6] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> Capture Voice Transcript or Thought
        </label>
        <textarea
          rows={3}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder='Try: "Tomorrow at 1:30 PM I have a meeting with the client. I also need to finish the project report before that."'
          className="w-full bg-[#111114] border border-white/[0.08] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#E5C6F6]"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={ingestMutation.isPending}
            className="pill-btn px-5 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold"
          >
            {ingestMutation.isPending ? 'Extracting...' : 'Extract Structured Items'}
          </button>
        </div>
      </form>

      {/* Pending Approval Queue */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-300">Pending Approval Queue ({inboxItems.length})</h2>
        {isLoading ? (
          <div className="bento-card p-6 text-xs text-zinc-400">Loading AI Inbox...</div>
        ) : inboxItems.length === 0 ? (
          <div className="bento-card p-8 text-center text-sm text-zinc-400">
            Your AI Inbox is clear! Capture a voice note above to extract tasks and meetings.
          </div>
        ) : (
          inboxItems.map((item) => (
            <div key={item.id} className="bento-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(item.id)}
                  onChange={() =>
                    setSelectedIds((prev) => (prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]))
                  }
                  className="mt-1 rounded accent-[#E5C6F6]"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#C6D8F6] text-[#141417] text-[10px] font-bold">
                      {item.item_type}
                    </span>
                    <span className="text-sm font-semibold text-white">{item.title}</span>
                    {item.is_demo && <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.08] text-zinc-400">DEMO</span>}
                  </div>
                  <p className="text-xs text-zinc-400">{item.description}</p>
                  <div className="flex flex-wrap gap-3 text-[11px] text-zinc-400 pt-1">
                    <span>Category: {item.category}</span>
                    <span>Priority: {item.priority}</span>
                    {item.due_date && <span>Date: {new Date(item.due_date).toLocaleDateString()}</span>}
                    {item.due_time && <span>Time: {item.due_time}</span>}
                    <span>Confidence: {Math.round(item.confidence_score * 100)}%</span>
                  </div>
                  {item.ambiguity_notes && (
                    <p className="text-[11px] text-amber-300">Note: {item.ambiguity_notes}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => approveMutation.mutate(item.id)}
                  className="pill-btn px-4 py-2 bg-[#E5C6F6] text-[#141417] text-xs font-semibold"
                >
                  <Check className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  onClick={() => rejectMutation.mutate(item.id)}
                  className="pill-btn px-3.5 py-2 bg-white/[0.06] text-zinc-300 hover:text-rose-400 text-xs"
                >
                  <X className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Recent Transcripts */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-300">Recent Transcripts</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {transcripts.slice(0, 6).map((t) => (
            <Link key={t.id} to={`/voice/${t.id}`} className="bento-card-hover p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-[#C6D8F6]" /> {t.source}</span>
                <span>{new Date(t.created_at).toLocaleDateString()}</span>
              </div>
              <p className="text-xs text-zinc-200 line-clamp-2">"{t.raw_text}"</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
