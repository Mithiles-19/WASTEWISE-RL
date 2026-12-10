"""Trajectory sampling and rollout simulation for local planning."""
from typing import List, Dict, Any, Optional
import copy

from simulation.environment.waste_env import WasteWiseEnv
from ..agents.base_agent import BaseAgent


class TrajectorySampler:
    """Performs stochastic rollout trajectory sampling to estimate state-action values."""

    def __init__(self, env: WasteWiseEnv):
        self.env = env

    def sample_rollouts(
        self,
        agent: BaseAgent,
        num_rollouts: int = 10,
        horizon: int = 12,
    ) -> Dict[str, Any]:
        """Runs multiple simulated rollouts and aggregates metrics."""
        returns: List[float] = []
        distances: List[float] = []
        fuels: List[float] = []
        overflows: List[float] = []

        for _ in range(num_rollouts):
            state = self.env.reset()
            total_ret = 0.0

            while not self.env.is_done:
                obs = self.env.get_continuous_observation()
                action = agent.select_action(state, observation=obs, explore=False)
                state, reward, done, _ = self.env.step(action)
                total_ret += reward

            summary = self.env.get_metrics()
            returns.append(total_ret)
            distances.append(summary["total_distance_km"])
            fuels.append(summary["total_fuel_liters"])
            overflows.append(summary["total_raw_overflow"])

        return {
            "agent": agent.name,
            "rollouts": num_rollouts,
            "mean_return": round(float(sum(returns) / len(returns)), 2),
            "mean_distance_km": round(float(sum(distances) / len(distances)), 2),
            "mean_fuel_liters": round(float(sum(fuels) / len(fuels)), 2),
            "mean_overflow": round(float(sum(overflows) / len(overflows)), 2),
        }
