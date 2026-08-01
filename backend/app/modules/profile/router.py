from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.core.security import get_current_user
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
    user_id: str,
    payload: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> UserProfileRead:
    # 身份由令牌决定：只能修改自己的资料，path 里的 user_id 必须与当前用户一致，否则视为越权
    if user_id != current_user.id:
        raise HTTPException(status_code=403, detail="cannot edit another user's profile")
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
    payload: AppealCreate,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> AppealRead:
    try:
        # 申诉归属由令牌决定，不再由客户端自报 user_id（修申诉归属越权）
        appeal = create_change_appeal(
            session, current_user.id, payload.requested_changes, payload.reason
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return AppealRead(
        id=appeal.id,
        status=appeal.status,
        requested_changes=appeal.requested_changes,
    )

