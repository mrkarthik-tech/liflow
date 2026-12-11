import { Link } from 'react-router-dom';
import { ArrowRight, Mic, CheckSquare, Calendar, HeartPulse, Sparkles, ShieldCheck } from 'lucide-react';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0D0D0F] text-[#F5F5F7]">
      <header className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-[#E5C6F6] text-[#141417] flex items-center justify-center font-bold text-lg">
            ✳
          </div>
          <span className="font-bold text-xl tracking-tight">LIFLOW</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="pill-btn px-5 py-2 text-sm text-zinc-300 hover:text-white">
            Sign in
          </Link>
          <Link to="/register" className="pill-btn px-5 py-2 text-sm bg-[#E5C6F6] text-[#141417] font-semibold">
            Get Started
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-12 pb-24">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#18181C] border border-white/[0.08] text-xs font-medium text-[#E5C6F6]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Your Life. Organized by Intelligence.</span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.1]">
            Capture everything. <br />
            <span className="text-[#E5C6F6]">Organize intelligently.</span>
          </h1>
          <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
            LIFLOW unifies AI task extraction, voice-to-task automation, intelligent calendar scheduling,
            automated reminders, and personal fitness tracking into one calm, obsidian-dark operating system.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link to="/register" className="pill-btn px-7 py-3.5 bg-[#E5C6F6] text-[#141417] font-semibold text-sm">
              Launch Your Workspace <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/login" className="pill-btn px-7 py-3.5 bg-[#18181C] border border-white/[0.08] text-white text-sm hover:bg-[#222228]">
              Sign In to Account
            </Link>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-5 mt-20">
          <div className="bento-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E5C6F6] text-[#141417] flex items-center justify-center">
              <Mic className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold">Whisper + AI Inbox</h3>
            <p className="text-sm text-zinc-400">
              Speak naturally or paste meeting notes. LIFLOW extracts tasks, meetings, and deadlines into an approval queue—never creating commitments silently.
            </p>
          </div>

          <div className="bento-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#C6D8F6] text-[#141417] flex items-center justify-center">
              <CheckSquare className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold">Explainable Priorities</h3>
            <p className="text-sm text-zinc-400">
              Know exactly what to focus on first based on deadline proximity, effort, and dependencies—with transparent reasoning for every recommendation.
            </p>
          </div>

          <div className="bento-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E5C6F6] text-[#141417] flex items-center justify-center">
              <HeartPulse className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold">Wellness & Habits</h3>
            <p className="text-sm text-zinc-400">
              Track gym sessions, personal records, daily water intake, protein targets, and habit streaks alongside your work schedule.
            </p>
          </div>

          <div className="bento-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#C6D8F6] text-[#141417] flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold">Intelligent Calendar</h3>
            <p className="text-sm text-zinc-400">
              Day, Week, Month, and Agenda views with "Tomorrow at a glance", free-slot suggestions, and Google Calendar OAuth integration.
            </p>
          </div>

          <div className="bento-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E5C6F6] text-[#141417] flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold">Grounded AI Assistant</h3>
            <p className="text-sm text-zinc-400">
              Ask about overdue tasks, tomorrow's meetings, or gym consistency. Every answer is grounded in your real database records.
            </p>
          </div>

          <div className="bento-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#C6D8F6] text-[#141417] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold">Multi-User & Isolated</h3>
            <p className="text-sm text-zinc-400">
              Built as a serious SaaS with JWT authentication, strict per-user data isolation, audit logs, and full JSON data export.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
