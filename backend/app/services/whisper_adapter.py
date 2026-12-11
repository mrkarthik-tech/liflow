from abc import ABC, abstractmethod
from typing import Optional, Dict, Any
from app.core.config import settings


class WhisperAdapterBase(ABC):
    """Modular adapter interface for Whisper / MCP voice ingestion."""

    @abstractmethod
    def get_status(self) -> Dict[str, Any]:
        pass

    @abstractmethod
    async def transcribe_audio(self, file_bytes: bytes, filename: str) -> Dict[str, Any]:
        pass


class ModularWhisperAdapter(WhisperAdapterBase):
    """
    Honest Whisper + MCP adapter.
    - Supports manual transcript input & webhook ingestion out of the box.
    - Connects to an external Whisper MCP server or OpenAI Whisper API ONLY when configured.
    - Never fabricates transcription results when unconfigured.
    """

    def get_status(self) -> Dict[str, Any]:
        mcp_configured = bool(settings.WHISPER_MCP_SERVER_URL)
        api_configured = bool(settings.WHISPER_API_KEY or settings.OPENAI_API_KEY)
        return {
            "mode": settings.WHISPER_MODE,
            "mcp_server_configured": mcp_configured,
            "whisper_api_configured": api_configured,
            "supported_inputs": ["manual_transcript", "webhook_json"]
            + (["audio_upload"] if api_configured or mcp_configured else []),
            "status": "connected" if (mcp_configured or api_configured) else "manual_fallback_active",
            "message": (
                "Whisper MCP / API configured and ready."
                if (mcp_configured or api_configured)
                else "Running in Manual Transcript & Webhook mode. Configure WHISPER_MCP_SERVER_URL or OPENAI_API_KEY in .env for direct audio transcription."
            ),
        }

    async def transcribe_audio(self, file_bytes: bytes, filename: str) -> Dict[str, Any]:
        if settings.WHISPER_MCP_SERVER_URL:
            import httpx
            async with httpx.AsyncClient(timeout=30.0) as client:
                files = {"file": (filename, file_bytes)}
                headers = {}
                if settings.WHISPER_API_KEY:
                    headers["Authorization"] = f"Bearer {settings.WHISPER_API_KEY}"
                resp = await client.post(
                    f"{settings.WHISPER_MCP_SERVER_URL.rstrip('/')}/transcribe",
                    files=files,
                    headers=headers,
                )
                resp.raise_for_status()
                data = resp.json()
                return {"text": data.get("text", ""), "source": "whisper_mcp"}

        if settings.WHISPER_API_KEY or settings.OPENAI_API_KEY:
            import httpx
            api_key = settings.WHISPER_API_KEY or settings.OPENAI_API_KEY
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/audio/transcriptions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    data={"model": "whisper-1"},
                    files={"file": (filename, file_bytes)},
                )
                resp.raise_for_status()
                return {"text": resp.json().get("text", ""), "source": "audio_upload"}

        raise ValueError(
            "Audio transcription is not configured. Please paste a transcript directly, or configure WHISPER_MCP_SERVER_URL / OPENAI_API_KEY."
        )


whisper_adapter = ModularWhisperAdapter()
