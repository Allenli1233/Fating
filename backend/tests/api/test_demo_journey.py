def birth_payload(user_id: str) -> dict[str, object]:
    return {
        "user_id": user_id,
        "birth_date": "1998-04-16",
        "exact_time": "10:30:00",
        "time_period": "exact",
        "city": "成都",
        "latitude": 30.5728,
        "longitude": 104.0668,
        "gender": "female",
    }


def test_complete_demo_journey(api_client):
    reset = api_client.post("/api/demo/reset")
    assert reset.status_code == 200
    user = reset.json()["user"]

    chart = api_client.post(
        "/api/onboarding/birth-profile", json=birth_payload(user["id"])
    )
    assert chart.status_code == 200
    assert chart.json()["personality"]["name"]

    recommendation = api_client.get(
        "/api/recommendations/next", params={"user_id": user["id"]}
    )
    assert recommendation.status_code == 200
    recommended = recommendation.json()
    assert "internal_match_score" not in recommended

    conversation = api_client.post(
        f"/api/matches/{recommended['match_id']}/conversation"
    ).json()
    for index in range(5):
        response = api_client.post(
            f"/api/conversations/{conversation['id']}/messages",
            json={"sender_id": user["id"], "text": f"这是第{index + 1}条有效消息内容"},
        )
        assert response.status_code == 200
        progress = response.json()
    assert progress["reveal_stage"] == "full_reveal"
    assert progress["unlocked_profile"]["nickname"]

    request_id = api_client.post(
        f"/api/matches/{recommended['match_id']}/synastry-request",
        json={"requester_id": user["id"]},
    ).json()["request_id"]
    accepted = api_client.post(
        f"/api/synastry-requests/{request_id}/demo-accept",
        json={"user_id": recommended["candidate_id"]},
    )
    assert accepted.status_code == 200

    relationship_report = api_client.get(
        f"/api/matches/{recommended['match_id']}/relationship-report",
        params={"viewer_id": user["id"]},
    )
    assert relationship_report.status_code == 200
    assert relationship_report.json()["content"]["relationship_type"]

    locked = api_client.get(
        "/api/reports/personal/career_report", params={"user_id": user["id"]}
    )
    assert locked.status_code == 402
    payment = api_client.post(
        "/api/demo-payments",
        json={
            "user_id": user["id"],
            "report_type": "career_report",
            "display_price_cents": 990,
        },
    )
    assert payment.json()["is_demo"] is True
    unlocked = api_client.get(
        "/api/reports/personal/career_report", params={"user_id": user["id"]}
    )
    assert unlocked.status_code == 200
    assert unlocked.json()["content"]["is_demo_unlock"] is True

