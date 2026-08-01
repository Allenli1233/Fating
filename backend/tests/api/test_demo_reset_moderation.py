"""回归:库里存在 Block/AbuseReport(M4)时 demo/reset 仍应成功。

此前 reset 的删表清单漏了这两张 M4 新表,Postgres(强制外键)下删 User 会因
外键冲突 500。SQLite 默认不启外键,故本用例在本地始终通过、在 Postgres CI 下才
能抓到回归——它同时也保证 reset 端点在有审核数据时逻辑上可跑通。
"""


def test_reset_succeeds_with_moderation_data(api_client, admin_headers, make_guest):
    assert api_client.post("/api/demo/reset", headers=admin_headers).status_code == 200

    _, headers_a = make_guest()
    uid_b, _ = make_guest()
    assert api_client.post(
        f"/api/users/{uid_b}/report", json={"reason": "spam"}, headers=headers_a
    ).status_code == 200
    assert api_client.post(
        f"/api/users/{uid_b}/block", headers=headers_a
    ).status_code == 200

    # 存在 Block/AbuseReport 时再次 reset 不应报错
    again = api_client.post("/api/demo/reset", headers=admin_headers)
    assert again.status_code == 200
