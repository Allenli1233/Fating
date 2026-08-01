from fastapi import APIRouter

from app.modules.bazi.schemas import BirthInput, ChartResult
from app.modules.bazi.service import calculate_chart


router = APIRouter(prefix="/api/onboarding", tags=["onboarding"])


@router.post("/birth-profile", response_model=ChartResult)
def create_birth_profile(payload: BirthInput) -> ChartResult:
    return calculate_chart(payload)

