from pydantic import BaseModel


class SessionRead(BaseModel):
    user_id: str
    token: str
