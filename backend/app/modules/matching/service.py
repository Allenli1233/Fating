from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import Match, User
from app.modules.matching.rules import score_pair
from app.modules.matching.schemas import PublicRecommendation


ICEBREAKERS = {
    "wood": "如果周末多出半天空闲，你会选择去哪里走走？",
    "fire": "最近有什么事情让你突然觉得很有能量？",
    "earth": "你理想中的放松一天通常是什么样？",
    "metal": "最近有没有一件让你觉得很有质感的小事？",
    "water": "如果可以临时出发旅行，你会选城市还是自然？",
}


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

    ranked = []
    for candidate in candidates:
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
    session.commit()
    session.refresh(match)
    return PublicRecommendation.from_internal(
        result,
        viewer_day_master=viewer.bazi_profile.day_master,
        candidate_day_master=candidate.bazi_profile.day_master,
        avatar_key=candidate.avatar_key,
        icebreaker=ICEBREAKERS[candidate.bazi_profile.day_element],
        remaining=9,
        match_id=match.id,
    )

