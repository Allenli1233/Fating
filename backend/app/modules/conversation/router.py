from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.modules.conversation.schemas import ConversationRead, MessageCreate, MessageProgress
from app.modules.conversation.service import create_conversation, post_message, public_candidate_profile


router = APIRouter(prefix="/api", tags=["conversation"])


@router.post("/matches/{match_id}/conversation", response_model=ConversationRead)
def start_conversation(match_id: str, session: Session = Depends(get_session)) -> ConversationRead:
    try:
        conversation = create_conversation(session, match_id)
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
    session: Session = Depends(get_session),
) -> MessageProgress:
    try:
        return post_message(session, conversation_id, payload.sender_id, payload.text)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/conversations/{conversation_id}/profile")
def get_unlocked_profile(
    conversation_id: str,
    viewer_id: str = Query(),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    try:
        return public_candidate_profile(session, conversation_id, viewer_id)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc

