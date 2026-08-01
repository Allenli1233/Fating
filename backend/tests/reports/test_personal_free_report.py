"""reports 模块 M3 测试：免费个人报告端点、模板回退、违禁词回退、缓存失效。

网络安全：本目录 conftest 的 autouse 夹具已清空 OPENAI_API_KEY，默认路径不会
发起任何真实请求。模拟「LLM 有返回」的用例通过显式传入假 llm_generate 实现。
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
from app.models.entities import BaziProfile, User
from app.modules.reports.service import generate_report, personal_free_report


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


def make_user(session: Session, *, with_profile: bool = True) -> User:
    user = User(
        nickname="阿遥",
        age=26,
        gender="female",
        city="成都",
        avatar_key="wood",
        relationship_goal="friends",
        relationship_mode="gentle",
        profile_tags=[],
        profile_visibility={},
    )
    session.add(user)
    session.flush()
    if with_profile:
        session.add(
            BaziProfile(
                user_id=user.id,
                birth_date="1996-03-05",
                resolved_birth_time="08:30:00",
                birth_city="成都",
                latitude=30.66,
                longitude=104.06,
                time_accuracy="exact",
                four_pillars={"year": "丙子", "month": "辛卯", "day": "甲寅", "hour": "戊辰"},
                day_master="甲",
                day_element="木",
                yin_yang="阳",
                strength_type="strong",
                five_elements={"木": 3, "火": 1, "土": 1, "金": 1, "水": 2},
            )
        )
    session.commit()
    session.refresh(user)
    return user


def auth(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {issue_token(user.id)}"}


# --- #17 免费个人报告端点 ---------------------------------------------------

def test_free_personal_report_with_profile_returns_200(env):
    client, session = env
    user = make_user(session, with_profile=True)

    resp = client.get("/api/reports/personal/free", headers=auth(user))

    assert resp.status_code == 200
    body = resp.json()
    assert body["task_type"] == "personality_report"
    # 无 key（conftest 已清空）→ 默认路径回退模板。
    assert body["source"] == "template"
    assert body["content"]["disclaimer"]
    assert body["content"]["summary"]


def test_free_personal_report_requires_token(env):
    client, _ = env
    assert client.get("/api/reports/personal/free").status_code == 401


def test_free_personal_report_without_profile_returns_404(env):
    client, session = env
    user = make_user(session, with_profile=False)

    resp = client.get("/api/reports/personal/free", headers=auth(user))
    assert resp.status_code == 404


# --- 无 key → source == "template"（服务层，默认路径）-----------------------

def test_no_key_defaults_to_template(env):
    _, session = env
    user = make_user(session, with_profile=True)

    # 不传 llm_generate → 默认 generate_json；conftest 已清空 key，
    # generate_json 立即 raise RuntimeError("llm disabled")，回退模板、零网络请求。
    report = personal_free_report(session, user)
    assert report.source == "template"


# --- 违禁词回退模板（monkeypatch 注入假 llm_generate）-----------------------

def test_banned_phrase_falls_back_to_template():
    def banned_llm(_task_type, _facts):
        # 模拟模型返回含违禁词「克妻」的内容 → _is_safe 判否 → 回退模板。
        return {"summary": "你会克妻，命中注定孤独。", "strengths": []}

    report = generate_report(
        "personality_report",
        {"day_master": "甲", "chart_version": "hackathon-v1"},
        llm_generate=banned_llm,
    )

    assert report.source == "template"
    # 模板内容不含违禁词。
    assert "克妻" not in report.content["summary"]
    assert report.content["disclaimer"]


def test_safe_llm_output_used_as_llm_source():
    def safe_llm(_task_type, _facts):
        return {"summary": "你倾向于在熟悉后表达自己，适合探索稳定的关系。"}

    report = generate_report(
        "personality_report",
        {"day_master": "甲", "chart_version": "hackathon-v1"},
        llm_generate=safe_llm,
    )

    assert report.source == "llm"
    assert report.content["summary"].startswith("你倾向于")


# --- #43 chart_version 纳入缓存键，改命盘后缓存失效 -------------------------

def test_chart_version_invalidates_cache(env):
    _, session = env
    user = make_user(session, with_profile=True)

    first = personal_free_report(session, user)

    # 改命盘（重算）→ calculation_version 变化，facts.chart_version 随之变化，
    # input_hash 改变，命不中旧缓存，生成新报告（不同 report_id）。
    user.bazi_profile.calculation_version = "hackathon-v2"
    session.commit()

    second = personal_free_report(session, user)

    assert first.report_id != second.report_id
