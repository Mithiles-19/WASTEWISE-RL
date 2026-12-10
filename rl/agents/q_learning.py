"""Tabular Q-Learning agent for optional algorithm comparison."""
from typing import Dict, Any, Optional, List
import numpy as np

from .base_agent import BaseAgent
from simulation.environment.waste_env import WasteWiseEnv
from simulation.environment.state_encoder import StateEncoder


class QLearningAgent(BaseAgent):
    """Tabular Temporal-Difference Q-Learning Agent."""

    NUM_STATES = StateEncoder.TOTAL_STATES
    NUM_ACTIONS = 6

    def __init__(
        self,
        name: str = "Q-Learning (TD)",
        alpha: float = 0.1,
        gamma: float = 0.95,
        epsilon: float = 0.2,
        seed: Optional[int] = 42,
    ):
        super().__init__(name=name, num_actions=self.NUM_ACTIONS)
        self.alpha = alpha
        self.gamma = gamma
        self.epsilon = epsilon
        self.seed = seed
        self._rng = np.random.default_rng(seed)

        self.q_table = np.zeros((self.NUM_STATES, self.NUM_ACTIONS), dtype=np.float32)

    def select_action(
        self,
        state_idx: int,
        observation: Optional[Dict[str, Any]] = None,
        explore: bool = False,
    ) -> int:
        if explore and (self._rng.random() < self.epsilon):
            return int(self._rng.integers(0, self.NUM_ACTIONS))
        return int(np.argmax(self.q_table[state_idx]))

    def get_action_values(self, state_idx: int) -> np.ndarray:
        return self.q_table[state_idx].astype(np.float64)

    def update(self, s: int, a: int, r: float, next_s: int, done: bool) -> None:
        """Standard TD(0) Q-Learning update: Q(s,a) <- Q(s,a) + alpha * [r + gamma*max_a Q(s',a) - Q(s,a)]"""
        target = r if done else (r + self.gamma * np.max(self.q_table[next_s]))
        td_error = target - self.q_table[s, a]
        self.q_table[s, a] += self.alpha * td_error
