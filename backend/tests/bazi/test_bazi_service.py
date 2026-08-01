from datetime import date, time

import pytest

from app.modules.bazi.personality import personality_for
from app.modules.bazi.schemas import BirthInput
from app.modules.bazi.service import calculate_chart, resolve_birth_time


def test_unknown_time_is_deterministic():
    first = resolve_birth_time("user-1", date(1998, 4, 16), "unknown")
    second = resolve_birth_time("user-1", date(1998, 4, 16), "unknown")

    assert first == second
    assert first.accuracy == "estimated"


def test_exact_time_is_preserved():
    result = resolve_birth_time(
        "user-1", date(1998, 4, 16), "exact", exact_time=time(10, 30)
    )

    assert result.local_time == time(10, 30)
    assert result.accuracy == "exact"


@pytest.mark.parametrize(
    ("day_master", "strength", "expected"),
    [
        ("甲", "strong", "参天甲木"),
        ("癸", "weak", "晨露癸水"),
    ],
)
def test_personality_mapping(day_master, strength, expected):
    assert personality_for(day_master, strength).name == expected


DAY_MASTERS = list("甲乙丙丁戊己庚辛壬癸")


@pytest.mark.parametrize("day_master", DAY_MASTERS)
def test_same_day_master_strong_weak_summary_differ(day_master):
    """同一日主的身强 / 身弱应给出不同的 summary，不再按 5 元素共用一句。"""
    strong = personality_for(day_master, "strong")
    weak = personality_for(day_master, "weak")

    assert strong.summary != weak.summary


@pytest.mark.parametrize("day_master", DAY_MASTERS)
@pytest.mark.parametrize("strength", ["strong", "weak"])
def test_personality_new_fields_non_empty(day_master, strength):
    """20 型每一型的性格倾向、关系能量、沟通注意事项均非空。"""
    profile = personality_for(day_master, strength)

    assert profile.summary
    assert profile.relationship_energy
    assert profile.communication_tip


def test_same_element_different_day_master_summary_differ():
    """同为「木」元素的甲、乙不再共用同一句 summary。"""
    assert personality_for("甲", "strong").summary != personality_for("乙", "strong").summary


def test_chart_returns_four_pillars_and_version():
    result = calculate_chart(
        BirthInput(
            user_id="user-1",
            birth_date=date(1998, 4, 16),
            exact_time=time(10, 30),
            time_period="exact",
            city="成都",
            latitude=30.5728,
            longitude=104.0668,
            gender="female",
        )
    )

    assert set(result.four_pillars) == {"year", "month", "day", "hour"}
    assert result.day_master in "甲乙丙丁戊己庚辛壬癸"
    assert result.day_element in {"wood", "fire", "earth", "metal", "water"}
    assert result.strength_type in {"strong", "weak"}
    assert result.calculation_version == "hackathon-v1"
    assert result.true_solar_time != result.resolved_local_time

