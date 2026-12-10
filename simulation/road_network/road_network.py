"""Road network abstraction providing routing services."""
from typing import List, Dict, Tuple
from ..city.graph import CityGraph
from .distance_matrix import DistanceMatrix


class RoadNetwork:
    """Provides high-level routing, travel time and distance queries for urban logistics."""

    def __init__(self, city_graph: CityGraph, average_speed_kmh: float = 30.0):
        self.city_graph = city_graph
        self.average_speed_kmh = average_speed_kmh
        nodes = city_graph.nodes
        dist_array = city_graph.get_distance_matrix_array(nodes)
        self.distance_matrix = DistanceMatrix(nodes, dist_array)

    def calculate_distance(self, origin: str, destination: str) -> float:
        """Calculates travel distance in km between two nodes."""
        return self.distance_matrix.lookup(origin, destination)

    def calculate_travel_time_hours(self, origin: str, destination: str) -> float:
        """Calculates transit time in hours based on average fleet speed."""
        dist = self.calculate_distance(origin, destination)
        return dist / self.average_speed_kmh

    def get_route(self, origin: str, destination: str) -> List[str]:
        """Returns node sequence on shortest path."""
        return self.city_graph.get_shortest_path(origin, destination)
