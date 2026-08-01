from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.core.security import get_current_user
from app.models.entities import User
from app.modules.conversation.schemas import ConversationRead, MessageCreate, MessageProgress
from app.modules.conversation.service import create_conversation, post_message, public_candidate_profile


router = APIRouter(prefix="/api", tags=["conversation"])


@router.post("/matches/{match_id}/conversation", response_model=ConversationRead)
def start_conversation(
    match_id: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> ConversationRead:
    try:
        # 身份取自令牌；service 会校验当前用户确实属于该 match，否则抛 PermissionError。
        conversation = create_conversation(session, match_id, current_user.id)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return ConversationRead(
        id=conversation.id,
        match_id=conversation.match_id,
        valid_message_count=conversation.valid_message_count,
        reveal_stage=conversation.reveal_stage,
    )


@router.post("/conversations/{conversation_id}/messages", response_model=MessageProgress)
def send_message(
    conversation_id: str,
    payload: MessageCreate,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> MessageProgress:
    try:
        # 发送者身份由令牌决定，取代此前客户端自报的 sender_id。
        return post_message(session, conversation_id, current_user.id, payload.text)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/conversations/{conversation_id}/profile")
def get_unlocked_profile(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    try:
        # 观察者身份由令牌决定，取代此前的 viewer_id 查询参数（IDOR 根因）。
        return public_candidate_profile(session, conversation_id, current_user.id)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
