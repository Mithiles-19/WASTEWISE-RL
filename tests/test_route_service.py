"""Unit tests for RouteService and pathfinding waypoint extraction."""
import pytest
from simulation.road_network.route_service import RouteService
from simulation.environment.waste_env import WasteWiseEnv


def test_route_service_depot_to_bin_c():
    env = WasteWiseEnv(seed=42)
    rs = RouteService(city=env.city)

    route = rs.get_route_details("Depot", "Bin_C", env=env)
    assert route["origin"] == "Depot"
    assert route["destination"] == "Bin_C"
    assert route["path_nodes"][0] == "Depot"
    assert route["path_nodes"][-1] == "Bin_C"
    assert route["distance_km"] > 0
    assert route["estimated_time_minutes"] > 0
    assert route["estimated_fuel_liters"] > 0
    assert len(route["waypoints"]) >= 2
    assert route["priority_category"] == "Healthcare"
    assert route["priority_weight"] == 2.5


def test_route_service_same_location():
    rs = RouteService()
    route = rs.get_route_details("Bin_A", "Bin_A")
    assert route["distance_km"] == 0.0
    assert route["estimated_time_minutes"] == 0.0
    assert route["num_segments"] == 0
    assert route["path_nodes"] == ["Bin_A"]
