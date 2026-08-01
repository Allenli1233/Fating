from dataclasses import dataclass
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import CompletionReward, PointLedger, ProfileChangeAppeal, User
from app.modules.profile.completion import calculate_completion
from app.modules.profile.schemas import ProfileSnapshot, ProfileUpdate


@dataclass(frozen=True)
class Reward:
    milestone: int
    points: int


MILESTONE_POINTS = {50: 5, 80: 10, 100: 20}
ALLOWED_APPEAL_FIELDS = {"birth_date", "birth_time", "birth_city", "gender"}


def update_user_profile(session: Session, user: User, payload: ProfileUpdate) -> int:
    user.nickname = payload.nickname
    user.age = payload.age
    user.city = payload.city
    user.avatar_key = payload.avatar_key
    user.relationship_goal = payload.relationship_goal
    user.relationship_mode = payload.relationship_mode
    user.profile_tags = payload.interests
    user.profile_visibility = payload.visibility
    snapshot = ProfileSnapshot(
        gender=user.gender,
        nickname=user.nickname,
        avatar_key=user.avatar_key,
        age=user.age,
        city=user.city,
        relationship_goal=user.relationship_goal,
        relationship_mode=user.relationship_mode,
        interests=user.profile_tags,
        visibility=user.profile_visibility,
    )
    completion = calculate_completion(snapshot).score
    apply_milestone_rewards(session, user, completion)
    return completion


def apply_milestone_rewards(
    session: Session, user: User, completion: int
) -> list[Reward]:
    existing = set(
        session.scalars(
            select(CompletionReward.milestone).where(CompletionReward.user_id == user.id)
        )
    )
    granted: list[Reward] = []
    for milestone, points in MILESTONE_POINTS.items():
        if completion < milestone or milestone in existing:
            continue
        session.add(CompletionReward(user_id=user.id, milestone=milestone, points=points))
        session.add(
            PointLedger(
                user_id=user.id,
                delta=points,
                reason="profile_completion",
                reference_id=str(milestone),
            )
        )
        user.points_balance += points
        granted.append(Reward(milestone=milestone, points=points))
    user.profile_completion = completion
    session.commit()
    return granted


def create_change_appeal(
    session: Session,
    user_id: str,
    requested_changes: dict[str, Any],
    reason: str,
) -> ProfileChangeAppeal:
    if not requested_changes or not set(requested_changes) <= ALLOWED_APPEAL_FIELDS:
        raise ValueError("appeal contains unsupported fields")
    appeal = ProfileChangeAppeal(
        user_id=user_id,
        requested_changes=requested_changes,
        reason=reason,
        status="pending",
    )
    session.add(appeal)
    session.commit()
    session.refresh(appeal)
    return appeal

