"""bazi 出生信息接口的 API 级鉴权测试。

覆盖：
- 无令牌提交出生信息 → 401（身份不可再由客户端自报）。
- 携带访客令牌提交合法出生信息 → 200 且返回命盘，且命盘落在令牌所属用户名下。
"""

from app.core.database import get_session
from app.main import app
from app.models.entities import BaziProfile


# 合法出生信息（不含 user_id：身份由令牌决定）
VALID_BODY = {
    "birth_date": "1998-04-16",
    "exact_time": "10:30:00",
    "time_period": "exact",
    "city": "成都",
    "latitude": 30.5728,
    "longitude": 104.0668,
    "gender": "female",
}


def test_birth_profile_without_token_is_unauthorized(api_client):
    resp = api_client.post("/api/onboarding/birth-profile", json=VALID_BODY)

    assert resp.status_code == 401


def test_birth_profile_with_token_creates_chart_for_current_user(api_client, make_guest):
    user_id, headers = make_guest()

    resp = api_client.post(
        "/api/onboarding/birth-profile", json=VALID_BODY, headers=headers
    )

    assert resp.status_code == 200
    body = resp.json()
    assert body["personality"]["name"]

    # 核对命盘确实写在当前令牌用户名下（复用同一内存库的会话覆盖）
    session = next(app.dependency_overrides[get_session]())
    profile = session.get(BaziProfile, user_id)
    assert profile is not None
    assert profile.user_id == user_id
