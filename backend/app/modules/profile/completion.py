from app.modules.profile.schemas import CompletionResult, ProfileSnapshot


FIELD_WEIGHTS = {
    "birth_date": 5,
    "birth_time": 5,
    "birth_city": 5,
    "gender": 5,
    "nickname": 5,
    "avatar_key": 10,
    "age": 5,
    "city": 5,
    "relationship_goal": 10,
    "relationship_mode": 5,
    "target_type": 5,
    "headline": 5,
    "bio": 5,
    "interests": 5,
    "communication_style": 5,
    "education": 5,
    "profession": 5,
    "relationship_status": 5,
}
PRIVATE_FIELDS = {"birth_date", "birth_time", "birth_city"}


def _is_complete(field: str, value: object) -> bool:
    if field == "interests":
        return len({str(item).strip() for item in value or [] if str(item).strip()}) >= 3
    if isinstance(value, str):
        return bool(value.strip()) and len(set(value.strip())) > 1
    return value is not None


def calculate_completion(snapshot: ProfileSnapshot) -> CompletionResult:
    raw = snapshot.model_dump()
    score = 0
    missing: list[str] = []
    public: dict[str, object] = {}
    for field, weight in FIELD_WEIGHTS.items():
        value = raw[field]
        if _is_complete(field, value):
            score += weight
            if field not in PRIVATE_FIELDS and snapshot.visibility.get(field, True):
                public[field] = value
        else:
            missing.append(field)
    return CompletionResult(
        score=score,
        missing_fields=missing,
        public_profile=public,
    )

