from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.modules.profile.schemas import AppealCreate, AppealRead, CompletionResult, ProfileSnapshot
from app.modules.profile.completion import calculate_completion
from app.modules.profile.service import create_change_appeal


router = APIRouter(prefix="/api/profile", tags=["profile"])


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

