import pytest

from app.models.entities import Match, User
from app.modules.reports.service import (
    ConsentRequired,
    LockedReport,
    create_demo_payment,
    generate_report,
    relationship_report,
    request_synastry,
    demo_accept_synastry,
)


PERSONALITY_FACTS = {
    "personality_name": "参天甲木",
    "day_master": "甲",
    "strength_type": "strong",
}


def timeout_llm(_task_type, _facts):
    raise TimeoutError("model timed out")


def test_timeout_returns_template():
    report = generate_report(
        "personality_report", PERSONALITY_FACTS, llm_generate=timeout_llm
    )

    assert report.source == "template"
    assert report.content["personality_name"] == "参天甲木"
    assert report.content["disclaimer"]


def make_match(db_session):
    user_a = User(
        nickname="阿遥", age=26, gender="female", city="成都",
        avatar_key="earth", relationship_goal="friends",
        relationship_mode="gentle", profile_tags=[], profile_visibility={},
    )
    user_b = User(
        nickname="林屿", age=27, gender="male", city="成都",
        avatar_key="wood", relationship_goal="friends",
        relationship_mode="growth", profile_tags=[], profile_visibility={}, is_demo=True,
    )
    db_session.add_all([user_a, user_b])
    db_session.flush()
    match = Match(
        user_a_id=user_a.id,
        user_b_id=user_b.id,
        relationship_type="互相推动",
        element_score=80,
        strength_score=75,
        mode_score=90,
        goal_score=100,
        internal_match_score=82,
        recommendation_facts={"keywords": ["彼此推动", "保持边界", "共同成长"]},
    )
    db_session.add(match)
    db_session.commit()
    return user_a, user_b, match


def test_relationship_report_requires_both_consents(db_session):
    user_a, _, match = make_match(db_session)
    request_synastry(db_session, match.id, user_a.id)

    with pytest.raises(ConsentRequired):
        relationship_report(db_session, match.id, user_a.id)


def test_demo_accept_unlocks_shared_relationship_report(db_session):
    user_a, user_b, match = make_match(db_session)
    request_synastry(db_session, match.id, user_a.id)
    # 新签名：调用方为真实成员 user_a，自动替 demo 对方 user_b 接受合盘。
    demo_accept_synastry(db_session, match.id, user_a.id)

    report_a = relationship_report(db_session, match.id, user_a.id)
    report_b = relationship_report(db_session, match.id, user_b.id)

    assert report_a.report_id == report_b.report_id
    assert report_a.content == report_b.content


def test_locked_report_requires_demo_payment(db_session):
    user_a, _, _ = make_match(db_session)

    with pytest.raises(LockedReport):
        generate_report("career_report", {"user_id": user_a.id}, session=db_session)

    create_demo_payment(db_session, user_a.id, "career_report", 990)
    report = generate_report("career_report", {"user_id": user_a.id}, session=db_session)
    assert report.content["is_demo_unlock"] is True

