from typing import Any

from pydantic import BaseModel, Field


class ProfileSnapshot(BaseModel):
    birth_date: str | None = None
    birth_time: str | None = None
    birth_city: str | None = None
    gender: str | None = None
    nickname: str | None = None
    avatar_key: str | None = None
    age: int | None = None
    city: str | None = None
    relationship_goal: str | None = None
    relationship_mode: str | None = None
    target_type: str | None = None
    headline: str | None = None
    bio: str | None = None
    interests: list[str] = Field(default_factory=list)
    communication_style: str | None = None
    education: str | None = None
    profession: str | None = None
    relationship_status: str | None = None
    visibility: dict[str, bool] = Field(default_factory=dict)


class CompletionResult(BaseModel):
    score: int
    missing_fields: list[str]
    public_profile: dict[str, Any]


class AppealCreate(BaseModel):
    user_id: str
    requested_changes: dict[str, Any]
    reason: str = Field(min_length=4, max_length=500)


class AppealRead(BaseModel):
    id: str
    status: str
    requested_changes: dict[str, Any]

