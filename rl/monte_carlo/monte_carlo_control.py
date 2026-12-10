"""Tabular Monte Carlo Control with on-policy and off-policy variants."""
from typing import Dict, Any, List, Tuple, Optional
import numpy as np
import os
import json

from ..agents.base_agent import BaseAgent
from simulation.environment.waste_env import WasteWiseEnv
from simulation.environment.state_encoder import StateEncoder


class MonteCarloControl(BaseAgent):
    """Tabular Monte Carlo Control Agent for WASTEWISE-RL.
    
    Supports:
    - First-Visit and Every-Visit Monte Carlo prediction and control.
    - On-policy epsilon-greedy exploration with configurable decay.
    - Incremental mean value updates: Q(s, a) <- Q(s, a) + 1/N(s, a) * (G - Q(s, a)).
    - Compact 73,728 x 6 state-action table with zero external deep RL dependencies.
    """

    NUM_STATES = StateEncoder.TOTAL_STATES  # 73,728
    NUM_ACTIONS = 6

    def __init__(
        self,
        name: str = "MonteCarloControl",
        gamma: float = 0.95,
        epsilon: float = 0.3,
        epsilon_decay: float = 0.995,
        epsilon_min: float = 0.05,
        first_visit: bool = True,
        seed: Optional[int] = 42,
    ):
        super().__init__(name=name, num_actions=self.NUM_ACTIONS)
        self.gamma = gamma
        self.epsilon = epsilon
        self.epsilon_initial = epsilon
        self.epsilon_decay = epsilon_decay
        self.epsilon_min = epsilon_min
        self.first_visit = first_visit
        self.seed = seed
        self._rng = np.random.default_rng(seed)

        # Tabular arrays: 73,728 x 6 (~3.54 MB each)
        self.q_table = np.zeros((self.NUM_STATES, self.NUM_ACTIONS), dtype=np.float32)
        self.n_table = np.zeros((self.NUM_STATES, self.NUM_ACTIONS), dtype=np.int32)

        # Training telemetry
        self.total_episodes_trained: int = 0
        self.training_history: List[Dict[str, Any]] = []

    def select_action(
        self,
        state_idx: int,
        observation: Optional[Dict[str, Any]] = None,
        explore: bool = False,
    ) -> int:
        """Selects action using epsilon-greedy policy if explore=True, else greedy."""
        if explore and (self._rng.random() < self.epsilon):
            return int(self._rng.integers(0, self.NUM_ACTIONS))
        
        # Break ties randomly among actions with maximum Q-value
        q_values = self.q_table[state_idx]
        max_val = np.max(q_values)
        best_actions = np.flatnonzero(q_values == max_val)
        return int(self._rng.choice(best_actions))

    def get_action_values(self, state_idx: int) -> np.ndarray:
        """Returns Q-values for all 6 actions for the given state index."""
        if 0 <= state_idx < self.NUM_STATES:
            return self.q_table[state_idx].astype(np.float64)
        return np.zeros(self.NUM_ACTIONS, dtype=np.float64)

    def generate_episode(
        self,
        env: WasteWiseEnv,
        explore: bool = True,
    ) -> List[Tuple[int, int, float]]:
        """Generates a complete episode rollout under the current policy.
        
        Returns:
            trajectory: List of (state, action, reward) tuples.
        """
        trajectory: List[Tuple[int, int, float]] = []
        state = env.reset()

        while not env.is_done:
            action = self.select_action(state, explore=explore)
            next_state, reward, done, _ = env.step(action)
            trajectory.append((state, action, reward))
            state = next_state

        return trajectory

    def train_step(self, trajectory: List[Tuple[int, int, float]]) -> float:
        """Updates Q-table using episodic returns from the trajectory.
        
        Returns:
            total_undiscounted_return: Sum of rewards in trajectory.
        """
        t_len = len(trajectory)
        g = 0.0
        visited = set()
        total_undiscounted = sum(r for _, _, r in trajectory)

        # Backward sweep to accumulate returns
        for t in reversed(range(t_len)):
            state_t, action_t, reward_t = trajectory[t]
            g = reward_t + self.gamma * g

            sa_pair = (state_t, action_t)
            if self.first_visit and (sa_pair in visited):
                continue
            visited.add(sa_pair)

            self.n_table[state_t, action_t] += 1
            n = self.n_table[state_t, action_t]
            # Incremental update: Q <- Q + (G - Q) / N
            self.q_table[state_t, action_t] += (g - self.q_table[state_t, action_t]) / n

        return total_undiscounted

    def train(
        self,
        env: WasteWiseEnv,
        num_episodes: int = 500,
        progress_callback: Optional[Any] = None,
    ) -> Dict[str, Any]:
        """Trains the agent for a specified number of episodes."""
        episode_rewards: List[float] = []
        
        for ep in range(1, num_episodes + 1):
            traj = self.generate_episode(env, explore=True)
            ep_return = self.train_step(traj)
            episode_rewards.append(ep_return)

            # Decay exploration rate
            self.epsilon = max(self.epsilon_min, self.epsilon * self.epsilon_decay)
            self.total_episodes_trained += 1

            if ep % 50 == 0 or ep == num_episodes:
                avg_ret = float(np.mean(episode_rewards[-50:]))
                log_entry = {
                    "episode": self.total_episodes_trained,
                    "avg_return_last_50": round(avg_ret, 2),
                    "epsilon": round(float(self.epsilon), 4),
                    "visited_states": int(np.count_nonzero(self.n_table > 0)),
                }
                self.training_history.append(log_entry)
                if progress_callback:
                    progress_callback(log_entry)

        return {
            "total_episodes": self.total_episodes_trained,
            "final_epsilon": self.epsilon,
            "visited_state_actions": int(np.count_nonzero(self.n_table > 0)),
            "mean_reward_final_50": float(np.mean(episode_rewards[-50:]) if episode_rewards else 0.0),
        }

    def get_decision_explanation(
        self,
        state_idx: int,
        observation: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        action_names = ["Depot", "Bin_A", "Bin_B", "Bin_C", "Bin_D", "Bin_E"]
        q_vals = self.get_action_values(state_idx)
        best_action = int(np.argmax(q_vals))
        
        has_learned = bool(self.n_table[state_idx, best_action] > 0)
        reason = (
            f"Highest predicted return (Q={q_vals[best_action]:.2f}) based on {self.n_table[state_idx, best_action]} prior visits."
            if has_learned
            else "Default exploratory choice; state unvisited during training."
        )

        return {
            "agent": "Monte Carlo Control",
            "selected_action": best_action,
            "destination": action_names[best_action],
            "action_values": {action_names[i]: round(float(q_vals[i]), 2) for i in range(self.NUM_ACTIONS)},
            "has_learned_experience": has_learned,
            "state_visit_count": int(np.sum(self.n_table[state_idx])),
            "reason": reason,
        }

    def save(self, filepath: str) -> None:
        """Saves Q-table and metadata to disk."""
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        np.savez_compressed(
            filepath,
            q_table=self.q_table,
            n_table=self.n_table,
            total_episodes=self.total_episodes_trained,
            epsilon=self.epsilon,
        )

    def load(self, filepath: str) -> bool:
        """Loads Q-table and metadata from disk if file exists."""
        if not os.path.exists(filepath):
            return False
        data = np.load(filepath)
        self.q_table = data["q_table"]
        self.n_table = data["n_table"]
        self.total_episodes_trained = int(data["total_episodes"])
        self.epsilon = float(data["epsilon"])
        return True
