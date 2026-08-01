from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.models.entities import BaziProfile, User
from app.modules.bazi.schemas import BirthInput, ChartResult
from app.modules.bazi.service import calculate_chart


router = APIRouter(prefix="/api/onboarding", tags=["onboarding"])


@router.post("/birth-profile", response_model=ChartResult)
def create_birth_profile(
    payload: BirthInput, session: Session = Depends(get_session)
) -> ChartResult:
    user = session.get(User, payload.user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="user not found")
    chart = calculate_chart(payload)
    profile = session.get(BaziProfile, payload.user_id)
    if profile is None:
        profile = BaziProfile(user_id=payload.user_id)
        session.add(profile)
    profile.birth_date = payload.birth_date.isoformat()
    profile.resolved_birth_time = chart.resolved_local_time.time().isoformat()
    profile.birth_city = payload.city
    profile.latitude = payload.latitude
    profile.longitude = payload.longitude
    profile.time_accuracy = chart.time_accuracy
    profile.four_pillars = chart.four_pillars
    profile.day_master = chart.day_master
    profile.day_element = chart.day_element
    profile.yin_yang = chart.yin_yang
    profile.strength_type = chart.strength_type
    profile.five_elements = chart.five_elements
    profile.calculation_version = chart.calculation_version
    session.commit()
    return chart
