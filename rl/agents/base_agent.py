"""Abstract base class for all decision agents in WASTEWISE-RL."""
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
import numpy as np


class BaseAgent(ABC):
    """Abstract interface for all waste collection decision policies."""

    def __init__(self, name: str, num_actions: int = 6):
        self.name = name
        self.num_actions = num_actions

    @abstractmethod
    def select_action(
        self,
        state_idx: int,
        observation: Optional[Dict[str, Any]] = None,
        explore: bool = False,
    ) -> int:
        """Selects an action integer in [0..num_actions - 1]."""
        pass

    def get_action_values(self, state_idx: int) -> np.ndarray:
        """Returns estimated action values (Q-values) for the state if applicable.
        
        Returns zeros by default for heuristic or non-value-based agents.
        """
        return np.zeros(self.num_actions, dtype=np.float64)

    def get_decision_explanation(
        self,
        state_idx: int,
        observation: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Provides human-interpretable rationale for the agent's action."""
        action = self.select_action(state_idx, observation, explore=False)
        q_vals = self.get_action_values(state_idx)
        action_names = ["Depot", "Bin_A", "Bin_B", "Bin_C", "Bin_D", "Bin_E"]
        return {
            "agent": self.name,
            "selected_action": int(action),
            "destination": action_names[action],
            "action_values": {action_names[i]: float(q_vals[i]) for i in range(self.num_actions)},
            "reason": f"Selected by {self.name} policy",
        }
