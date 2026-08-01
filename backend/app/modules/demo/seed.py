from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import BaziProfile, User


DEMO_PROFILES = (
    ("林屿", 26, "male", "成都", "wood-forest", "friends", "gentle", ["徒步", "摄影", "咖啡"], "甲", "wood", "yang", "strong"),
    ("南星", 24, "female", "长沙", "fire-spark", "romance", "spark", ["电影", "现场音乐", "旅行"], "丁", "fire", "yin", "weak"),
    ("迟山", 28, "male", "杭州", "earth-mountain", "emotional", "resonance", ["露营", "做饭", "阅读"], "戊", "earth", "yang", "strong"),
    ("白砚", 25, "female", "上海", "metal-moon", "local", "growth", ["设计", "展览", "爵士"], "辛", "metal", "yin", "weak"),
    ("听澜", 27, "female", "武汉", "water-wave", "friends", "explore", ["游泳", "写作", "桌游"], "壬", "water", "yang", "strong"),
    ("青禾", 23, "nonbinary", "南京", "wood-vine", "romance", "gentle", ["植物", "手作", "骑行"], "乙", "wood", "yin", "weak"),
)


def seed_demo_users(session: Session) -> list[User]:
    existing = list(session.scalars(select(User).where(User.is_demo.is_(True))))
    if existing:
        return existing

    users: list[User] = []
    for index, profile in enumerate(DEMO_PROFILES):
        nickname, age, gender, city, avatar, goal, mode, tags, master, element, polarity, strength = profile
        user = User(
            nickname=nickname,
            age=age,
            gender=gender,
            city=city,
            avatar_key=avatar,
            relationship_goal=goal,
            relationship_mode=mode,
            profile_tags=tags,
            profile_visibility={"nickname": True, "avatar": True, "tags": True},
            profile_completion=80,
            points_balance=10,
            is_demo=True,
        )
        user.bazi_profile = BaziProfile(
            birth_date=f"199{index}-0{index + 1}-1{index}",
            resolved_birth_time=f"{8 + index:02d}:30:00",
            birth_city=city,
            latitude=30.0 + index,
            longitude=112.0 + index,
            time_accuracy="exact",
            four_pillars={"year": "甲子", "month": "丙寅", "day": f"{master}辰", "hour": "戊辰"},
            day_master=master,
            day_element=element,
            yin_yang=polarity,
            strength_type=strength,
            five_elements={"wood": 2, "fire": 1, "earth": 2, "metal": 1, "water": 2},
        )
        session.add(user)
        users.append(user)

    session.commit()
    return users

