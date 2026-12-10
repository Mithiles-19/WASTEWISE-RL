"""Distance matrix utility wrapping distance lookups."""
from typing import List, Dict
import numpy as np


class DistanceMatrix:
    """Precomputed all-pairs distance matrix with fast vectorized lookup."""

    def __init__(self, node_keys: List[str], matrix: np.ndarray):
        self.node_keys = list(node_keys)
        self.key_to_idx = {k: i for i, k in enumerate(node_keys)}
        self.matrix = np.array(matrix, dtype=np.float64)

    def lookup(self, origin: str, destination: str) -> float:
        """Returns distance between named nodes."""
        i = self.key_to_idx[origin]
        j = self.key_to_idx[destination]
        return float(self.matrix[i, j])

    def lookup_by_indices(self, origin_idx: int, destination_idx: int) -> float:
        """Returns distance between integer node indices."""
        return float(self.matrix[origin_idx, destination_idx])
