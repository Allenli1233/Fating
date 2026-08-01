from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_session
from app.core.security import issue_token, require_admin
from app.models.entities import (
    AbuseReport,
    BaziProfile,
    Block,
    CompletionReward,
    Consent,
    Conversation,
    DemoPayment,
    GeneratedReport,
    Match,
    Message,
    PointLedger,
    ProfileChangeAppeal,
    User,
)
from app.modules.demo.seed import seed_demo_users


router = APIRouter(prefix="/api/demo", tags=["demo"])


@router.post("/reset")
def reset_demo(
    session: Session = Depends(get_session),
    _: None = Depends(require_admin),
) -> dict[str, object]:
    if not settings.demo_mode:
        raise HTTPException(status_code=404, detail="demo mode is disabled")
    for model in (
        Message,
        Conversation,
        Consent,
        GeneratedReport,
        DemoPayment,
        Match,
        CompletionReward,
        PointLedger,
        ProfileChangeAppeal,
        AbuseReport,
        Block,
        BaziProfile,
        User,
    ):
        session.execute(delete(model))
    session.commit()
    candidates = seed_demo_users(session)
    viewer = User(
        nickname="体验者",
        age=26,
        gender="female",
        city="成都",
        avatar_key="earth-mountain",
        relationship_goal="friends",
        relationship_mode="gentle",
        profile_tags=["电影", "散步", "咖啡"],
        profile_visibility={"nickname": True, "avatar": True, "tags": True, "city": True},
        profile_completion=55,
        points_balance=0,
        is_demo=False,
    )
    session.add(viewer)
    session.commit()
    session.refresh(viewer)
    return {
        "user": {"id": viewer.id, "nickname": viewer.nickname},
        "token": issue_token(viewer.id),
        "candidate_count": len(candidates),
    }

