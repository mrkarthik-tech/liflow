# LIFLOW — Project Plan & Architecture Overview

**Tagline:** *Your Life. Organized by Intelligence.*
**Core Philosophy:** *"Capture everything. Organize intelligently. Execute consistently."*

---

## 1. Architecture Overview

LIFLOW is a multi-user, AI-powered Personal Life Operating System designed as a modular SaaS platform:

- **Frontend (`frontend/`)**: React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui-inspired component system + Lucide icons + TanStack Query + React Hook Form + Zod + Recharts.
  - **Design System**: Matte obsidian/charcoal dark theme (`#0E0E10` canvas, `#1B1B20` bento cards) paired with signature pastel lavender (`#E5C6F6`) and ice periwinkle (`#C6D8F6`) highlight cards, pill navigation, and responsive desktop/tablet/mobile layouts.
- **Backend (`backend/`)**: Python 3.13 + FastAPI + Pydantic v2 + SQLAlchemy 2.0 + Alembic migrations.
  - Modular routers under `app/api/v1/` with strict JWT user isolation, rate limiting, audit logging, and UTC timestamp storage (displayed in user's configured timezone, default `Asia/Kolkata`).
- **Database**: PostgreSQL (production) with SQLite (`liflow.db`) seamless local development fallback when PostgreSQL is not running.
- **AI Intelligence Layer (`app/services/ai_service.py`)**:
  - Configurable LLM provider abstraction (OpenAI / Gemini / Anthropic / deterministic structured NLP fallback when no API key is configured).
  - Structured JSON extraction for voice transcripts (tasks, meetings, events, reminders, habits, notes) with relative date grounding (`tomorrow`, `today evening`, `next Monday`, `before the meeting`, `every Friday`, etc.).
  - Explainable task prioritization engine and tool-calling AI Personal Assistant grounded strictly in real database records.
- **Voice & Integrations (`app/services/integrations/`)**:
  - Modular Whisper/MCP adapter interface (supports MCP webhook/stdio adapter, audio file upload, and manual transcript ingestion without inventing unsupported endpoints).
  - Google Calendar OAuth 2.0 integration scaffold with honest connection status.
  - Firebase Cloud Messaging (FCM) & WhatsApp Business Cloud API integration scaffolds with configuration validation and opt-in respect.
- **Background Processing (`app/workers/`)**:
  - Celery + Redis worker tasks (with in-process FastAPI scheduler fallback for local dev without Redis) for reminders, missed-task detection, recurring tasks, end-of-day briefings, and weekly reports.

---

## 2. Database Schema (25+ Normalized Tables)

1. `users`
2. `user_preferences`
3. `integrations`
4. `oauth_tokens`
5. `devices`
6. `voice_transcripts`
7. `extracted_items`
8. `tasks`
9. `task_categories`
10. `task_tags`
11. `projects`
12. `task_dependencies`
13. `calendar_events`
14. `reminders`
15. `notification_logs`
16. `habits`
17. `habit_logs`
18. `workouts`
19. `exercises`
20. `water_logs`
21. `nutrition_logs`
22. `daily_summaries`
23. `weekly_reports`
24. `ai_conversations`
25. `audit_logs`

---

## 3. Execution Roadmap

- [x] **Phase 0**: Architecture overview, `PROJECT_PLAN.md`, `.env.example`, folder structure.
- [ ] **Phase 1**: Foundation — Backend core, SQLAlchemy models, Alembic, JWT auth, user profiles/preferences, demo data seeding, Frontend design system, auth pages, onboarding, and dynamic Bento Dashboard.
- [ ] **Phase 2**: Task Management — Full Task CRUD, categories, priorities, statuses, Kanban board, filters, search, bulk actions, recurring tasks, explainable prioritization.
- [ ] **Phase 3**: AI Intelligence — Whisper/MCP modular adapter, transcript ingestion, natural-language date grounding, structured extraction, AI Inbox approval/edit/reject/merge workflow.
- [ ] **Phase 4**: Intelligent Calendar — Day/Week/Month/Agenda views, Google Calendar OAuth integration, smart scheduling suggestions, "Tomorrow at a glance".
- [ ] **Phase 5**: Smart Reminder Engine — Background workers, missed-task detection, end-of-day briefing, notification center, FCM & WhatsApp Cloud API adapters.
- [ ] **Phase 6**: Wellness & Fitness — Gym/workout & exercise tracker, water capsule tracker, protein/nutrition tracker, habit streaks & consistency analytics.
- [ ] **Phase 7**: AI Personal Assistant & Insights — Conversational assistant with DB tool-calling & confirmation flow, weekly AI reports, Recharts productivity analytics.
- [ ] **Phase 8**: Quality, Testing & Deployment — Automated backend & frontend tests, security review, Docker & Docker Compose, README & API/deployment docs.
