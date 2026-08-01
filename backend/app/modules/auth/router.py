from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.core.security import issue_token
from app.models.entities import User
from app.modules.auth.schemas import SessionRead


router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/guest", response_model=SessionRead)
def create_guest_session(session: Session = Depends(get_session)) -> SessionRead:
    """创建一个匿名访客用户并签发会话令牌。

    产品是「先填出生信息」的匿名社交，无账号密码；前端在流程开始时调用一次，
    拿到 token 后所有后续请求通过 Authorization: Bearer 携带。占位字段会在
    排盘（birth-profile）与关系偏好（PUT /api/profile）步骤被真实数据覆盖。
    """
    user = User(
        nickname="体验者",
        age=18,
        gender="unknown",
        city="",
        avatar_key="pending",
        relationship_goal="friends",
        relationship_mode="gentle",
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    return SessionRead(user_id=user.id, token=issue_token(user.id))
