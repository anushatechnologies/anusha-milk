from fastapi.testclient import TestClient
from app.main import app
from app.security import sanitize_for_llm

client = TestClient(app)
SECRET_HEADER = {"X-Service-Secret": "replace-with-service-hmac-secret"}


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


def test_service_secret_required():
    res = client.post("/v1/assistant/chat", json={"question": "How much milk today?"})
    assert res.status_code == 401


def test_assistant_permission_aware_financial_block():
    res = client.post(
        "/v1/assistant/chat",
        headers=SECRET_HEADER,
        json={
            "question": "Which distributor has the highest outstanding?",
            "can_query_financials": False,
            "plant_snapshot": {"top_outstanding_distributor": {"business_name": "Sahyadri", "outstanding_balance": 42500}},
        },
    )
    assert res.status_code == 200
    assert res.json()["authorized"] is False

    allowed = client.post(
        "/v1/assistant/chat",
        headers=SECRET_HEADER,
        json={
            "question": "Which distributor has the highest outstanding?",
            "can_query_financials": True,
            "plant_snapshot": {"top_outstanding_distributor": {"business_name": "Sahyadri", "outstanding_balance": 42500}},
        },
    )
    assert allowed.status_code == 200
    assert allowed.json()["authorized"] is True
    assert "Sahyadri" in allowed.json()["answer"]


def test_sanitize_credentials():
    raw = "User password=Secret123! account_number: 123456789012"
    cleaned = sanitize_for_llm(raw)
    assert "Secret123!" not in cleaned
    assert "123456789012" not in cleaned


def test_production_plan_requires_human_approval():
    res = client.post(
        "/v1/production-plans/generate",
        headers=SECRET_HEADER,
        json={"available_milk_l": 1200, "pending_orders_units": {"Milk": 400, "Curd": 100, "Paneer": 40}},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "DRAFT"
    assert data["requires_human_approval"] is True


def test_anomaly_detection():
    res = client.post(
        "/v1/anomalies/scan",
        headers=SECRET_HEADER,
        json={"wastage_pct": 6.2, "yield_pct": 90.5, "max_tank_temp_c": 7.1},
    )
    assert res.status_code == 200
    assert len(res.json()["anomalies"]) == 3
