def test_me_requires_cookie(client):
    assert client.get("/api/me").status_code == 401


def test_records_require_cookie(client):
    assert client.get("/api/records/1").status_code == 401
