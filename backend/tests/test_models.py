from app.modules.demo.seed import seed_demo_users


def test_seed_creates_six_distinct_demo_users(db_session):
    users = seed_demo_users(db_session)

    assert len(users) >= 6
    assert len({user.id for user in users}) == len(users)
    assert {"wood", "fire", "earth", "metal", "water"} <= {
        user.bazi_profile.day_element for user in users
    }
    assert {"strong", "weak"} <= {
        user.bazi_profile.strength_type for user in users
    }

