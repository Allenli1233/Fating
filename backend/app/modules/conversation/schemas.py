from pydantic import BaseModel, Field


class ConversationRead(BaseModel):
    id: str
    match_id: str
    valid_message_count: int
    reveal_stage: str


class MessageCreate(BaseModel):
    # sender_id 已移除：发送者身份由令牌（current_user.id）决定，不能由客户端指定，
    # 否则任何人都能冒充他人发消息（越权）。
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

