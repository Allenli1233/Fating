"""reports 模块的 API 级鉴权测试。

覆盖：
- 无令牌 → 401（身份必须来自令牌，不能匿名访问）。
- demo-accept 只有 match 成员能触发（非成员 → 403），且只替 demo 对方接受
  （对方非 demo → 422）。
- get_paid_report 未知报告类型 → 404（修 #11：此前 template_for 抛 ValueError 会 500）。
- get_relationship_report 非成员 → 404（修 #10：此前 ValueError 未捕获会 500）。

说明：conftest 的 api_client 与 db_session 使用各自独立的内存引擎，二者数据不互通。
需要「预置 Match + 走 API」的用例必须共享同一引擎，故本文件自建 env 夹具：同一 engine
同时提供 TestClient 与 Session，并用 issue_token 为直接创建的用户签发令牌。
"""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.core.database import get_session
from app.core.security import issue_token
from app.main import app
from app.models.base import Base
from app.models.entities import Match, User


@pytest.fixture
def env() -> Iterator[tuple[TestClient, Session]]:
    """同一内存引擎上的 (client, session)，用于「直接造数据 + 走 API」。"""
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
    with TestClient(app) as client, Session(engine) as session:
        yield client, session
    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)


def make_user(session: Session, *, is_demo: bool = False, nickname: str = "u") -> User:
    user = User(
        nickname=nickname,
        age=26,
        gender="female",
        city="成都",
        avatar_key="earth",
        relationship_goal="friends",
        relationship_mode="gentle",
        profile_tags=[],
        profile_visibility={},
        is_demo=is_demo,
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


def make_match(session: Session, user_a: User, user_b: User) -> Match:
    match = Match(
        user_a_id=user_a.id,
        user_b_id=user_b.id,
        relationship_type="互相推动",
        element_score=80,
        strength_score=75,
        mode_score=90,
        goal_score=100,
        internal_match_score=82,
        recommendation_facts={"keywords": ["彼此推动", "保持边界"]},
    )
    session.add(match)
    session.commit()
    session.refresh(match)
    return match


def auth(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {issue_token(user.id)}"}


# --- 无令牌 → 401 -----------------------------------------------------------

def test_endpoints_require_token(env):
    client, _ = env
    mid = "some-match-id"
    assert client.post(f"/api/matches/{mid}/synastry-request").status_code == 401
    assert client.post(f"/api/synastry-requests/{mid}/demo-accept").status_code == 401
    assert client.get(f"/api/matches/{mid}/relationship-report").status_code == 401
    assert client.post(
        "/api/demo-payments",
        json={"report_type": "career_report", "display_price_cents": 990},
    ).status_code == 401
    assert client.get("/api/reports/personal/career_report").status_code == 401


# --- demo-accept：成员触发 + 只替 demo 对方接受 -----------------------------

def test_demo_accept_by_member_unlocks_report(env):
    """真实成员触发，自动替 demo 对方接受，双方 consent 齐全后可看合盘报告。"""
    client, session = env
    user_a = make_user(session, nickname="real", is_demo=False)
    user_b = make_user(session, nickname="demo", is_demo=True)
    match = make_match(session, user_a, user_b)

    # 成员 user_a 发起合盘请求（接受自己一方）。
    resp = client.post(
        f"/api/matches/{match.id}/synastry-request", headers=auth(user_a)
    )
    assert resp.status_code == 200

    # 成员 user_a 触发 demo-accept，替 demo 对方 user_b 接受。
    accepted = client.post(
        f"/api/synastry-requests/{match.id}/demo-accept", headers=auth(user_a)
    )
    assert accepted.status_code == 200

    # 双方均已接受 → 报告解锁。
    report = client.get(
        f"/api/matches/{match.id}/relationship-report", headers=auth(user_a)
    )
    assert report.status_code == 200
    assert report.json()["content"]["relationship_type"]


def test_demo_accept_rejects_non_member(env):
    """非该 match 成员触发 demo-accept → 403 越权。"""
    client, session = env
    user_a = make_user(session, nickname="real", is_demo=False)
    user_b = make_user(session, nickname="demo", is_demo=True)
    outsider = make_user(session, nickname="outsider", is_demo=False)
    match = make_match(session, user_a, user_b)

    resp = client.post(
        f"/api/synastry-requests/{match.id}/demo-accept", headers=auth(outsider)
    )
    assert resp.status_code == 403


def test_demo_accept_only_for_demo_other(env):
    """对方是真实用户（非 demo）时不能代为接受 → 422。"""
    client, session = env
    user_a = make_user(session, nickname="real-a", is_demo=False)
    user_b = make_user(session, nickname="real-b", is_demo=False)
    match = make_match(session, user_a, user_b)

    resp = client.post(
        f"/api/synastry-requests/{match.id}/demo-accept", headers=auth(user_a)
    )
    assert resp.status_code == 422


# --- accept：真实双向同意流（A 发起 → B 用自己令牌接受）---------------------

def test_real_bidirectional_consent_unlocks_report(env):
    """真人对真人：A 发起（接受自己一方）→ B 用自己令牌 accept → 双方齐全出报告。"""
    client, session = env
    user_a = make_user(session, nickname="real-a", is_demo=False)
    user_b = make_user(session, nickname="real-b", is_demo=False)
    match = make_match(session, user_a, user_b)

    # A 发起合盘请求，接受自己一方。
    resp = client.post(
        f"/api/matches/{match.id}/synastry-request", headers=auth(user_a)
    )
    assert resp.status_code == 200

    # 只有 A 接受时，报告仍应被拦（双方未齐全 → 403）。
    pending = client.get(
        f"/api/matches/{match.id}/relationship-report", headers=auth(user_a)
    )
    assert pending.status_code == 403

    # B 用自己的令牌接受（真实对方接受，非 demo-accept）。
    accepted = client.post(
        f"/api/synastry-requests/{match.id}/accept", headers=auth(user_b)
    )
    assert accepted.status_code == 200
    assert accepted.json()["status"] == "accepted"

    # 双方均已接受 → 报告解锁，任一成员都能查看。
    report = client.get(
        f"/api/matches/{match.id}/relationship-report", headers=auth(user_b)
    )
    assert report.status_code == 200
    assert report.json()["content"]["relationship_type"]


def test_accept_rejects_non_member(env):
    """非该 match 成员调用真实 accept → 403 越权。"""
    client, session = env
    user_a = make_user(session, nickname="real-a", is_demo=False)
    user_b = make_user(session, nickname="real-b", is_demo=False)
    outsider = make_user(session, nickname="outsider", is_demo=False)
    match = make_match(session, user_a, user_b)

    resp = client.post(
        f"/api/synastry-requests/{match.id}/accept", headers=auth(outsider)
    )
    assert resp.status_code == 403


def test_accept_missing_match_returns_404(env):
    """match 不存在 → 404。"""
    client, session = env
    user = make_user(session, nickname="real", is_demo=False)

    resp = client.post(
        "/api/synastry-requests/nonexistent-match/accept", headers=auth(user)
    )
    assert resp.status_code == 404


def test_accept_requires_token(env):
    """无令牌调用真实 accept → 401。"""
    client, _ = env
    assert client.post(
        "/api/synastry-requests/some-match/accept"
    ).status_code == 401


# --- get_relationship_report：非成员 → 404（修 #10）------------------------

def test_relationship_report_non_member_returns_404(env):
    client, session = env
    user_a = make_user(session, nickname="real-a", is_demo=False)
    user_b = make_user(session, nickname="real-b", is_demo=False)
    outsider = make_user(session, nickname="outsider", is_demo=False)
    match = make_match(session, user_a, user_b)

    resp = client.get(
        f"/api/matches/{match.id}/relationship-report", headers=auth(outsider)
    )
    assert resp.status_code == 404


# --- get_paid_report：未知类型 → 404（修 #11，不再 500）--------------------

def test_get_paid_report_unknown_type_returns_404(env):
    client, session = env
    user = make_user(session, nickname="real", is_demo=False)

    resp = client.get(
        "/api/reports/personal/not_a_real_report", headers=auth(user)
    )
    assert resp.status_code == 404
