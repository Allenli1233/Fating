"""social 模块路由（M4，PRD 3.8 / 4.6）。

身份一律取自令牌（get_current_user），不接受客户端自报 user_id。
成员校验失败 -> 403；资源不存在 -> 404。
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.core.security import get_current_user
from app.models.entities import User
from app.modules.social.schemas import (
    ContinueResponse,
    MatchEndResponse,
    ReportCreate,
    StatusResponse,
)
from app.modules.social.service import (
    block_user,
    continue_match,
    end_match,
    report_user,
)

router = APIRouter(prefix="/api", tags=["social"])


@router.post("/matches/{match_id}/end", response_model=MatchEndResponse)
def end_match_endpoint(
    match_id: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> MatchEndResponse:
    try:
        match = end_match(session, match_id, current_user.id)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return MatchEndResponse(status=match.status)


@router.post("/users/{user_id}/block", response_model=StatusResponse)
def block_user_endpoint(
    user_id: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> StatusResponse:
    try:
        block_user(session, current_user.id, user_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return StatusResponse(status="blocked")


@router.post("/users/{user_id}/report", response_model=StatusResponse)
def report_user_endpoint(
    user_id: str,
    payload: ReportCreate,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> StatusResponse:
    try:
        report_user(session, current_user.id, user_id, payload.reason)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return StatusResponse(status="reported")


@router.post("/matches/{match_id}/continue", response_model=ContinueResponse)
def continue_match_endpoint(
    match_id: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> ContinueResponse:
    try:
        both_continued, status_value = continue_match(
            session, match_id, current_user.id
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return ContinueResponse(both_continued=both_continued, status=status_value)
