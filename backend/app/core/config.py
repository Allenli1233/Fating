from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    demo_mode: bool = True
    database_url: str = "sqlite:///./fating.db"
    # 用于签名会话令牌的密钥。生产必须通过环境变量覆盖此开发默认值。
    secret_key: str = "dev-insecure-secret-change-me"
    # 保护破坏性/管理接口（如 demo 重置）。生产必须覆盖。
    admin_token: str = "dev-admin-token"
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    # LLM（OpenAI 兼容）配置。key 为空时上层回退到模板，不发起真实请求。
    openai_api_key: str = ""
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
