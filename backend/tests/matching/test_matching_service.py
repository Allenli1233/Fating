"""matching 服务层：推荐轮换 + 每日额度 + 候选耗尽信号。"""

from datetime import timedelta

import pytest
from sqlalchemy import select

from app.models.entities import BaziProfile, Match, User
from app.modules.demo.seed import seed_demo_users
from app.modules.matching.service import (
    DAILY_OPPORTUNITY_LIMIT,
    next_recommendation,
)


def _make_viewer(session) -> User:
    viewer = User(
        nickname="体验者",
        age=27,
        gender="female",
        city="北京",
        avatar_key="wood-forest",
        relationship_goal="romance",
        relationship_mode="explore",  # explore 覆盖所有关系，模式分稳定
        profile_tags=[],
        profile_visibility={},
        profile_completion=60,
        points_balance=0,
        is_demo=False,
    )
    viewer.bazi_profile = BaziProfile(
        birth_date="1998-04-16",
        resolved_birth_time="10:30:00",
        birth_city="北京",
        latitude=39.9,
        longitude=116.4,
        time_accuracy="exact",
        four_pillars={"year": "甲子", "month": "丙寅", "day": "乙辰", "hour": "戊辰"},
        day_master="乙",
        day_element="wood",
        yin_yang="yin",
        strength_type="weak",
        five_elements={"wood": 2, "fire": 1, "earth": 2, "metal": 1, "water": 2},
    )
    session.add(viewer)
    session.commit()
    session.refresh(viewer)
    return viewer


def test_rotation_returns_distinct_candidates(db_session):
    candidates = seed_demo_users(db_session)
    viewer = _make_viewer(db_session)

    seen = []
    for _ in range(len(candidates)):
        rec = next_recommendation(db_session, viewer.id)
        seen.append(rec.candidate_id)

    # 每次“换一个人”都给不同的候选，直到全部推荐过。
    assert len(seen) == len(candidates)
    assert len(set(seen)) == len(candidates)
    assert set(seen) == {c.id for c in candidates}


def test_rotation_creates_one_match_per_candidate(db_session):
    candidates = seed_demo_users(db_session)
    viewer = _make_viewer(db_session)

    for _ in range(len(candidates)):
        next_recommendation(db_session, viewer.id)

    all_matches = list(
        db_session.scalars(select(Match).where(Match.user_a_id == viewer.id))
    )
    assert len(all_matches) == len(candidates)
    # user_b_id 无重复：没有对同一个人重复建 Match。
    assert len({m.user_b_id for m in all_matches}) == len(candidates)


def test_remaining_daily_counts_down_from_limit(db_session):
    candidates = seed_demo_users(db_session)
    viewer = _make_viewer(db_session)

    remainings = []
    for _ in range(len(candidates)):
        rec = next_recommendation(db_session, viewer.id)
        remainings.append(rec.remaining_daily_opportunities)

    # 第 n 次推荐后，今日已建 n 条，剩余 = 上限 - n。
    expected = [DAILY_OPPORTUNITY_LIMIT - (i + 1) for i in range(len(candidates))]
    assert remainings == expected


def test_exhausted_candidates_reuse_earliest_with_zero_remaining(db_session):
    candidates = seed_demo_users(db_session)
    viewer = _make_viewer(db_session)

    first = next_recommendation(db_session, viewer.id)
    first_candidate = first.candidate_id
    first_match_id = first.match_id

    # 把剩余候选全部推荐完。
    for _ in range(len(candidates) - 1):
        next_recommendation(db_session, viewer.id)

    match_total_before = len(
        list(db_session.scalars(select(Match).where(Match.user_a_id == viewer.id)))
    )

    # 候选耗尽：复用最早的一条 Match，remaining 置 0，不新建 Match。
    exhausted = next_recommendation(db_session, viewer.id)
    assert exhausted.remaining_daily_opportunities == 0
    assert exhausted.candidate_id == first_candidate
    assert exhausted.match_id == first_match_id

    match_total_after = len(
        list(db_session.scalars(select(Match).where(Match.user_a_id == viewer.id)))
    )
    assert match_total_after == match_total_before


def test_daily_count_ignores_matches_from_previous_days(db_session):
    """今日额度只数今天：把一条 Match 的 created_at 挪到昨天后不应计入。"""
    seed_demo_users(db_session)
    viewer = _make_viewer(db_session)

    rec = next_recommendation(db_session, viewer.id)
    assert rec.remaining_daily_opportunities == DAILY_OPPORTUNITY_LIMIT - 1

    match = db_session.scalars(
        select(Match).where(Match.user_a_id == viewer.id)
    ).one()
    match.created_at = match.created_at - timedelta(days=1)
    db_session.commit()

    # 昨天那条不计入今日；今天再推一个新的，剩余应回到 上限-1。
    rec2 = next_recommendation(db_session, viewer.id)
    assert rec2.candidate_id != rec.candidate_id
    assert rec2.remaining_daily_opportunities == DAILY_OPPORTUNITY_LIMIT - 1


def test_incomplete_viewer_raises(db_session):
    with pytest.raises(ValueError):
        next_recommendation(db_session, "does-not-exist")
