from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


def new_id() -> str:
    return str(uuid4())


def utc_now() -> datetime:
    return datetime.now(UTC)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    nickname: Mapped[str] = mapped_column(String(50))
    age: Mapped[int] = mapped_column(Integer)
    gender: Mapped[str] = mapped_column(String(20))
    city: Mapped[str] = mapped_column(String(100))
    avatar_key: Mapped[str] = mapped_column(String(100))
    relationship_goal: Mapped[str] = mapped_column(String(50))
    relationship_mode: Mapped[str] = mapped_column(String(50))
    profile_tags: Mapped[list[str]] = mapped_column(JSON, default=list)
    profile_visibility: Mapped[dict[str, bool]] = mapped_column(JSON, default=dict)
    profile_completion: Mapped[int] = mapped_column(Integer, default=0)
    points_balance: Mapped[int] = mapped_column(Integer, default=0)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, index=True)

    bazi_profile: Mapped[BaziProfile] = relationship(
        back_populates="user", cascade="all, delete-orphan", uselist=False
    )


class BaziProfile(Base):
    __tablename__ = "bazi_profiles"

    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    birth_date: Mapped[str] = mapped_column(String(10))
    resolved_birth_time: Mapped[str] = mapped_column(String(8))
    birth_city: Mapped[str] = mapped_column(String(100))
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    time_accuracy: Mapped[str] = mapped_column(String(20))
    four_pillars: Mapped[dict[str, str]] = mapped_column(JSON)
    day_master: Mapped[str] = mapped_column(String(10))
    day_element: Mapped[str] = mapped_column(String(10), index=True)
    yin_yang: Mapped[str] = mapped_column(String(10))
    strength_type: Mapped[str] = mapped_column(String(10), index=True)
    five_elements: Mapped[dict[str, int]] = mapped_column(JSON)
    calculation_version: Mapped[str] = mapped_column(String(30), default="hackathon-v1")

    user: Mapped[User] = relationship(back_populates="bazi_profile")


class Match(Base):
    __tablename__ = "matches"
    __table_args__ = (
        UniqueConstraint("user_a_id", "user_b_id", name="uq_match_pair"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_a_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    user_b_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    relationship_type: Mapped[str] = mapped_column(String(50))
    element_score: Mapped[float] = mapped_column(Float)
    strength_score: Mapped[float] = mapped_column(Float)
    mode_score: Mapped[float] = mapped_column(Float)
    goal_score: Mapped[float] = mapped_column(Float)
    internal_match_score: Mapped[float] = mapped_column(Float)
    recommendation_facts: Mapped[dict[str, Any]] = mapped_column(JSON)
    reveal_stage: Mapped[str] = mapped_column(String(30), default="anonymous")
    status: Mapped[str] = mapped_column(String(30), default="active")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class Conversation(Base):
    __tablename__ = "conversations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id"), unique=True)
    valid_message_count: Mapped[int] = mapped_column(Integer, default=0)
    reveal_stage: Mapped[str] = mapped_column(String(30), default="anonymous")
    user_a_continue: Mapped[bool] = mapped_column(Boolean, default=False)
    user_b_continue: Mapped[bool] = mapped_column(Boolean, default=False)
    bot_cursor: Mapped[int] = mapped_column(Integer, default=0)
    expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    conversation_id: Mapped[str] = mapped_column(ForeignKey("conversations.id"), index=True)
    sender_id: Mapped[str] = mapped_column(String(36))
    text: Mapped[str] = mapped_column(Text)
    source: Mapped[str] = mapped_column(String(20), default="user")
    is_valid: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class Consent(Base):
    __tablename__ = "consents"
    __table_args__ = (UniqueConstraint("match_id", "user_id", name="uq_consent_match_user"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id"), index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    decision: Mapped[str] = mapped_column(String(20), default="pending")
    decided_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class GeneratedReport(Base):
    __tablename__ = "generated_reports"
    __table_args__ = (
        UniqueConstraint(
            "input_hash", "task_type", "prompt_version", name="uq_generated_report_cache"
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    input_hash: Mapped[str] = mapped_column(String(64))
    task_type: Mapped[str] = mapped_column(String(40))
    prompt_version: Mapped[str] = mapped_column(String(30))
    source: Mapped[str] = mapped_column(String(20))
    moderation_status: Mapped[str] = mapped_column(String(20), default="approved")
    content: Mapped[dict[str, Any]] = mapped_column(JSON)


class CompletionReward(Base):
    __tablename__ = "completion_rewards"
    __table_args__ = (UniqueConstraint("user_id", "milestone", name="uq_reward_user_milestone"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    milestone: Mapped[int] = mapped_column(Integer)
    points: Mapped[int] = mapped_column(Integer)


class PointLedger(Base):
    __tablename__ = "point_ledger"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    delta: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str] = mapped_column(String(50))
    reference_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class DemoPayment(Base):
    __tablename__ = "demo_payments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    report_type: Mapped[str] = mapped_column(String(40))
    display_price_cents: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20), default="success")
    is_demo: Mapped[bool] = mapped_column(Boolean, default=True)


class Block(Base):
    __tablename__ = "blocks"
    __table_args__ = (
        UniqueConstraint("blocker_id", "blocked_id", name="uq_block_pair"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    blocker_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    blocked_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class AbuseReport(Base):
    __tablename__ = "abuse_reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    reporter_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    reported_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class ProfileChangeAppeal(Base):
    __tablename__ = "profile_change_appeals"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    requested_changes: Mapped[dict[str, Any]] = mapped_column(JSON)
    reason: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
