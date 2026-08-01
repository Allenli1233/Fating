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
    if not both_spoke:
        return "anonymous"
    if demo_mode:
        return "full_reveal" if valid_count >= 10 else "anonymous"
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
    conversation.valid_message_count += 1
    conversation.bot_cursor = reply.next_cursor
    stage = reveal_stage(conversation.valid_message_count, settings.demo_mode, both_spoke=True)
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

