from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.core.security import get_current_user
from app.models.entities import User
from app.modules.matching.schemas import PublicRecommendation
from app.modules.matching.service import next_recommendation


router = APIRouter(prefix="/api/recommendations", tags=["matching"])


@router.get("/next", response_model=PublicRecommendation)
def get_next_recommendation(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> PublicRecommendation:
    try:
        return next_recommendation(session, current_user.id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

