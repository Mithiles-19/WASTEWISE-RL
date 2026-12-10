"""Weighted road network graph representation for the synthetic city."""
from typing import Dict, List, Tuple, Optional
import networkx as nx
import numpy as np


class CityGraph:
    """Represents the road network of the synthetic city as a weighted graph."""

    def __init__(self, seed: Optional[int] = None, extended: bool = False):
        self.seed = seed
        self.extended = extended
        self.graph = nx.Graph()
        self._node_coordinates: Dict[str, Tuple[float, float]] = {}
        self._node_labels: Dict[str, str] = {}
        self._build_network()
        self._distance_matrix = self._compute_all_pairs_distances()

    def _build_network(self) -> None:
        """Constructs a realistic synthetic road network."""
        if not self.extended:
            # Canonical 6-node network for standard baseline evaluation
            self._node_coordinates = {
                "Depot": (0.0, 0.0),
                "Bin_A": (3.5, 4.0),
                "Bin_B": (5.0, -2.5),
                "Bin_C": (-3.0, -4.5),
                "Bin_D": (-4.0, 3.0),
                "Bin_E": (0.5, 6.0),
            }

            self._node_labels = {
                "Depot": "Central Waste Depot",
                "Bin_A": "Residential District (Bin A)",
                "Bin_B": "Shopping District (Bin B)",
                "Bin_C": "Hospital Area (Bin C)",
                "Bin_D": "School Campus (Bin D)",
                "Bin_E": "Public Park (Bin E)",
            }

            for node_id, (x, y) in self._node_coordinates.items():
                self.graph.add_node(
                    node_id,
                    pos=(x, y),
                    label=self._node_labels[node_id]
                )

            edges = [
                ("Depot", "Bin_A", 5.3),
                ("Depot", "Bin_B", 5.6),
                ("Depot", "Bin_C", 5.4),
                ("Depot", "Bin_D", 5.0),
                ("Depot", "Bin_E", 6.0),
                ("Bin_A", "Bin_E", 3.6),
                ("Bin_A", "Bin_B", 7.0),
                ("Bin_B", "Bin_C", 8.2),
                ("Bin_C", "Bin_D", 7.6),
                ("Bin_D", "Bin_E", 5.4),
            ]

            for u, v, w in edges:
                self.graph.add_edge(u, v, weight=w)
        else:
            # Expanded Metropolitan Network (Depot + 8 Bins spread over wider map)
            self._node_coordinates = {
                "Depot": (0.0, 0.0),
                "Bin_A": (4.5, 5.0),
                "Bin_B": (7.5, -3.5),
                "Bin_C": (-4.5, -6.5),
                "Bin_D": (-6.0, 4.0),
                "Bin_E": (1.0, 8.5),
                "Bin_F": (9.0, -8.0),
                "Bin_G": (9.5, 3.0),
                "Bin_H": (-8.5, 7.5),
            }

            self._node_labels = {
                "Depot": "Central Waste Depot",
                "Bin_A": "Residential District (Bin A)",
                "Bin_B": "Shopping District (Bin B)",
                "Bin_C": "Hospital Area (Bin C)",
                "Bin_D": "School Campus (Bin D)",
                "Bin_E": "Public Park (Bin E)",
                "Bin_F": "Industrial Harbor (Bin F)",
                "Bin_G": "Financial District (Bin G)",
                "Bin_H": "Tech Innovation Hub (Bin H)",
            }

            for node_id, (x, y) in self._node_coordinates.items():
                self.graph.add_node(
                    node_id,
                    pos=(x, y),
                    label=self._node_labels[node_id]
                )

            edges = [
                ("Depot", "Bin_A", 6.7),
                ("Depot", "Bin_B", 8.2),
                ("Depot", "Bin_C", 7.9),
                ("Depot", "Bin_D", 7.2),
                ("Depot", "Bin_E", 8.5),
                ("Depot", "Bin_F", 12.0),
                ("Depot", "Bin_G", 9.9),
                ("Depot", "Bin_H", 11.3),
                ("Bin_A", "Bin_E", 4.8),
                ("Bin_A", "Bin_G", 5.4),
                ("Bin_G", "Bin_B", 6.8),
                ("Bin_B", "Bin_F", 4.7),
                ("Bin_B", "Bin_C", 12.3),
                ("Bin_C", "Bin_F", 13.6),
                ("Bin_C", "Bin_D", 10.6),
                ("Bin_D", "Bin_H", 4.3),
                ("Bin_H", "Bin_E", 9.5),
            ]

            for u, v, w in edges:
                self.graph.add_edge(u, v, weight=w)

    def _compute_all_pairs_distances(self) -> Dict[str, Dict[str, float]]:
        """Computes all-pairs shortest paths using Dijkstra's algorithm."""
        return dict(nx.all_pairs_dijkstra_path_length(self.graph, weight="weight"))

    def get_distance(self, source: str, target: str) -> float:
        """Returns the shortest path distance in kilometers between source and target."""
        if source not in self.graph or target not in self.graph:
            raise ValueError(f"Invalid nodes: source '{source}', target '{target}'")
        return self._distance_matrix[source][target]

    def get_shortest_path(self, source: str, target: str) -> List[str]:
        """Returns the list of nodes traversed along the shortest path."""
        return nx.shortest_path(self.graph, source=source, target=target, weight="weight")

    def get_distance_matrix_array(self, node_order: List[str]) -> np.ndarray:
        """Returns an NxN NumPy array of shortest path distances according to given node ordering."""
        n = len(node_order)
        mat = np.zeros((n, n), dtype=np.float64)
        for i, u in enumerate(node_order):
            for j, v in enumerate(node_order):
                mat[i, j] = self._distance_matrix[u][v]
        return mat

    @property
    def node_coordinates(self) -> Dict[str, Tuple[float, float]]:
        return self._node_coordinates.copy()

    @property
    def node_labels(self) -> Dict[str, str]:
        return self._node_labels.copy()

    @property
    def nodes(self) -> List[str]:
        return list(self._node_coordinates.keys())
