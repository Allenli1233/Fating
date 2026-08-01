from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.config import settings
from app.core.database import get_session
from app.models.base import Base


@pytest.fixture(autouse=True)
def _disable_real_llm(monkeypatch: pytest.MonkeyPatch) -> None:
    """全测试网络安全护栏：清空 OPENAI_API_KEY。

    reports 的 generate_report 默认路径已改为走真实 generate_json（有 key 才调）。
    .env 里 OPENAI_API_KEY 非空，若不清空，任何触发报告生成的测试都会尝试真实网络
    请求（慢、不稳定、非确定）。清空后 generate_json 立即 raise RuntimeError("llm
    disabled")，上层回退模板，零网络请求。需要模拟「LLM 有返回」的用例请显式传入假
    llm_generate。"""
    monkeypatch.setattr(settings, "openai_api_key", "")


@pytest.fixture
def client() -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def db_session() -> Iterator[Session]:
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    Base.metadata.drop_all(engine)


@pytest.fixture
def api_client() -> Iterator[TestClient]:
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)

    def override_session() -> Iterator[Session]:
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_session] = override_session
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)


@pytest.fixture
def admin_headers() -> dict[str, str]:
    """管理接口（如 demo 重置）所需的请求头。"""
    return {"X-Admin-Token": settings.admin_token}


@pytest.fixture
def make_guest(api_client):
    """工厂夹具：创建一个访客并返回 (user_id, auth_headers)。

    用法：
        user_id, headers = make_guest()
        client.get("/api/...", headers=headers)
    需要多个用户（如双方对话）时多次调用即可。
    """

    def _make() -> tuple[str, dict[str, str]]:
        data = api_client.post("/api/auth/guest").json()
        return data["user_id"], {"Authorization": f"Bearer {data['token']}"}

    return _make
