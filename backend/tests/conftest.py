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
