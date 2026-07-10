"""
Application configuration — reads from environment variables.
Copy .env.example to .env and fill in your values.
"""
from typing import List
import os
from pydantic_settings import BaseSettings, SettingsConfigDict

try:
    from dotenv import load_dotenv
    # Explicitly load from deterministic locations only:
    # 1. python-engine/.env
    load_dotenv(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".env")))
    # 2. Repository root .env
    load_dotenv(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".env")))
except ImportError:
    pass



class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Server
    PORT: int = 8000
    DEBUG: bool = False
    ENV: str = "development"

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:8080",
        "https://*.lovable.app",
        "https://*.lovableproject.com",
    ]

    # Persistence Mode (supabase or local_demo)
    EVIDENCEOS_MODE: str = "supabase"

    # Supabase — service role key for server-side DB access, anon key for clientauth routing
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""

    # AI providers (optional — features degrade gracefully if absent)
    OPENAI_API_KEY: str = ""
    GOOGLE_API_KEY: str = ""

    # Feature flags
    ENABLE_SPACY_NLP: bool = False       # requires spacy model download
    ENABLE_YOLO_VISION: bool = False     # requires ultralytics + model weights
    ENABLE_PYANNOTE_DIARIZATION: bool = False  # requires pyannote + HF token

    # SQLite config
    SQLITE_DB_PATH: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data", "evidenceos_demo.db"))

    HUGGINGFACE_TOKEN: str = ""          # for pyannote if enabled


settings = Settings()

# Support Lovable-specific env naming
import os
# Check for EVIDENCEOS_MODE overrides
settings.EVIDENCEOS_MODE = os.environ.get("EVIDENCEOS_MODE") or settings.EVIDENCEOS_MODE

if not settings.SUPABASE_URL:
    settings.SUPABASE_URL = (
        os.environ.get("SUPABASE_URL") or
        os.environ.get("VITE_SUPABASE_URL") or
        ""
    )
if not settings.SUPABASE_ANON_KEY:
    settings.SUPABASE_ANON_KEY = (
        os.environ.get("SUPABASE_PUBLISHABLE_KEY") or
        os.environ.get("VITE_SUPABASE_PUBLISHABLE_KEY") or
        os.environ.get("SUPABASE_ANON_KEY") or
        ""
    )
if not settings.SUPABASE_SERVICE_ROLE_KEY:
    settings.SUPABASE_SERVICE_ROLE_KEY = (
        os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or
        os.environ.get("SUPABASE_SERVICE_KEY") or
        ""
    )


