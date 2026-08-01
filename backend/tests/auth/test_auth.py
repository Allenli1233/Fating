"""会话令牌鉴权的基础测试，同时作为「受保护接口」的样板。

各模块接口的鉴权改造应遵循此模式：无令牌 → 401、坏令牌 → 401、
带令牌 → 身份取自令牌（而非请求体/查询参数）。
"""


def test_guest_session_issues_token(api_client):
    resp = api_client.post("/api/auth/guest")
    assert resp.status_code == 200
    body = resp.json()
    assert body["user_id"]
    assert body["token"]


def test_protected_endpoint_requires_token(api_client):
    resp = api_client.get("/api/recommendations/next")
    assert resp.status_code == 401


def test_invalid_token_is_rejected(api_client):
    resp = api_client.get(
        "/api/recommendations/next",
        headers={"Authorization": "Bearer forged.forged"},
    )
    assert resp.status_code == 401


def test_identity_comes_from_token(api_client, make_guest):
    user_id, headers = make_guest()
    # 刚创建的访客还没有命盘，next_recommendation 因 viewer profile incomplete 返回 404，
    # 说明鉴权通过、身份已从令牌解析为该访客本人。
    resp = api_client.get("/api/recommendations/next", headers=headers)
    assert resp.status_code == 404


def test_demo_reset_requires_admin(api_client):
    resp = api_client.post("/api/demo/reset")
    assert resp.status_code == 403


def test_demo_reset_with_admin_returns_token(api_client, admin_headers):
    resp = api_client.post("/api/demo/reset", headers=admin_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["user"]["id"]
    assert body["token"]
