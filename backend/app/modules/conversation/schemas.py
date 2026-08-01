from pydantic import BaseModel, Field


class ConversationRead(BaseModel):
    id: str
    match_id: str
    valid_message_count: int
    reveal_stage: str


class MessageCreate(BaseModel):
    sender_id: str
    text: str = Field(min_length=1, max_length=1000)


class MessageProgress(BaseModel):
    conversation_id: str
    user_message_valid: bool
    bot_reply: str
    typing_delay_ms: int
    valid_message_count: int
    reveal_stage: str
    unlocked_profile: dict[str, object] | None = None


class ContinueRequest(BaseModel):
    user_id: str

