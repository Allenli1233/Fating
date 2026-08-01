import pytest

from app.modules.conversation.bot import scripted_reply
from app.modules.conversation.service import is_valid_message, reveal_stage


def test_repeated_content_does_not_advance():
    assert is_valid_message(["你好呀"], "你好呀") is False


@pytest.mark.parametrize("message", ["", "  ", "🙂", "!!!", "哈"])
def test_empty_or_symbol_only_content_is_invalid(message):
    assert is_valid_message([], message) is False


def test_meaningful_content_is_valid():
    assert is_valid_message([], "周末喜欢去徒步") is True


@pytest.mark.parametrize(
    ("count", "demo_mode", "both_spoke", "expected"),
    [
        # demo 模式：现在只数用户有效消息，用户 6 条即 full_reveal。
        (5, True, True, "anonymous"),
        (6, True, True, "full_reveal"),
        (10, True, True, "full_reveal"),
        # 生产分级阈值保持 10/20/40。
        (9, False, True, "anonymous"),
        (10, False, True, "nickname"),
        (20, False, True, "interests"),
        (40, False, True, "full_reveal"),
        # both_spoke 为 False 时无论多少条都停在 anonymous。
        (40, False, False, "anonymous"),
        (10, True, False, "anonymous"),
    ],
)
def test_reveal_stages(count, demo_mode, both_spoke, expected):
    assert reveal_stage(count, demo_mode, both_spoke=both_spoke) == expected


def test_scripted_reply_prefers_keyword_match():
    reply = scripted_reply("wood-forest", "我周末也喜欢徒步", cursor=0)

    assert "徒步" in reply.text
    assert 600 <= reply.typing_delay_ms <= 1200

