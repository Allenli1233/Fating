"""points 模块路由（PRD 9 积分）。

- GET  /api/points/balance  查询当前积分余额（需登录）
- POST /api/points/redeem   用积分兑换推荐次数（需登录）
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.core.security import get_current_user
from app.models.entities import User
from app.modules.points.schemas import BalanceRead, RedeemRequest, RedeemResult
from app.modules.points.service import (
    InsufficientPointsError,
    get_balance,
    redeem,
)


router = APIRouter(prefix="/api/points", tags=["points"])


@router.get("/balance", response_model=BalanceRead)
def read_balance(
    current_user: User = Depends(get_current_user),
) -> BalanceRead:
    return BalanceRead(points_balance=get_balance(current_user))


@router.post("/redeem", response_model=RedeemResult)
def redeem_points(
    payload: RedeemRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> RedeemResult:
    try:
        balance, granted = redeem(session, current_user, payload.package)
    except InsufficientPointsError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return RedeemResult(points_balance=balance, recommendations_granted=granted)
