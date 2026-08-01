"""points 模块 API 测试（PRD 9 积分）。

覆盖：无令牌 → 401、余额不足 → 422、成功兑换扣分正确、未知套餐 → 422。

给用户加积分：本模块用一个自带引擎的 fixture（points_env），它一边通过
dependency override 让接口走这个内存库，一边把同一个引擎暴露出来，好在测试里
直接给用户写 points_balance。这就是契约里说的「经 db_session 直接给 user 加分」
——conftest 的 make_guest 走的是另一套内存库，且填资料最多只能拿满 50 档（5 分），
不足以演示兑换，所以这里自建环境直充。
"""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.core.database import get_session
from app.main import app
from app.models.base import Base
from app.models.entities import PointLedger, User


@pytest.fixture
def points_env() -> Iterator[tuple[TestClient, object]]:
    """(client, make_guest) —— make_guest(points=0) 建访客并可直接充值余额。"""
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
    with TestClient(app) as client:

        def make_guest(points: int = 0) -> tuple[str, dict[str, str]]:
            data = client.post("/api/auth/guest").json()
            user_id, token = data["user_id"], data["token"]
            if points:
                with Session(engine) as session:
                    user = session.get(User, user_id)
                    user.points_balance = points
                    session.commit()
            return user_id, {"Authorization": f"Bearer {token}"}

        yield client, make_guest

    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)


def test_balance_requires_token(points_env):
    client, _ = points_env
    assert client.get("/api/points/balance").status_code == 401


def test_redeem_requires_token(points_env):
    client, _ = points_env
    resp = client.post("/api/points/redeem", json={"package": "single"})
    assert resp.status_code == 401


def test_balance_reads_current_user(points_env):
    client, make_guest = points_env
    _, headers = make_guest(points=42)

    resp = client.get("/api/points/balance", headers=headers)
    assert resp.status_code == 200
    assert resp.json() == {"points_balance": 42}


def test_redeem_insufficient_returns_422(points_env):
    client, make_guest = points_env
    # 只有 9 分，single 需 10 → 422，且余额不动、不记账
    _, headers = make_guest(points=9)

    resp = client.post("/api/points/redeem", json={"package": "single"}, headers=headers)
    assert resp.status_code == 422

    balance = client.get("/api/points/balance", headers=headers).json()["points_balance"]
    assert balance == 9


def test_redeem_single_deducts_points(points_env):
    client, make_guest = points_env
    _, headers = make_guest(points=25)

    resp = client.post("/api/points/redeem", json={"package": "single"}, headers=headers)
    assert resp.status_code == 200
    assert resp.json() == {"points_balance": 15, "recommendations_granted": 1}

    after = client.get("/api/points/balance", headers=headers).json()["points_balance"]
    assert after == 15


def test_redeem_triple_deducts_points(points_env):
    client, make_guest = points_env
    _, headers = make_guest(points=20)

    resp = client.post("/api/points/redeem", json={"package": "triple"}, headers=headers)
    assert resp.status_code == 200
    assert resp.json() == {"points_balance": 0, "recommendations_granted": 3}


def test_redeem_writes_negative_ledger_entry(points_env):
    """兑换成功要落一条 reason='redeem'、delta 为负的账。"""
    client, make_guest = points_env
    user_id, headers = make_guest(points=20)

    client.post("/api/points/redeem", json={"package": "triple"}, headers=headers)

    override = app.dependency_overrides[get_session]
    session = next(override())
    try:
        entries = (
            session.query(PointLedger).filter(PointLedger.user_id == user_id).all()
        )
        assert len(entries) == 1
        assert entries[0].reason == "redeem"
        assert entries[0].delta == -20
    finally:
        session.close()


def test_redeem_rejects_unknown_package(points_env):
    client, make_guest = points_env
    _, headers = make_guest(points=100)
    resp = client.post("/api/points/redeem", json={"package": "mega"}, headers=headers)
    assert resp.status_code == 422
