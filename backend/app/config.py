"""Application settings. This is the ONLY module that reads environment variables."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "local"
    log_level: str = "INFO"

    # Postgres. Use the Supabase pooler URL (port 6543, transaction mode) on serverless hosts.
    database_url: str = "postgresql+asyncpg://postgres:postgres@127.0.0.1:54322/postgres"
    # True on serverless (Vercel) or when DATABASE_URL points at the Supabase pooler:
    # no in-process connection pool, no prepared statements.
    db_serverless: bool = False

    # Supabase Auth
    supabase_url: str = "http://127.0.0.1:54321"
    supabase_jwks_url: str | None = None
    supabase_jwt_secret: str | None = None  # legacy HS256 projects only
    jwt_audience: str = "authenticated"

    cors_origins: list[str] = []

    # Voice assistant (Groq). The key stays on the server.
    groq_api_key: str | None = None
    groq_model: str = "openai/gpt-oss-20b"  # supports strict JSON-schema output
    groq_transcription_model: str = "whisper-large-v3-turbo"
    # Online voice (English model; reads Romanian with an accent, chosen knowingly in the app)
    groq_tts_model: str = "canopylabs/orpheus-v1-english"
    groq_tts_default_voice: str = "hannah"
    tts_max_chars: int = 700  # ~2.8 MB of 24 kHz WAV; Vercel responses max ~4.5 MB
    groq_timeout_seconds: float = 20.0
    voice_max_questions: int = 6
    voice_max_audio_bytes: int = 4_000_000  # Vercel request body limit is ~4.5 MB

    @property
    def jwt_issuer(self) -> str:
        return f"{self.supabase_url.rstrip('/')}/auth/v1"

    @property
    def jwks_url(self) -> str:
        return self.supabase_jwks_url or f"{self.jwt_issuer}/.well-known/jwks.json"


@lru_cache
def get_settings() -> Settings:
    return Settings()
