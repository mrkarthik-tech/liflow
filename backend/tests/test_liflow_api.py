import os
import sys
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

os.environ["DATABASE_URL"] = "sqlite:///./test_liflow.db"

from app.main import app
from app.core.database import Base, engine

client = TestClient(app)


@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    if os.path.exists("test_liflow.db"):
        os.remove("test_liflow.db")


def _register_and_auth(email: str, name: str, seed_demo: bool = False):
    res = client.post("/api/v1/auth/register", json={
        "email": email,
        "password": "StrongPassword123!",
        "full_name": name,
        "seed_demo": seed_demo,
    })
    assert res.status_code == 201, res.text
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_auth_and_user_isolation():
    h1 = _register_and_auth("alice@liflow.app", "Alice", seed_demo=False)
    h2 = _register_and_auth("bob@liflow.app", "Bob", seed_demo=False)

    # Alice creates a task
    t_res = client.post("/api/v1/tasks", json={"title": "Alice secret task", "priority": "High"}, headers=h1)
    assert t_res.status_code == 201
    task_id = t_res.json()["id"]

    # Bob cannot read or delete Alice's task
    assert client.get(f"/api/v1/tasks/{task_id}", headers=h2).status_code == 404
    assert client.delete(f"/api/v1/tasks/{task_id}", headers=h2).status_code == 404
    assert len(client.get("/api/v1/tasks", headers=h2).json()) == 0


def test_voice_extraction_and_approval_workflow():
    headers = _register_and_auth("karthik@liflow.app", "Karthik", seed_demo=False)

    transcript = "Tomorrow at 1:30 PM I have a meeting with the client. I also need to finish the project report before that."
    v_res = client.post("/api/v1/voice/transcripts", json={"raw_text": transcript, "source": "manual"}, headers=headers)
    assert v_res.status_code == 201, v_res.text
    items = v_res.json()["extracted_items"]
    assert len(items) >= 2

    types = {i["item_type"] for i in items}
    assert "Meeting" in types
    assert "Task" in types

    # Before approval, calendar & tasks should be empty
    assert len(client.get("/api/v1/tasks", headers=headers).json()) == 0
    assert len(client.get("/api/v1/calendar/events", headers=headers).json()) == 0

    # Approve all items
    app_res = client.post("/api/v1/voice/inbox/approve-all", headers=headers)
    assert app_res.status_code == 200
    assert app_res.json()["approved"] >= 2

    # Now tasks and calendar events exist
    assert len(client.get("/api/v1/tasks", headers=headers).json()) >= 1
    assert len(client.get("/api/v1/calendar/events", headers=headers).json()) >= 1


def test_wellness_and_dashboard_real_data():
    headers = _register_and_auth("wellness@liflow.app", "Maya", seed_demo=True)

    # Log water
    w_res = client.post("/api/v1/wellness/water", json={"amount_ml": 750}, headers=headers)
    assert w_res.status_code == 201

    # Log workout
    wk_res = client.post("/api/v1/wellness/workouts", json={
        "title": "Leg Day",
        "workout_type": "Strength",
        "duration_min": 50,
        "exercises": [{"name": "Squat", "sets": 4, "reps": 8, "weight_kg": 100.0, "is_pr": True}],
    }, headers=headers)
    assert wk_res.status_code == 201

    # Dashboard reflects real DB records
    dash = client.get("/api/v1/intelligence/dashboard", headers=headers)
    assert dash.status_code == 200
    data = dash.json()
    assert data["overview"]["total_tasks"] >= 4
    assert data["wellness"]["water_ml"] >= 750
    assert len(data["priority_focus"]) == 3


def test_ai_assistant_grounded_and_confirm():
    headers = _register_and_auth("assistant@liflow.app", "Dev", seed_demo=False)

    chat = client.post("/api/v1/intelligence/assistant/chat", json={"message": "Create a task to complete my assignment by Sunday"}, headers=headers)
    assert chat.status_code == 200
    msg = chat.json()
    assert msg["pending_action_json"] is not None

    confirm = client.post("/api/v1/intelligence/assistant/confirm", json={"message_id": msg["id"], "approve": True}, headers=headers)
    assert confirm.status_code == 200
    assert len(client.get("/api/v1/tasks", headers=headers).json()) == 1
