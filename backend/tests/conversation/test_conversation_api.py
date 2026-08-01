"""conversation 模块的 API 级鉴权/授权测试。

覆盖点：
- 无令牌 → 401（身份必须来自令牌）。
- 非成员读取会话 profile → 403（IDOR 已修：viewer 必须属于该 match）。
- 非成员创建会话 → 403。
- 成员发消息 → 200（身份取自令牌，取代此前自报的 sender_id）。

造 match：两名访客经 API 创建（身份真实、令牌可用），再直接在
api_client 使用的同一内存引擎上插入 Match/改会话状态。db_session 夹具是
另一套独立引擎，对 api_client 不可见，故此处走 dependency override 拿会话。
"""

from app.core.database import get_session
from app.main import app
from app.models.entities import Conversation, Match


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


def _set_stage(conversation_id: str, stage: str) -> None:
    def _op(session):
        conversation = session.get(Conversation, conversation_id)
        conversation.reveal_stage = stage

    _write(_op)


def test_send_message_requires_token(api_client, make_guest):
    a_id, a_headers = make_guest()
    b_id, _ = make_guest()
    match_id = _make_match(a_id, b_id)
    conv = api_client.post(f"/api/matches/{match_id}/conversation", headers=a_headers).json()

    resp = api_client.post(
        f"/api/conversations/{conv['id']}/messages", json={"text": "你好"}
    )
    assert resp.status_code == 401


def test_get_profile_requires_token(api_client, make_guest):
    a_id, a_headers = make_guest()
    b_id, _ = make_guest()
    match_id = _make_match(a_id, b_id)
    conv = api_client.post(f"/api/matches/{match_id}/conversation", headers=a_headers).json()

    resp = api_client.get(f"/api/conversations/{conv['id']}/profile")
    assert resp.status_code == 401


def test_non_member_cannot_read_unlocked_profile(api_client, make_guest):
    """IDOR 回归测试：即便资料已解锁（full_reveal），非成员也不能读取。"""
    a_id, a_headers = make_guest()
    b_id, _ = make_guest()
    _outsider_id, outsider_headers = make_guest()
    match_id = _make_match(a_id, b_id)
    conv = api_client.post(f"/api/matches/{match_id}/conversation", headers=a_headers).json()
    _set_stage(conv["id"], "full_reveal")

    resp = api_client.get(
        f"/api/conversations/{conv['id']}/profile", headers=outsider_headers
    )
    assert resp.status_code == 403


def test_non_member_cannot_start_conversation(api_client, make_guest):
    a_id, _a_headers = make_guest()
    b_id, _ = make_guest()
    _outsider_id, outsider_headers = make_guest()
    match_id = _make_match(a_id, b_id)

    resp = api_client.post(
        f"/api/matches/{match_id}/conversation", headers=outsider_headers
    )
    assert resp.status_code == 403


def test_member_can_send_message(api_client, make_guest):
    a_id, a_headers = make_guest()
    b_id, _ = make_guest()
    match_id = _make_match(a_id, b_id)
    conv = api_client.post(f"/api/matches/{match_id}/conversation", headers=a_headers).json()

    resp = api_client.post(
        f"/api/conversations/{conv['id']}/messages",
        headers=a_headers,
        json={"text": "周末喜欢去徒步"},
    )
    assert resp.status_code == 200
    assert resp.json()["conversation_id"] == conv["id"]
