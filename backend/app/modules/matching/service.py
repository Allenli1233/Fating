from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.entities import Match, User
from app.modules.matching.rules import score_pair
from app.modules.matching.schemas import InternalMatchResult, PublicRecommendation


ICEBREAKERS = {
    "wood": "如果周末多出半天空闲，你会选择去哪里走走？",
    "fire": "最近有什么事情让你突然觉得很有能量？",
    "earth": "你理想中的放松一天通常是什么样？",
    "metal": "最近有没有一件让你觉得很有质感的小事？",
    "water": "如果可以临时出发旅行，你会选城市还是自然？",
}

# 每人每日可建立的匹配（“机会”）上限。remaining = 上限 - 今日已建数。
DAILY_OPPORTUNITY_LIMIT = 10


def _start_of_today_utc() -> datetime:
    now = datetime.now(UTC)
    return now.replace(hour=0, minute=0, second=0, microsecond=0)


def _matches_created_today(session: Session, viewer_id: str) -> int:
    """该 viewer 今日（UTC 自然日）作为发起方已建立的 Match 数。"""
    return (
        session.scalar(
            select(func.count())
            .select_from(Match)
            .where(
                Match.user_a_id == viewer_id,
                Match.created_at >= _start_of_today_utc(),
            )
        )
        or 0
    )


def _remaining_daily(session: Session, viewer_id: str) -> int:
    used = _matches_created_today(session, viewer_id)
    return max(0, DAILY_OPPORTUNITY_LIMIT - used)


def _public_from_match(
    session: Session, viewer: User, match: Match, *, remaining: int
) -> PublicRecommendation:
    """由一条已存在的 Match 记录重建对外推荐（用于复用既有匹配）。"""
    candidate = session.get(User, match.user_b_id)
    facts = match.recommendation_facts or {}
    internal = InternalMatchResult(
        candidate_id=match.user_b_id,
        relationship_type=match.relationship_type,
        directional_relation=facts.get("directional_relation", ""),
        element_score=match.element_score,
        strength_score=match.strength_score,
        mode_score=match.mode_score,
        goal_score=match.goal_score,
        internal_match_score=match.internal_match_score,
        keywords=facts.get("keywords", []),
        reason=facts.get("reason", ""),
    )
    return PublicRecommendation.from_internal(
        internal,
        viewer_day_master=viewer.bazi_profile.day_master,
        candidate_day_master=candidate.bazi_profile.day_master,
        avatar_key=candidate.avatar_key,
        icebreaker=ICEBREAKERS[candidate.bazi_profile.day_element],
        remaining=remaining,
        match_id=match.id,
    )


def next_recommendation(session: Session, viewer_id: str) -> PublicRecommendation:
    viewer = session.get(User, viewer_id)
    if viewer is None or viewer.bazi_profile is None:
        raise ValueError("viewer profile is incomplete")
    candidates = list(
        session.scalars(
            select(User).where(User.is_demo.is_(True), User.id != viewer_id)
        )
    )
    if not candidates:
        raise ValueError("no recommendation candidates")

    # 该 viewer 已建过 Match 的候选（按 user_b_id），用于轮换时排除。
    already_matched = set(
        session.scalars(
            select(Match.user_b_id).where(Match.user_a_id == viewer_id)
        )
    )

    remaining_candidates = [c for c in candidates if c.id not in already_matched]

    # 所有候选都推荐过：复用最早建立的一条 Match，并把 remaining 置 0，
    # 作为“没有新的人可推荐”的明确信号（路由层无需再报 404，保持前端可继续展示）。
    if not remaining_candidates:
        earliest = session.scalars(
            select(Match)
            .where(Match.user_a_id == viewer_id)
            .order_by(Match.created_at.asc(), Match.id.asc())
        ).first()
        if earliest is not None:
            return _public_from_match(session, viewer, earliest, remaining=0)
        # 理论上不会到这里（有 already_matched 却查不到记录），兜底为报错转 404。
        raise ValueError("no recommendation candidates")

    ranked = []
    for candidate in remaining_candidates:
        result = score_pair(
            candidate_id=candidate.id,
            viewer_element=viewer.bazi_profile.day_element,
            viewer_strength=viewer.bazi_profile.strength_type,
            viewer_mode=viewer.relationship_mode,
            viewer_goal=viewer.relationship_goal,
            candidate_element=candidate.bazi_profile.day_element,
            candidate_strength=candidate.bazi_profile.strength_type,
            candidate_goal=candidate.relationship_goal,
        )
        ranked.append((result.internal_match_score, candidate, result))
    # 在“未推荐过”的候选里按分数取下一个（分数相同用 id 稳定排序）。
    _, candidate, result = max(ranked, key=lambda item: (item[0], item[1].id))

    match = Match(
        user_a_id=viewer.id,
        user_b_id=candidate.id,
        relationship_type=result.relationship_type,
        element_score=result.element_score,
        strength_score=result.strength_score,
        mode_score=result.mode_score,
        goal_score=result.goal_score,
        internal_match_score=result.internal_match_score,
        recommendation_facts={
            "directional_relation": result.directional_relation,
            "keywords": result.keywords,
            "reason": result.reason,
        },
    )
    session.add(match)
    try:
        session.commit()
    except IntegrityError:
        # 唯一约束 uq_match_pair 命中（如并发下同对已被创建）：回滚并复用既有记录。
        session.rollback()
        match = session.scalars(
            select(Match).where(
                Match.user_a_id == viewer.id, Match.user_b_id == candidate.id
            )
        ).one()
    else:
        session.refresh(match)

    return PublicRecommendation.from_internal(
        result,
        viewer_day_master=viewer.bazi_profile.day_master,
        candidate_day_master=candidate.bazi_profile.day_master,
        avatar_key=candidate.avatar_key,
        icebreaker=ICEBREAKERS[candidate.bazi_profile.day_element],
        remaining=_remaining_daily(session, viewer.id),
        match_id=match.id,
    )
