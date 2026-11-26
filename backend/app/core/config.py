from functools import lru_cache

from pydantic import AnyHttpUrl, Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    supabase_url: AnyHttpUrl
    supabase_anon_key: str = Field(min_length=1)
    database_url: str = Field(min_length=1)
    cors_origins: list[str] = []

    @field_validator("supabase_url")
    @classmethod
    def require_https(cls, value: AnyHttpUrl) -> AnyHttpUrl:
        if value.scheme != "https":
            raise ValueError("SUPABASE_URL must use HTTPS")
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
