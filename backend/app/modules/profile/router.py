from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.models.entities import User
from app.modules.profile.schemas import (
    AppealCreate,
    AppealRead,
    CompletionResult,
    ProfileSnapshot,
    ProfileUpdate,
    UserProfileRead,
)
from app.modules.profile.completion import calculate_completion
from app.modules.profile.service import create_change_appeal, update_user_profile


router = APIRouter(prefix="/api/profile", tags=["profile"])


@router.put("/{user_id}", response_model=UserProfileRead)
def update_profile(
    user_id: str, payload: ProfileUpdate, session: Session = Depends(get_session)
) -> UserProfileRead:
    user = session.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="user not found")
    completion = update_user_profile(session, user, payload)
    return UserProfileRead(
        user_id=user.id,
        nickname=user.nickname,
        age=user.age,
        city=user.city,
        avatar_key=user.avatar_key,
        relationship_goal=user.relationship_goal,
        relationship_mode=user.relationship_mode,
        interests=user.profile_tags,
        visibility=user.profile_visibility,
        completion_score=completion,
        points_balance=user.points_balance,
    )


@router.post("/completion", response_model=CompletionResult)
def profile_completion(payload: ProfileSnapshot) -> CompletionResult:
    return calculate_completion(payload)


@router.post("/change-appeals", response_model=AppealRead)
def submit_change_appeal(
    payload: AppealCreate, session: Session = Depends(get_session)
) -> AppealRead:
    try:
        appeal = create_change_appeal(
            session, payload.user_id, payload.requested_changes, payload.reason
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return AppealRead(
        id=appeal.id,
        status=appeal.status,
        requested_changes=appeal.requested_changes,
    )

