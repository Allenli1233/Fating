import pytest

from app.modules.matching.rules import relationship_between, weighted_total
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

