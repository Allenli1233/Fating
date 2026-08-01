"""回归:举报/拉黑不存在的用户应返回 404,而非外键写入失败导致的 500。"""


def test_report_nonexistent_user_returns_404(api_client, make_guest):
    _, headers = make_guest()
    resp = api_client.post(
        "/api/users/does-not-exist/report",
        json={"reason": "spam"},
        headers=headers,
    )
    assert resp.status_code == 404


def test_block_nonexistent_user_returns_404(api_client, make_guest):
    _, headers = make_guest()
    resp = api_client.post("/api/users/does-not-exist/block", headers=headers)
    assert resp.status_code == 404
