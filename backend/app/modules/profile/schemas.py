from typing import Any, Literal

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
    # user_id 已移除：申诉归属由令牌中的当前用户决定，不能由客户端指定
    requested_changes: dict[str, Any]
    reason: str = Field(min_length=4, max_length=500)


class AppealRead(BaseModel):
    id: str
    status: str
    requested_changes: dict[str, Any]


class ProfileUpdate(BaseModel):
    nickname: str = Field(min_length=2, max_length=20)
    age: int = Field(ge=18, le=80)
    city: str = Field(min_length=1, max_length=100)
    avatar_key: str = Field(min_length=1, max_length=100)
    relationship_goal: Literal["friends", "local", "emotional", "romance"]
    relationship_mode: Literal["gentle", "resonance", "growth", "spark", "explore"]
    interests: list[str] = Field(default_factory=list, max_length=10)
    visibility: dict[str, bool] = Field(default_factory=dict)


class UserProfileRead(BaseModel):
    user_id: str
    nickname: str
    age: int
    city: str
    avatar_key: str
    relationship_goal: str
    relationship_mode: str
    interests: list[str]
    visibility: dict[str, bool]
    completion_score: int
    points_balance: int

