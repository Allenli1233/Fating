from datetime import date, datetime, time, timedelta
import hashlib
import math

from lunar_python import Solar

from app.modules.bazi.personality import personality_for
from app.modules.bazi.schemas import BirthInput, ChartResult, ResolvedTime


GAN_ELEMENT = {
    "甲": "wood", "乙": "wood", "丙": "fire", "丁": "fire", "戊": "earth",
    "己": "earth", "庚": "metal", "辛": "metal", "壬": "water", "癸": "water",
}
GAN_POLARITY = {
    "甲": "yang", "乙": "yin", "丙": "yang", "丁": "yin", "戊": "yang",
    "己": "yin", "庚": "yang", "辛": "yin", "壬": "yang", "癸": "yin",
}
ZH_ELEMENT = {
    "子": "water", "丑": "earth", "寅": "wood", "卯": "wood", "辰": "earth",
    "巳": "fire", "午": "fire", "未": "earth", "申": "metal", "酉": "metal",
    "戌": "earth", "亥": "water",
}
GENERATED_BY = {
    "wood": "water", "fire": "wood", "earth": "fire", "metal": "earth", "water": "metal",
}


def resolve_birth_time(
    user_id: str,
    birth_date: date,
    period: str,
    exact_time: time | None = None,
) -> ResolvedTime:
    if period == "exact":
        if exact_time is None:
            raise ValueError("exact_time is required")
        return ResolvedTime(local_time=exact_time, accuracy="exact")

    ranges = {
        "morning": (6 * 60, 6 * 60),
        "afternoon": (12 * 60, 6 * 60),
        "unknown": (0, 24 * 60),
    }
    if period not in ranges:
        raise ValueError("unsupported time period")
    start, minute_range = ranges[period]
    digest = hashlib.sha256(f"{user_id}|{birth_date.isoformat()}|{period}".encode()).digest()
    minute_of_day = start + int.from_bytes(digest[:4], "big") % minute_range
    return ResolvedTime(
        local_time=time(minute_of_day // 60, minute_of_day % 60),
        accuracy="estimated",
    )


def true_solar_datetime(local_dt: datetime, longitude: float, timezone_hours: int = 8) -> datetime:
    day_number = local_dt.timetuple().tm_yday
    angle = 2 * math.pi * (day_number - 81) / 364
    equation_of_time = 9.87 * math.sin(2 * angle) - 7.53 * math.cos(angle) - 1.5 * math.sin(angle)
    standard_meridian = 15 * timezone_hours
    longitude_correction = 4 * (longitude - standard_meridian)
    return local_dt + timedelta(minutes=equation_of_time + longitude_correction)


def _element_counts(pillars: dict[str, str]) -> dict[str, int]:
    counts = {"wood": 0, "fire": 0, "earth": 0, "metal": 0, "water": 0}
    for pillar in pillars.values():
        counts[GAN_ELEMENT[pillar[0]]] += 1
        counts[ZH_ELEMENT[pillar[1]]] += 1
    return counts


def _strength(day_element: str, counts: dict[str, int]) -> str:
    supportive = counts[day_element] + counts[GENERATED_BY[day_element]]
    return "strong" if supportive >= 4 else "weak"


def calculate_chart(data: BirthInput, user_id: str = "") -> ChartResult:
    # user_id 仅用于「未知/模糊时辰」的确定性推算种子，身份来自令牌而非请求体
    resolved = resolve_birth_time(
        user_id, data.birth_date, data.time_period, data.exact_time
    )
    local_dt = datetime.combine(data.birth_date, resolved.local_time)
    solar_dt = true_solar_datetime(local_dt, data.longitude)
    solar = Solar.fromYmdHms(
        solar_dt.year, solar_dt.month, solar_dt.day,
        solar_dt.hour, solar_dt.minute, solar_dt.second,
    )
    eight_char = solar.getLunar().getEightChar()
    pillars = {
        "year": eight_char.getYear(),
        "month": eight_char.getMonth(),
        "day": eight_char.getDay(),
        "hour": eight_char.getTime(),
    }
    day_master = eight_char.getDayGan()
    day_element = GAN_ELEMENT[day_master]
    counts = _element_counts(pillars)
    strength_type = _strength(day_element, counts)
    return ChartResult(
        resolved_local_time=local_dt,
        true_solar_time=solar_dt,
        time_accuracy=resolved.accuracy,
        four_pillars=pillars,
        day_master=day_master,
        day_element=day_element,
        yin_yang=GAN_POLARITY[day_master],
        five_elements=counts,
        strength_type=strength_type,
        personality=personality_for(day_master, strength_type),
        calculation_version="hackathon-v1",
    )

