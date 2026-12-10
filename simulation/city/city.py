"""Synthetic city environment encapsulating nodes, roads, and spatial queries."""
from typing import Dict, List, Tuple, Optional
import numpy as np
from .graph import CityGraph


class City:
    """Manages the synthetic city infrastructure, locations, and spatial distance queries."""

    CANONICAL_KEYS = ["Depot", "Bin_A", "Bin_B", "Bin_C", "Bin_D", "Bin_E"]
    EXTENDED_KEYS = ["Depot", "Bin_A", "Bin_B", "Bin_C", "Bin_D", "Bin_E", "Bin_F", "Bin_G", "Bin_H"]
    LOCATION_KEYS = CANONICAL_KEYS

    def __init__(self, seed: Optional[int] = None, extended: bool = False):
        self.seed = seed
        self.extended = extended
        self.city_graph = CityGraph(seed=seed, extended=extended)
        self.location_keys = self.EXTENDED_KEYS if extended else self.CANONICAL_KEYS
        self.distance_matrix = self.city_graph.get_distance_matrix_array(self.location_keys)

    @classmethod
    def get_location_key_by_index(cls, index: int) -> str:
        """Maps integer index to location string key."""
        keys = cls.EXTENDED_KEYS if index >= len(cls.CANONICAL_KEYS) else cls.CANONICAL_KEYS
        if not (0 <= index < len(keys)):
            raise IndexError(f"Location index {index} out of bounds")
        return keys[index]

    @classmethod
    def get_index_by_location_key(cls, key: str) -> int:
        """Maps location string key to integer index."""
        if key in cls.EXTENDED_KEYS:
            return cls.EXTENDED_KEYS.index(key)
        raise KeyError(f"Unknown location key: {key}")

    def get_distance(self, loc1: str, loc2: str) -> float:
        """Returns shortest path distance in km between two locations."""
        return self.city_graph.get_distance(loc1, loc2)

    def get_distance_by_indices(self, idx1: int, idx2: int) -> float:
        """Fast O(1) distance lookup using integer indices."""
        return float(self.distance_matrix[idx1, idx2])

    def get_shortest_path(self, loc1: str, loc2: str) -> List[str]:
        """Returns sequence of nodes along the shortest path between loc1 and loc2."""
        return self.city_graph.get_shortest_path(loc1, loc2)

    @property
    def coordinates(self) -> Dict[str, Tuple[float, float]]:
        return self.city_graph.node_coordinates

    @property
    def labels(self) -> Dict[str, str]:
        return self.city_graph.node_labels
