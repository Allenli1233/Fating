from datetime import date, datetime, time
from typing import Literal

from pydantic import BaseModel, Field, model_validator


TimePeriod = Literal["exact", "morning", "afternoon", "unknown"]


class BirthInput(BaseModel):
    # 身份不再由客户端自报：user_id 字段已移除，命盘归属由令牌中的当前用户决定
    birth_date: date
    exact_time: time | None = None
    time_period: TimePeriod
    city: str = Field(min_length=1, max_length=100)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    gender: str

    @model_validator(mode="after")
    def exact_period_requires_time(self) -> "BirthInput":
        if self.time_period == "exact" and self.exact_time is None:
            raise ValueError("exact_time is required when time_period is exact")
        return self


class ResolvedTime(BaseModel):
    local_time: time
    accuracy: Literal["exact", "estimated"]


class PersonalityProfile(BaseModel):
    code: str
    name: str
    summary: str
    relationship_energy: str
    communication_tip: str


class ChartResult(BaseModel):
    resolved_local_time: datetime
    true_solar_time: datetime
    time_accuracy: str
    four_pillars: dict[str, str]
    day_master: str
    day_element: str
    yin_yang: str
    five_elements: dict[str, int]
    strength_type: str
    personality: PersonalityProfile
    calculation_version: str

