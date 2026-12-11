# LIFLOW Integrations Setup Guide

LIFLOW never fabricates integration status. Each integration reports `unconfigured` until valid credentials are supplied in `.env`.

## 1. Whisper + MCP Voice Intelligence
- **Default Mode**: Manual transcript paste + Webhook JSON ingestion (`POST /api/v1/voice/transcripts`).
- **Whisper MCP Server**: Set `WHISPER_MCP_SERVER_URL=http://localhost:9000` (must expose `POST /transcribe` returning `{"text": "..."}`).
- **OpenAI Whisper API**: Set `OPENAI_API_KEY=sk-...` to enable direct audio file uploads via `POST /api/v1/voice/upload-audio`.

## 2. Google Calendar OAuth 2.0
1. Create OAuth 2.0 credentials in Google Cloud Console with redirect URI `http://localhost:8000/api/v1/integrations/google/callback`.
2. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`.
3. Check connection readiness in **Settings → Integrations**.

## 3. Firebase Cloud Messaging (FCM)
1. Create a Firebase project and generate a service account JSON key.
2. Set `FIREBASE_PROJECT_ID` and `FIREBASE_CREDENTIALS_JSON` in `.env`.

## 4. WhatsApp Business Cloud API
1. Register a Meta App with WhatsApp Business Cloud API.
2. Set `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, and `WHATSAPP_VERIFY_TOKEN` in `.env`.
