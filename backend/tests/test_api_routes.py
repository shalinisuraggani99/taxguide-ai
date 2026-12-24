import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app


def test_root_route_returns_json_status():
    client = app.test_client()
    res = client.get("/")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "ok"
    assert data["service"] == "TAXGUIDE AI API"
    assert data["health"] == "/health"


def test_health_and_api_health_routes():
    client = app.test_client()
    for path in ("/health", "/api/health"):
        res = client.get(path)
        assert res.status_code == 200
        data = res.get_json()
        assert data["status"] == "ok"
        assert "supported_fys" in data


def test_demo_login_and_tax_summary():
    client = app.test_client()
    login_res = client.post(
        "/api/auth/login",
        json={"email": "demo@taxguide.ai", "password": "Demo@2026"},
    )
    assert login_res.status_code == 200
    token = login_res.get_json()["token"]
    assert token

    summary_res = client.get(
        "/api/tax/summary?fy=2025-26&regime=new",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert summary_res.status_code == 200
    summary = summary_res.get_json()
    assert summary["financial_year"] == "2025-26"
    assert "active_tax" in summary
