"""Unit tests for city graph, shortest paths, and road network routing."""
import pytest
import numpy as np

from simulation.city.graph import CityGraph
from simulation.city.city import City
from simulation.road_network.road_network import RoadNetwork


def test_city_graph_connectivity():
    graph = CityGraph()
    expected_nodes = {"Depot", "Bin_A", "Bin_B", "Bin_C", "Bin_D", "Bin_E"}
    assert set(graph.nodes) == expected_nodes
    
    # Ensure every node is reachable from every other node
    for u in expected_nodes:
        for v in expected_nodes:
            dist = graph.get_distance(u, v)
            if u == v:
                assert dist == 0.0
            else:
                assert dist > 0.0


def test_shortest_path_triangle_inequality():
    city = City()
    nodes = city.LOCATION_KEYS
    
    for u in nodes:
        for v in nodes:
            d_uv = city.get_distance(u, v)
            for w in nodes:
                d_uw = city.get_distance(u, w)
                d_wv = city.get_distance(w, v)
                assert d_uv <= d_uw + d_wv + 1e-6, f"Triangle inequality violated: {u}->{v} vs via {w}"


def test_road_network_routing():
    graph = CityGraph()
    rn = RoadNetwork(graph, average_speed_kmh=30.0)
    
    dist = rn.calculate_distance("Depot", "Bin_A")
    assert dist == 5.3
    time_h = rn.calculate_travel_time_hours("Depot", "Bin_A")
    assert pytest.approx(time_h, 0.001) == 5.3 / 30.0
    
    path = rn.get_route("Depot", "Bin_A")
    assert path[0] == "Depot"
    assert path[-1] == "Bin_A"
