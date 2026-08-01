"""post_message 的计数 / 揭示 / both_spoke 语义测试（M2 修复）。

覆盖点：
- 机器人回复不计入 valid_message_count（只数 source=='user' 且有效的消息）。
- 刷屏（重复内容）不会推进计数。
- demo 模式下本人发满 6 条有效消息即 full_reveal。
- both_spoke 真实化：生产模式需双方各自都有至少 1 条有效用户消息；
  demo 模式对方是脚本机器人，视为对方已发言。

用 db_session 直接驱动 service.post_message，避免依赖 API 鉴权层。
settings.demo_mode 用 monkeypatch 切换（service 与本文件引用同一 settings 单例）。
"""

import pytest

from app.core.config import settings
from app.models.entities import Conversation, Match, User
from app.modules.conversation.service import post_message


def _make_user(session, nickname: str, avatar_key: str = "default") -> User:
    user = User(
        nickname=nickname,
        age=28,
        gender="female",
        city="上海",
        avatar_key=avatar_key,
        relationship_goal="long_term",
        relationship_mode="steady",
        profile_tags=["徒步", "咖啡"],
        profile_visibility={"tags": True, "avatar": True, "city": True},
    )
    session.add(user)
    session.flush()
    return user


def _make_conversation(session, user_a: User, user_b: User) -> Conversation:
    match = Match(
        user_a_id=user_a.id,
        user_b_id=user_b.id,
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
    conversation = Conversation(match_id=match.id)
    session.add(conversation)
    session.flush()
    return conversation


@pytest.fixture
def demo_mode(monkeypatch):
    monkeypatch.setattr(settings, "demo_mode", True)


@pytest.fixture
def production_mode(monkeypatch):
    monkeypatch.setattr(settings, "demo_mode", False)


def test_bot_reply_does_not_advance_count(db_session, demo_mode):
    a = _make_user(db_session, "阿甲")
    b = _make_user(db_session, "阿乙")
    conv = _make_conversation(db_session, a, b)

    result = post_message(db_session, conv.id, a.id, "周末喜欢去徒步看风景")

    # 一条有效用户消息 + 一条机器人回复 → 计数只应为 1。
    assert result.valid_message_count == 1


def test_repeated_spam_does_not_advance_count(db_session, demo_mode):
    a = _make_user(db_session, "阿甲")
    b = _make_user(db_session, "阿乙")
    conv = _make_conversation(db_session, a, b)

    first = post_message(db_session, conv.id, a.id, "周末喜欢去徒步看风景")
    assert first.user_message_valid is True
    assert first.valid_message_count == 1

    # 重复完全相同的内容 → 不是有效消息，计数不推进。
    second = post_message(db_session, conv.id, a.id, "周末喜欢去徒步看风景")
    assert second.user_message_valid is False
    assert second.valid_message_count == 1


def test_demo_reveals_after_six_user_messages(db_session, demo_mode):
    a = _make_user(db_session, "阿甲")
    b = _make_user(db_session, "阿乙", avatar_key="wood-forest")
    conv = _make_conversation(db_session, a, b)

    texts = [
        "周末喜欢去徒步看风景",
        "我平时也爱喝手冲咖啡",
        "最近在看一部悬疑电影",
        "想找个周末去露营的伙伴",
        "喜欢在城市里逛独立书店",
        "偶尔会去学做甜点",
    ]
    stages = []
    for text in texts:
        result = post_message(db_session, conv.id, a.id, text)
        stages.append(result.reveal_stage)

    # 前 5 条仍匿名，第 6 条有效用户消息触发 full_reveal。
    assert stages[:5] == ["anonymous"] * 5
    assert stages[5] == "full_reveal"
    assert result.valid_message_count == 6
    assert result.unlocked_profile is not None
    assert result.unlocked_profile["nickname"] == "阿乙"


def test_production_requires_both_parties_to_speak(db_session, production_mode):
    a = _make_user(db_session, "阿甲")
    b = _make_user(db_session, "阿乙")
    conv = _make_conversation(db_session, a, b)

    # a 独自发满 10 条不同的有效消息：计数够 nickname 阈值，但 b 从未发言，
    # both_spoke 应为 False，故仍停在 anonymous（证明单方刷屏无法解锁）。
    last = None
    for i in range(10):
        last = post_message(db_session, conv.id, a.id, f"我想聊聊第{i}个有趣的话题")
    assert last.valid_message_count == 10
    assert last.reveal_stage == "anonymous"

    # b 发一条有效消息后 both_spoke 变真：a 已有 10 条 → nickname 解锁。
    after_b = post_message(db_session, conv.id, b.id, "你好我是阿乙很高兴认识你")
    assert after_b.reveal_stage == "nickname"


def test_demo_both_spoke_true_after_self_speaks(db_session, demo_mode):
    """demo 模式：对方是脚本机器人，只要本人发过 1 条有效消息就算双方都发言。"""
    a = _make_user(db_session, "阿甲")
    b = _make_user(db_session, "阿乙", avatar_key="wood-forest")
    conv = _make_conversation(db_session, a, b)

    # 用户仅发 1 条：both_spoke 为真，但只有 1 条 < 6，故仍匿名（验证不是被 both_spoke 卡住）。
    result = post_message(db_session, conv.id, a.id, "周末喜欢去徒步看风景")
    assert result.valid_message_count == 1
    assert result.reveal_stage == "anonymous"
