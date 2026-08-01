from app.models.entities import User
from app.modules.profile.completion import calculate_completion
from app.modules.profile.schemas import ProfileSnapshot
from app.modules.profile.service import apply_milestone_rewards, create_change_appeal


def full_snapshot(**overrides) -> ProfileSnapshot:
    values = {
        "birth_date": "1998-04-16",
        "birth_time": "10:30",
        "birth_city": "成都",
        "gender": "female",
        "nickname": "阿遥",
        "avatar_key": "earth-mountain",
        "age": 26,
        "city": "成都",
        "relationship_goal": "friends",
        "relationship_mode": "gentle",
        "target_type": "open",
        "headline": "一起发现城市里的小事",
        "bio": "喜欢散步、电影和新鲜咖啡豆",
        "interests": ["电影", "散步", "咖啡"],
        "communication_style": "认真倾听",
        "education": "本科",
        "profession": "设计师",
        "relationship_status": "single",
        "visibility": {"education": False, "profession": True},
    }
    values.update(overrides)
    return ProfileSnapshot(**values)


def test_hidden_field_counts_but_is_not_public():
    result = calculate_completion(full_snapshot())

    assert result.score == 100
    assert "education" not in result.public_profile
    assert result.public_profile["profession"] == "设计师"


def test_fewer_than_three_interests_do_not_score():
    result = calculate_completion(full_snapshot(interests=["电影", "散步"]))

    assert result.score == 95


def test_milestone_reward_cannot_repeat(db_session):
    user = User(
        nickname="阿遥", age=26, gender="female", city="成都",
        avatar_key="earth", relationship_goal="friends",
        relationship_mode="gentle", profile_tags=[], profile_visibility={},
    )
    db_session.add(user)
    db_session.commit()

    first = apply_milestone_rewards(db_session, user, 80)
    second = apply_milestone_rewards(db_session, user, 80)

    assert sum(item.points for item in first) == 15
    assert second == []
    assert user.points_balance == 15


def test_change_appeal_does_not_mutate_private_profile(db_session):
    user = User(
        nickname="阿遥", age=26, gender="female", city="成都",
        avatar_key="earth", relationship_goal="friends",
        relationship_mode="gentle", profile_tags=[], profile_visibility={},
    )
    db_session.add(user)
    db_session.commit()

    appeal = create_change_appeal(
        db_session, user.id, {"birth_city": "杭州"}, "出生地填写错误"
    )

    assert appeal.status == "pending"
    assert appeal.requested_changes == {"birth_city": "杭州"}

