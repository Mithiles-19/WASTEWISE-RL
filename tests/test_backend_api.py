"""Unit and integration tests for FastAPI backend routes."""
import pytest
from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_api_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "online"
    assert "WASTEWISE-RL" in data["system"]


def test_api_city_and_network():
    res = client.get("/api/city")
    assert res.status_code == 200
    data = res.json()
    assert "Depot" in data["nodes"]
    assert "Bin_C" in data["nodes"]

    res_net = client.get("/api/city/network")
    assert res_net.status_code == 200
    net_data = res_net.json()
    assert len(net_data["nodes"]) >= 6
    assert len(net_data["edges"]) >= 8


def test_api_simulation_lifecycle():
    # Reset
    res_reset = client.post("/api/simulation/reset", json={"seed": 42, "scenario": "normal_weekday"})
    assert res_reset.status_code == 200
    state_data = res_reset.json()
    assert state_data["step"] == 0
    assert state_data["truck"]["current_location"] == "Depot"

    # Step to Bin C (action 3)
    res_step = client.post("/api/simulation/step", json={"action": 3})
    assert res_step.status_code == 200
    step_data = res_step.json()
    assert step_data["info"]["destination"] == "Bin_C"
    assert step_data["current_state"]["truck"]["current_location"] == "Bin_C"


def test_api_route_recommended_and_select():
    client.post("/api/simulation/reset", json={"seed": 42})
    
    # Get recommended route
    res_rec = client.get("/api/route/recommended")
    assert res_rec.status_code == 200
    rec_data = res_rec.json()
    assert "selected_action" in rec_data
    assert "route" in rec_data
    assert "waypoints" in rec_data["route"]
    assert len(rec_data["route"]["waypoints"]) >= 2

    # Select and follow route to Bin B
    res_sel = client.post("/api/route/select", json={"destination": "Bin_B"})
    assert res_sel.status_code == 200
    sel_data = res_sel.json()
    assert sel_data["selected_destination"] == "Bin_B"


def test_api_analytics_comparison():
    res = client.get("/api/analytics/comparison?episodes=3")
    assert res.status_code == 200
    comp_data = res.json()
    assert "comparison" in comp_data
    assert len(comp_data["comparison"]) >= 3
