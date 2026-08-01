from pydantic import BaseModel, Field


class InternalMatchResult(BaseModel):
    candidate_id: str
    relationship_type: str
    directional_relation: str
    element_score: float
    strength_score: float
    mode_score: float
    goal_score: float
    internal_match_score: float
    keywords: list[str] = Field(min_length=3, max_length=3)
    reason: str


class PublicRecommendation(BaseModel):
    match_id: str | None = None
    candidate_id: str
    anonymous_avatar_key: str
    viewer_day_master: str
    candidate_day_master: str
    relationship_type: str
    directional_relation: str
    keywords: list[str]
    reason: str
    icebreaker: str
    remaining_daily_opportunities: int

    @classmethod
    def from_internal(
        cls,
        internal: InternalMatchResult,
        *,
        viewer_day_master: str,
        candidate_day_master: str,
        avatar_key: str,
        icebreaker: str,
        remaining: int,
        match_id: str | None = None,
    ) -> "PublicRecommendation":
        return cls(
            match_id=match_id,
            candidate_id=internal.candidate_id,
            anonymous_avatar_key=avatar_key,
            viewer_day_master=viewer_day_master,
            candidate_day_master=candidate_day_master,
            relationship_type=internal.relationship_type,
            directional_relation=internal.directional_relation,
            keywords=internal.keywords,
            reason=internal.reason,
            icebreaker=icebreaker,
            remaining_daily_opportunities=remaining,
        )

