from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings


def _normalized_url(url: str) -> str:
    """把 Neon/Supabase 给的 postgres:// 或 postgresql:// 统一到 psycopg3 驱动。

    SQLAlchemy 默认把 postgresql:// 解析为 psycopg2；本项目用 psycopg3，
    需显式写成 postgresql+psycopg://，否则连不上。
    """
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


database_url = _normalized_url(settings.database_url)
connect_args = (
    {"check_same_thread": False} if database_url.startswith("sqlite") else {}
)
engine = create_engine(database_url, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_session() -> Iterator[Session]:
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()

