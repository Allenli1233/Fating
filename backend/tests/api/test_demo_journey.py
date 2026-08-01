"""端到端演示旅程：全部走令牌鉴权（身份由 Authorization 令牌决定，请求体/查询不再自报 id）。"""


def birth_payload() -> dict[str, object]:
    return {
        "birth_date": "1998-04-16",
        "exact_time": "10:30:00",
        "time_period": "exact",
        "city": "成都",
        "latitude": 30.5728,
        "longitude": 104.0668,
        "gender": "female",
    }


def test_complete_demo_journey(api_client, admin_headers):
    # 重置 demo 需管理员令牌，返回体验者用户及其会话令牌
    reset = api_client.post("/api/demo/reset", headers=admin_headers)
    assert reset.status_code == 200
    data = reset.json()
    headers = {"Authorization": f"Bearer {data['token']}"}

    chart = api_client.post(
        "/api/onboarding/birth-profile", json=birth_payload(), headers=headers
    )
    assert chart.status_code == 200
    assert chart.json()["personality"]["name"]

    recommendation = api_client.get("/api/recommendations/next", headers=headers)
    assert recommendation.status_code == 200
    recommended = recommendation.json()
    assert "internal_match_score" not in recommended

    conversation = api_client.post(
        f"/api/matches/{recommended['match_id']}/conversation", headers=headers
    ).json()
    # M2 揭示阈值改为「用户 6 条有效消息即 full_reveal」（机器人回复不计入）。
    # 发满 6 条前应仍为 anonymous，发满第 6 条后才 full_reveal。
    for index in range(6):
        response = api_client.post(
            f"/api/conversations/{conversation['id']}/messages",
            json={"text": f"这是第{index + 1}条有效消息内容"},
            headers=headers,
        )
        assert response.status_code == 200
        progress = response.json()
        assert progress["user_message_valid"] is True
        assert progress["valid_message_count"] == index + 1
        if index < 5:
            assert progress["reveal_stage"] == "anonymous"
    assert progress["reveal_stage"] == "full_reveal"
    assert progress["unlocked_profile"]["nickname"]

    # 发起合盘请求（本方同意），再由本方触发 demo 对方自动接受
    request_id = api_client.post(
        f"/api/matches/{recommended['match_id']}/synastry-request", headers=headers
    ).json()["request_id"]
    accepted = api_client.post(
        f"/api/synastry-requests/{request_id}/demo-accept", headers=headers
    )
    assert accepted.status_code == 200

    relationship_report = api_client.get(
        f"/api/matches/{recommended['match_id']}/relationship-report", headers=headers
    )
    assert relationship_report.status_code == 200
    assert relationship_report.json()["content"]["relationship_type"]

    locked = api_client.get("/api/reports/personal/career_report", headers=headers)
    assert locked.status_code == 402
    payment = api_client.post(
        "/api/demo-payments",
        json={"report_type": "career_report", "display_price_cents": 990},
        headers=headers,
    )
    assert payment.json()["is_demo"] is True
    unlocked = api_client.get("/api/reports/personal/career_report", headers=headers)
    assert unlocked.status_code == 200
    assert unlocked.json()["content"]["is_demo_unlock"] is True
