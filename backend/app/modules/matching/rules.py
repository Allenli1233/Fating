from app.modules.matching.schemas import InternalMatchResult


GENERATES = {
    "wood": "fire",
    "fire": "earth",
    "earth": "metal",
    "metal": "water",
    "water": "wood",
}
CONTROLS = {
    "wood": "earth",
    "earth": "water",
    "water": "fire",
    "fire": "metal",
    "metal": "wood",
}
RELATIONSHIP_COPY = {
    "same": ("同频共鸣", ["容易理解", "节奏相近", "共同探索"]),
    "i_generate": ("温和滋养", ["自然支持", "流动表达", "稳定陪伴"]),
    "generate_me": ("被理解与滋养", ["获得支持", "安心表达", "持续成长"]),
    "i_control": ("互相推动", ["行动明确", "彼此促进", "保持边界"]),
    "control_me": ("火花碰撞", ["新鲜视角", "激发潜力", "共同成长"]),
}
ELEMENT_SCORES = {
    "same": 78,
    "i_generate": 86,
    "generate_me": 92,
    "i_control": 74,
    "control_me": 68,
}
MODE_RELATIONS = {
    "gentle": {"i_generate", "generate_me"},
    "resonance": {"same"},
    "growth": {"i_control", "control_me"},
    "spark": {"control_me", "i_control"},
    "explore": set(RELATIONSHIP_COPY),
}


def weighted_total(*, element: float, strength: float, mode: float, goal: float) -> float:
    return element * 0.45 + strength * 0.25 + mode * 0.20 + goal * 0.10


def relationship_between(viewer: str, candidate: str) -> str:
    if viewer == candidate:
        return "same"
    if GENERATES[viewer] == candidate:
        return "i_generate"
    if GENERATES[candidate] == viewer:
        return "generate_me"
    if CONTROLS[viewer] == candidate:
        return "i_control"
    if CONTROLS[candidate] == viewer:
        return "control_me"
    raise ValueError("unsupported element relationship")


def _strength_score(viewer_strength: str, candidate_strength: str, relation: str) -> float:
    preferred = (
        {"generate_me": 100, "same": 90, "i_generate": 70, "i_control": 60, "control_me": 55}
        if viewer_strength == "weak"
        else {"i_generate": 95, "i_control": 90, "control_me": 82, "same": 72, "generate_me": 68}
    )
    score = preferred[relation]
    if viewer_strength != candidate_strength:
        score = min(100, score + 5)
    return score


def score_pair(
    *,
    candidate_id: str,
    viewer_element: str,
    viewer_strength: str,
    viewer_mode: str,
    viewer_goal: str,
    candidate_element: str,
    candidate_strength: str,
    candidate_goal: str,
) -> InternalMatchResult:
    relation = relationship_between(viewer_element, candidate_element)
    element_score = ELEMENT_SCORES[relation]
    strength_score = _strength_score(viewer_strength, candidate_strength, relation)
    mode_score = 100 if relation in MODE_RELATIONS.get(viewer_mode, set()) else 65
    goal_score = 100 if viewer_goal == candidate_goal else 55
    total = weighted_total(
        element=element_score,
        strength=strength_score,
        mode=mode_score,
        goal=goal_score,
    )
    label, keywords = RELATIONSHIP_COPY[relation]
    return InternalMatchResult(
        candidate_id=candidate_id,
        relationship_type=label,
        directional_relation=relation,
        element_score=element_score,
        strength_score=strength_score,
        mode_score=mode_score,
        goal_score=goal_score,
        internal_match_score=round(total, 2),
        keywords=keywords,
        reason=f"这段关系更可能呈现“{label}”的相处节奏，差异会成为了解彼此的新入口。",
    )

