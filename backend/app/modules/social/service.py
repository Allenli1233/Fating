"""social 模块业务逻辑（M4，PRD 3.8 / 4.6）。

四类能力：
- end_match：会话双方之一主动结束匹配（status -> "ended"）。
- block_user：拉黑某用户，重复拉黑幂等。
- report_user：举报某用户，落 AbuseReport。
- continue_match：本人选择继续；双方都继续则匹配升级为联系人（status -> "contact"）。

约定：身份一律由上层从令牌解析后传入 current_user_id，service 只负责校验与写库。
成员校验失败抛 PermissionError（上层转 403），资源不存在抛 ValueError（上层转 404）。
"""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import AbuseReport, Block, Conversation, Match, User


def _require_user(session: Session, user_id: str) -> User:
    """取目标用户,不存在抛 ValueError(上层转 404),避免外键写入异常变成 500。"""
    user = session.get(User, user_id)
    if user is None:
        raise ValueError("target user not found")
    return user


def _load_member_match(session: Session, match_id: str, user_id: str) -> Match:
    """取 match 并校验 user_id 是其成员，否则分别抛 ValueError / PermissionError。"""
    match = session.get(Match, match_id)
    if match is None:
        raise ValueError("match not found")
    if user_id not in {match.user_a_id, match.user_b_id}:
        raise PermissionError("user is not part of this match")
    return match


def end_match(session: Session, match_id: str, current_user_id: str) -> Match:
    """结束匹配：仅成员可操作，置 status="ended"。"""
    match = _load_member_match(session, match_id, current_user_id)
    match.status = "ended"
    session.commit()
    session.refresh(match)
    return match


def block_user(session: Session, blocker_id: str, blocked_id: str) -> Block:
    """拉黑用户。已存在则幂等返回原记录。"""
    _require_user(session, blocked_id)
    existing = session.scalar(
        select(Block).where(
            Block.blocker_id == blocker_id,
            Block.blocked_id == blocked_id,
        )
    )
    if existing:
        return existing
    block = Block(blocker_id=blocker_id, blocked_id=blocked_id)
    session.add(block)
    session.commit()
    session.refresh(block)
    return block


def report_user(
    session: Session, reporter_id: str, reported_id: str, reason: str
) -> AbuseReport:
    """举报用户，落一条 AbuseReport。"""
    _require_user(session, reported_id)
    report = AbuseReport(
        reporter_id=reporter_id,
        reported_id=reported_id,
        reason=reason,
    )
    session.add(report)
    session.commit()
    session.refresh(report)
    return report


def continue_match(
    session: Session, match_id: str, current_user_id: str
) -> tuple[bool, str]:
    """本人选择继续（保存为联系人）。

    依当前用户是 user_a 还是 user_b，置对应 conversation.user_a_continue /
    user_b_continue = True。若双方都已继续，则把 match.status 升级为 "contact"。

    返回 (both_continued, match.status)。
    """
    match = _load_member_match(session, match_id, current_user_id)
    conversation = session.scalar(
        select(Conversation).where(Conversation.match_id == match_id)
    )
    if conversation is None:
        raise ValueError("conversation not found")

    if current_user_id == match.user_a_id:
        conversation.user_a_continue = True
    else:
        conversation.user_b_continue = True

    both_continued = conversation.user_a_continue and conversation.user_b_continue
    if both_continued:
        match.status = "contact"
    session.commit()
    session.refresh(match)
    return both_continued, match.status
