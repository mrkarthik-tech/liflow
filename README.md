# LIFLOW — AI-Powered Personal Life Operating System

**Your Life. Organized by Intelligence.**
*"Capture everything. Organize intelligently. Execute consistently."*

---

## Prerequisites

- **Python 3.11+** (tested on Python 3.13.7)
- **Node.js 20+** & **npm 10+**
- **PostgreSQL 16** & **Redis 7** (optional for local dev; SQLite `liflow.db` is used automatically when `DATABASE_URL` starts with `sqlite`)
- **Docker & Docker Compose** (for containerized production deployment)

---

## Installation & Local Development

### 1. Environment Variables
Copy `.env.example` to `.env` in the project root (or `backend/.env`):
```bash
cp .env.example .env
```

### 2. Backend Setup (FastAPI + SQLAlchemy)
```bash
cd backend
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs are available at `http://localhost:8000/docs`.

### 3. Frontend Setup (React + Vite + Tailwind)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 4. Background Workers (Celery + Redis)
When Redis is running:
```bash
cd backend
celery -A app.workers.celery_app worker -B --loglevel=info
```

---

## Running Tests

### Backend Automated Tests
```bash
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Frontend Type-Check & Production Build
```bash
cd frontend
npm run build
```

---

## Connecting Integrations

See `docs/INTEGRATIONS.md` for honest setup steps for:
- **Whisper / MCP Voice Adapter** (`WHISPER_MCP_SERVER_URL` or `OPENAI_API_KEY`)
- **Google Calendar OAuth 2.0** (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`)
- **Firebase Cloud Messaging (FCM)** (`FIREBASE_PROJECT_ID`, `FIREBASE_CREDENTIALS_JSON`)
- **WhatsApp Business Cloud API** (`WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`)

---

## Production Deployment

```bash
docker compose up --build -d
```
See `docs/DEPLOYMENT.md` for HTTPS reverse proxy, PostgreSQL migrations (`alembic upgrade head`), and security hardening.
