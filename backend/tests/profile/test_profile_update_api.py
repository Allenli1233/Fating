"""PUT /api/profile/{user_id} 的 API 级鉴权与持久化测试。

身份改由令牌决定：请求必须带 Bearer 令牌，且只能修改自己的资料。
使用 conftest 的 make_guest 夹具创建占位访客并拿到 (user_id, headers)；
带合法 body 的 PUT 会用真实数据覆盖占位字段。
"""


def _payload(**overrides) -> dict:
    values = {
        "nickname": "体验者",
        "age": 27,
        "city": "成都市",
        "avatar_key": "five-elements-orbit",
        "relationship_goal": "romance",
        "relationship_mode": "resonance",
        "interests": ["电影", "徒步", "咖啡"],
        "visibility": {"nickname": True, "city": True, "interests": True},
    }
    values.update(overrides)
    return values


def test_put_profile_persists_preferences(api_client, make_guest):
    user_id, headers = make_guest()

    response = api_client.put(
        f"/api/profile/{user_id}", json=_payload(), headers=headers
    )

    assert response.status_code == 200
    body = response.json()
    assert body["user_id"] == user_id
    assert body["relationship_mode"] == "resonance"
    assert body["relationship_goal"] == "romance"
    assert body["interests"] == ["电影", "徒步", "咖啡"]
    assert body["completion_score"] > 0


def test_put_profile_rejects_unknown_mode(api_client, make_guest):
    user_id, headers = make_guest()

    # 'resonant' 是历史上的错误拼写，必须被 Literal 校验拒绝
    response = api_client.put(
        f"/api/profile/{user_id}",
        json=_payload(relationship_mode="resonant"),
        headers=headers,
    )

    assert response.status_code == 422


def test_put_profile_requires_token(api_client, make_guest):
    # 无令牌应被拒绝（401），不能匿名修改任何用户资料
    user_id, _ = make_guest()

    response = api_client.put(f"/api/profile/{user_id}", json=_payload())

    assert response.status_code == 401


def test_put_profile_rejects_editing_other_user(api_client, make_guest):
    # A 用户携带自己的令牌，却尝试修改 B 用户的资料 -> 越权，必须 403
    _, headers_a = make_guest()
    user_id_b, _ = make_guest()

    response = api_client.put(
        f"/api/profile/{user_id_b}", json=_payload(), headers=headers_a
    )

    assert response.status_code == 403
