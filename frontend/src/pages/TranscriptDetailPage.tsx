import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { VoiceTranscript } from '@/types';

export function TranscriptDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery<VoiceTranscript>({
    queryKey: ['transcript', id],
    queryFn: () => apiRequest(`/voice/transcripts/${id}`),
  });

  if (isLoading) return <div className="bento-card p-6 text-xs text-zinc-400">Loading transcript...</div>;
  if (!data) return <div className="bento-card p-6 text-xs text-rose-400">Transcript not found.</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <button onClick={() => navigate('/ai-inbox')} className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to AI Inbox
      </button>
      <div className="bento-card p-6 space-y-4">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Source: {data.source}</span>
          <span>{new Date(data.created_at).toLocaleString()}</span>
        </div>
        <p className="text-base text-white leading-relaxed">"{data.raw_text}"</p>
        <div className="pt-4 border-t border-white/[0.06] space-y-2">
          <h3 className="text-xs font-semibold text-[#E5C6F6]">Extracted Items ({data.extracted_items.length})</h3>
          {data.extracted_items.map((item) => (
            <div key={item.id} className="p-3 rounded-2xl bg-[#111114] flex items-center justify-between text-xs">
              <div>
                <span className="font-semibold text-white">{item.title}</span>
                <span className="text-zinc-400 ml-2">({item.item_type} • {item.priority})</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.06] capitalize">{item.approval_status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
