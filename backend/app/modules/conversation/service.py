import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.entities import Conversation, Match, Message, User
from app.modules.conversation.bot import scripted_reply
from app.modules.conversation.schemas import MessageProgress


def is_valid_message(previous_messages: list[str], current: str) -> bool:
    normalized = re.sub(r"\s+", " ", current.strip())
    if len(normalized) < 2:
        return False
    if not re.search(r"[\w\u4e00-\u9fff]", normalized, re.UNICODE):
        return False
    return normalized not in {re.sub(r"\s+", " ", item.strip()) for item in previous_messages}


def reveal_stage(valid_count: int, demo_mode: bool, *, both_spoke: bool) -> str:
    # valid_count 现在只统计 source=='user' 且通过校验的有效用户消息，机器人回复不计入。
    if not both_spoke:
        return "anonymous"
    if demo_mode:
        # demo 模式为三分钟演示优化：由于现在只数用户有效消息（不含机器人回复），
        # 把揭示门槛下调到「用户 6 条有效消息即 full_reveal」，让演示能在几分钟内完整走完。
        return "full_reveal" if valid_count >= 6 else "anonymous"
    # 生产分级解锁阈值保持 10/20/40（均以有效用户消息计）。
    if valid_count >= 40:
        return "full_reveal"
    if valid_count >= 20:
        return "interests"
    if valid_count >= 10:
        return "nickname"
    return "anonymous"


def create_conversation(session: Session, match_id: str, requester_id: str) -> Conversation:
    # 先取 match 并校验成员身份：只有该 match 的双方才能创建/获取会话。
    match = session.get(Match, match_id)
    if match is None:
        raise ValueError("match not found")
    if requester_id not in {match.user_a_id, match.user_b_id}:
        raise PermissionError("requester is not part of this match")
    existing = session.scalar(select(Conversation).where(Conversation.match_id == match_id))
    if existing:
        return existing
    conversation = Conversation(match_id=match_id)
    session.add(conversation)
    session.commit()
    session.refresh(conversation)
    return conversation


def _both_spoke(
    session: Session,
    conversation_id: str,
    match: Match,
    sender_id: str,
    demo_mode: bool,
) -> bool:
    """判断该会话是否双方都已至少发过 1 条有效用户消息。

    只统计 source=='user' 且 is_valid 的消息（机器人回复的 source=='bot'，天然被排除）。
    - 生产模式：user_a 和 user_b 各自都要有至少 1 条有效用户消息。
    - demo 模式：对方是脚本机器人，视为对方始终已发言，因此 both_spoke 只取决于
      本人（sender）是否已有有效用户消息。
    """
    speakers = set(
        session.scalars(
            select(Message.sender_id).where(
                Message.conversation_id == conversation_id,
                Message.source == "user",
                Message.is_valid.is_(True),
            )
        )
    )
    if demo_mode:
        return sender_id in speakers
    return match.user_a_id in speakers and match.user_b_id in speakers


def _candidate_for(session: Session, match: Match, sender_id: str) -> User:
    candidate_id = match.user_b_id if sender_id == match.user_a_id else match.user_a_id
    candidate = session.get(User, candidate_id)
    if candidate is None:
        raise ValueError("candidate not found")
    return candidate


def _unlocked_profile(candidate: User, stage: str) -> dict[str, object] | None:
    if stage == "anonymous":
        return None
    profile: dict[str, object] = {"nickname": candidate.nickname}
    if stage in {"interests", "full_reveal"} and candidate.profile_visibility.get("tags", False):
        profile["interests"] = candidate.profile_tags
    if stage == "full_reveal":
        if candidate.profile_visibility.get("avatar", False):
            profile["avatar_key"] = candidate.avatar_key
        profile["city"] = candidate.city if candidate.profile_visibility.get("city", False) else None
    return profile


def post_message(
    session: Session,
    conversation_id: str,
    sender_id: str,
    text: str,
) -> MessageProgress:
    conversation = session.get(Conversation, conversation_id)
    if conversation is None:
        raise ValueError("conversation not found")
    match = session.get(Match, conversation.match_id)
    if match is None or sender_id not in {match.user_a_id, match.user_b_id}:
        raise ValueError("sender is not part of this match")
    previous = list(
        session.scalars(
            select(Message.text).where(
                Message.conversation_id == conversation_id,
                Message.sender_id == sender_id,
                Message.is_valid.is_(True),
            )
        )
    )
    user_valid = is_valid_message(previous, text)
    session.add(
        Message(
            conversation_id=conversation_id,
            sender_id=sender_id,
            text=text,
            source="user",
            is_valid=user_valid,
        )
    )
    if user_valid:
        conversation.valid_message_count += 1

    candidate = _candidate_for(session, match, sender_id)
    reply = scripted_reply(candidate.avatar_key, text, conversation.bot_cursor)
    session.add(
        Message(
            conversation_id=conversation_id,
            sender_id=candidate.id,
            text=reply.text,
            source="bot",
            is_valid=True,
        )
    )
    # 机器人回复不计入 valid_message_count：此前无条件 +1 会让刷屏也能推进解锁。
    # 现在只有上面「source=='user' 且通过 is_valid 校验」的消息才 +1。
    conversation.bot_cursor = reply.next_cursor
    both_spoke = _both_spoke(session, conversation_id, match, sender_id, settings.demo_mode)
    stage = reveal_stage(conversation.valid_message_count, settings.demo_mode, both_spoke=both_spoke)
    conversation.reveal_stage = stage
    match.reveal_stage = stage
    session.commit()
    return MessageProgress(
        conversation_id=conversation.id,
        user_message_valid=user_valid,
        bot_reply=reply.text,
        typing_delay_ms=reply.typing_delay_ms,
        valid_message_count=conversation.valid_message_count,
        reveal_stage=stage,
        unlocked_profile=_unlocked_profile(candidate, stage),
    )


def public_candidate_profile(
    session: Session, conversation_id: str, viewer_id: str
) -> dict[str, object]:
    conversation = session.get(Conversation, conversation_id)
    if conversation is None or conversation.reveal_stage != "full_reveal":
        raise PermissionError("profile is not unlocked")
    match = session.get(Match, conversation.match_id)
    if match is None:
        raise ValueError("match not found")
    # 修复 IDOR：此前只校验 reveal_stage=='full_reveal'，未校验 viewer 是否属于该 match，
    # 导致任何人只要知道 conversation_id 就能读取已解锁的对方资料。补上成员校验。
    if viewer_id not in {match.user_a_id, match.user_b_id}:
        raise PermissionError("viewer is not part of this match")
    return _unlocked_profile(_candidate_for(session, match, viewer_id), "full_reveal") or {}

