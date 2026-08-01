import pytest

from app.modules.matching.rules import (
    _strength_score,
    relationship_between,
    score_pair,
    weighted_total,
)
from app.modules.matching.schemas import InternalMatchResult, PublicRecommendation


def test_weighted_total_uses_prd_weights():
    score = weighted_total(element=80, strength=60, mode=90, goal=100)

    assert score == pytest.approx(80 * 0.45 + 60 * 0.25 + 90 * 0.20 + 100 * 0.10)


@pytest.mark.parametrize(
    ("viewer", "candidate", "expected"),
    [
        ("wood", "fire", "i_generate"),
        ("wood", "water", "generate_me"),
        ("wood", "earth", "i_control"),
        ("wood", "metal", "control_me"),
        ("wood", "wood", "same"),
    ],
)
def test_relationship_is_directional(viewer, candidate, expected):
    assert relationship_between(viewer, candidate) == expected


def test_public_recommendation_hides_internal_score():
    internal = InternalMatchResult(
        candidate_id="candidate-1",
        relationship_type="growth",
        directional_relation="control_me",
        element_score=75,
        strength_score=80,
        mode_score=90,
        goal_score=100,
        internal_match_score=82.75,
        keywords=["彼此推动", "保持边界", "共同成长"],
        reason="你们容易带来新的视角。",
    )

    payload = PublicRecommendation.from_internal(
        internal,
        viewer_day_master="戊",
        candidate_day_master="甲",
        avatar_key="wood-forest",
        icebreaker="你更喜欢计划好的旅行，还是随心出发？",
        remaining=9,
    ).model_dump()

    assert "internal_match_score" not in payload
    assert payload["candidate_day_master"] == "甲"
    assert len(payload["keywords"]) == 3


class TestStrengthScore:
    """_strength_score：弱身与强身对不同生克关系有不同偏好，异强弱再 +5（封顶 100）。"""

    def test_weak_viewer_prefers_being_generated(self):
        # 弱身最偏好“被生”(generate_me)=100，同强弱不加分。
        assert _strength_score("weak", "weak", "generate_me") == 100

    def test_strong_viewer_prefers_generating(self):
        # 强身最偏好“我生”(i_generate)=95，同强弱不加分。
        assert _strength_score("strong", "strong", "i_generate") == 95

    def test_different_strength_adds_five(self):
        # weak+same 基准 90，异强弱 +5 -> 95。
        assert _strength_score("weak", "strong", "same") == 95

    def test_bonus_capped_at_100(self):
        # weak+generate_me 基准已是 100，+5 不得越过 100。
        assert _strength_score("weak", "strong", "generate_me") == 100


class TestScorePair:
    def test_score_pair_full_alignment_is_high(self):
        # 弱身 viewer 遇到“被生”且模式/目标全对齐：各项均满配。
        result = score_pair(
            candidate_id="c1",
            viewer_element="wood",
            viewer_strength="weak",
            viewer_mode="gentle",
            viewer_goal="romance",
            candidate_element="water",  # water 生 wood -> generate_me
            candidate_strength="strong",
            candidate_goal="romance",
        )
        assert result.directional_relation == "generate_me"
        assert result.element_score == 92
        assert result.strength_score == 100  # weak+generate_me=100，异强弱封顶
        assert result.mode_score == 100  # gentle 覆盖 generate_me
        assert result.goal_score == 100  # 目标一致
        assert result.internal_match_score == pytest.approx(
            92 * 0.45 + 100 * 0.25 + 100 * 0.20 + 100 * 0.10
        )
        assert len(result.keywords) == 3

    def test_score_pair_mode_and_goal_mismatch_lower_scores(self):
        result = score_pair(
            candidate_id="c2",
            viewer_element="wood",
            viewer_strength="weak",
            viewer_mode="resonance",  # 只覆盖 same，不覆盖 generate_me
            viewer_goal="romance",
            candidate_element="water",  # generate_me
            candidate_strength="strong",
            candidate_goal="friends",  # 目标不一致
        )
        assert result.directional_relation == "generate_me"
        assert result.mode_score == 65
        assert result.goal_score == 55

