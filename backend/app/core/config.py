"""
Central application settings, loaded from environment variables / .env.
Nothing sensitive is hard-coded here - see .env.example for the full list.
"""
from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # --- App ---
    APP_NAME: str = "FinGenius AI"
    ENV: str = "development"
    API_V1_PREFIX: str = "/api"

    # --- Security ---
    SECRET_KEY: str = "change-this-in-production-please"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24h

    # --- Database ---
    DATABASE_URL: str = "postgresql+psycopg2://fingenius:fingenius@localhost:5432/fingenius"

    # --- CORS ---
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:3000"]

    # --- LLM / RAG ---
    # If OPENAI_API_KEY is unset, the chatbot automatically falls back to a
    # local, retrieval-only mode so the app still works with zero setup.
    OPENAI_API_KEY: str = ""
    LLM_MODEL: str = "gpt-4o-mini"
    CHROMA_PERSIST_DIR: str = "./chroma_store"

    # --- Currency ---
    DEFAULT_CURRENCY: str = "INR"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
