"""social 模块 API 级测试（M4，PRD 3.8 / 4.6）。

覆盖点：
- 无令牌 -> 401（身份必须来自令牌）。
- 非成员 end / continue -> 403。
- block / report 成功。
- 双方 continue -> match.status="contact"。

造数据方式与 conversation 测试一致：两名访客经 API 创建（令牌可用），Match /
Conversation 直接写到 api_client 所用的同一内存引擎（db_session 是另一套独立引擎，
对 api_client 不可见，故走 dependency override 拿会话）。
"""

from app.core.database import get_session
from app.main import app
from app.models.entities import AbuseReport, Block, Conversation, Match


def _write(operation):
    """在 api_client 所用的同一引擎上执行一次写操作并提交。"""
    override = app.dependency_overrides[get_session]
    generator = override()
    session = next(generator)
    try:
        result = operation(session)
        session.commit()
        return result
    finally:
        generator.close()


def _read(operation):
    override = app.dependency_overrides[get_session]
    generator = override()
    session = next(generator)
    try:
        return operation(session)
    finally:
        generator.close()


def _make_match(user_a_id: str, user_b_id: str) -> str:
    def _op(session):
        match = Match(
            user_a_id=user_a_id,
            user_b_id=user_b_id,
            relationship_type="romance",
            element_score=0.5,
            strength_score=0.5,
            mode_score=0.5,
            goal_score=0.5,
            internal_match_score=0.5,
            recommendation_facts={},
        )
        session.add(match)
        session.flush()
        return match.id

    return _write(_op)


def _make_conversation(match_id: str) -> str:
    def _op(session):
        conversation = Conversation(match_id=match_id)
        session.add(conversation)
        session.flush()
        return conversation.id

    return _write(_op)


# ---------------- 无令牌 -> 401 ----------------


def test_end_match_requires_token(api_client, make_guest):
    a_id, _ = make_guest()
    b_id, _ = make_guest()
    match_id = _make_match(a_id, b_id)

    resp = api_client.post(f"/api/matches/{match_id}/end")
    assert resp.status_code == 401


def test_block_requires_token(api_client, make_guest):
    _target_id, _ = make_guest()

    resp = api_client.post(f"/api/users/{_target_id}/block")
    assert resp.status_code == 401


def test_report_requires_token(api_client, make_guest):
    target_id, _ = make_guest()

    resp = api_client.post(
        f"/api/users/{target_id}/report", json={"reason": "spam"}
    )
    assert resp.status_code == 401


def test_continue_requires_token(api_client, make_guest):
    a_id, _ = make_guest()
    b_id, _ = make_guest()
    match_id = _make_match(a_id, b_id)

    resp = api_client.post(f"/api/matches/{match_id}/continue")
    assert resp.status_code == 401


# ---------------- 非成员 -> 403 ----------------


def test_non_member_cannot_end_match(api_client, make_guest):
    a_id, _ = make_guest()
    b_id, _ = make_guest()
    _outsider_id, outsider_headers = make_guest()
    match_id = _make_match(a_id, b_id)

    resp = api_client.post(
        f"/api/matches/{match_id}/end", headers=outsider_headers
    )
    assert resp.status_code == 403


def test_non_member_cannot_continue_match(api_client, make_guest):
    a_id, _ = make_guest()
    b_id, _ = make_guest()
    _outsider_id, outsider_headers = make_guest()
    match_id = _make_match(a_id, b_id)
    _make_conversation(match_id)

    resp = api_client.post(
        f"/api/matches/{match_id}/continue", headers=outsider_headers
    )
    assert resp.status_code == 403


# ---------------- 成功路径 ----------------


def test_member_can_end_match(api_client, make_guest):
    a_id, a_headers = make_guest()
    b_id, _ = make_guest()
    match_id = _make_match(a_id, b_id)

    resp = api_client.post(f"/api/matches/{match_id}/end", headers=a_headers)
    assert resp.status_code == 200
    assert resp.json()["status"] == "ended"
    assert _read(lambda s: s.get(Match, match_id).status) == "ended"


def test_block_success(api_client, make_guest):
    _a_id, a_headers = make_guest()
    target_id, _ = make_guest()

    resp = api_client.post(f"/api/users/{target_id}/block", headers=a_headers)
    assert resp.status_code == 200
    assert resp.json()["status"] == "blocked"


def test_block_is_idempotent(api_client, make_guest):
    a_id, a_headers = make_guest()
    target_id, _ = make_guest()

    first = api_client.post(f"/api/users/{target_id}/block", headers=a_headers)
    second = api_client.post(f"/api/users/{target_id}/block", headers=a_headers)
    assert first.status_code == 200
    assert second.status_code == 200

    count = _read(
        lambda s: len(
            s.query(Block)
            .filter(Block.blocker_id == a_id, Block.blocked_id == target_id)
            .all()
        )
    )
    assert count == 1


def test_report_success(api_client, make_guest):
    a_id, a_headers = make_guest()
    target_id, _ = make_guest()

    resp = api_client.post(
        f"/api/users/{target_id}/report",
        headers=a_headers,
        json={"reason": "辱骂骚扰"},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "reported"

    report = _read(
        lambda s: s.query(AbuseReport)
        .filter(
            AbuseReport.reporter_id == a_id,
            AbuseReport.reported_id == target_id,
        )
        .one()
    )
    assert report.reason == "辱骂骚扰"


# ---------------- continue 语义 ----------------


def test_single_continue_does_not_promote_to_contact(api_client, make_guest):
    a_id, a_headers = make_guest()
    b_id, _ = make_guest()
    match_id = _make_match(a_id, b_id)
    _make_conversation(match_id)

    resp = api_client.post(
        f"/api/matches/{match_id}/continue", headers=a_headers
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["both_continued"] is False
    assert body["status"] == "active"
    assert _read(lambda s: s.get(Match, match_id).status) == "active"


def test_both_continue_promotes_to_contact(api_client, make_guest):
    a_id, a_headers = make_guest()
    b_id, b_headers = make_guest()
    match_id = _make_match(a_id, b_id)
    _make_conversation(match_id)

    api_client.post(f"/api/matches/{match_id}/continue", headers=a_headers)
    resp = api_client.post(
        f"/api/matches/{match_id}/continue", headers=b_headers
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["both_continued"] is True
    assert body["status"] == "contact"
    assert _read(lambda s: s.get(Match, match_id).status) == "contact"
