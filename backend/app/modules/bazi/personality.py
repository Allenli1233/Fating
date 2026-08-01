from app.modules.bazi.schemas import PersonalityProfile
from app.modules.bazi.templates import PERSONALITY_CONTENT, PERSONALITY_NAMES

DAY_MASTER_ELEMENT = {
    "甲": "木", "乙": "木", "丙": "火", "丁": "火", "戊": "土",
    "己": "土", "庚": "金", "辛": "金", "壬": "水", "癸": "水",
}


def personality_for(day_master: str, strength_type: str) -> PersonalityProfile:
    try:
        name = PERSONALITY_NAMES[(day_master, strength_type)]
        content = PERSONALITY_CONTENT[(day_master, strength_type)]
    except KeyError as exc:
        raise ValueError("unsupported day master or strength type") from exc
    return PersonalityProfile(
        code=f"{day_master}-{strength_type}",
        name=name,
        summary=content["summary"],
        relationship_energy=content["relationship_energy"],
        communication_tip=content["communication_tip"],
    )
