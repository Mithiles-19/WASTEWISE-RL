"""Policy evaluation and benchmark comparison service."""
from typing import Dict, Any, List, Optional
import numpy as np

from simulation.environment.waste_env import WasteWiseEnv
from simulation.scenarios.scenario_manager import ScenarioManager
from rl.agents.base_agent import BaseAgent
from rl.agents.baselines import RandomAgent, FixedScheduleAgent, GreedyFillAgent


class PolicyEvaluator:
    """Evaluates multiple policies across stochastic simulation episodes."""

    @classmethod
    def evaluate_agent(
        cls,
        agent: BaseAgent,
        scenario_name: str = "normal_weekday",
        num_episodes: int = 20,
        seed_start: int = 100,
    ) -> Dict[str, Any]:
        """Runs evaluation rollouts and calculates statistical performance aggregates."""
        scenario = ScenarioManager.get_preset(scenario_name)
        rewards: List[float] = []
        distances: List[float] = []
        fuels: List[float] = []
        collected_wastes: List[float] = []
        raw_overflows: List[float] = []
        overflow_counts: List[int] = []
        unnecessary_counts: List[int] = []

        for ep in range(num_episodes):
            seed = seed_start + ep
            env = WasteWiseEnv(seed=seed, scenario=scenario, operating_horizon=12)
            state = env.reset(seed=seed)
            ep_reward = 0.0

            while not env.is_done:
                obs = env.get_continuous_observation()
                action = agent.select_action(state, observation=obs, explore=False)
                state, reward, done, _ = env.step(action)
                ep_reward += reward

            summary = env.get_metrics()
            rewards.append(ep_reward)
            distances.append(summary["total_distance_km"])
            fuels.append(summary["total_fuel_liters"])
            collected_wastes.append(summary["total_waste_collected"])
            raw_overflows.append(summary["total_raw_overflow"])
            overflow_counts.append(summary["overflow_event_count"])
            unnecessary_counts.append(summary["unnecessary_collection_count"])

        return {
            "agent": agent.name,
            "scenario": scenario_name,
            "num_episodes": num_episodes,
            "mean_reward": round(float(np.mean(rewards)), 2),
            "std_reward": round(float(np.std(rewards)), 2),
            "mean_distance_km": round(float(np.mean(distances)), 2),
            "mean_fuel_liters": round(float(np.mean(fuels)), 2),
            "mean_waste_collected": round(float(np.mean(collected_wastes)), 2),
            "mean_raw_overflow": round(float(np.mean(raw_overflows)), 2),
            "total_overflow_events": int(np.sum(overflow_counts)),
            "total_unnecessary_visits": int(np.sum(unnecessary_counts)),
            "collection_efficiency": round(
                float(np.mean(collected_wastes) / max(0.1, np.mean(fuels))), 2
            ),
        }

    @classmethod
    def compare_all_policies(
        cls,
        mc_agent: Optional[BaseAgent] = None,
        scenario_name: str = "normal_weekday",
        num_episodes: int = 15,
    ) -> List[Dict[str, Any]]:
        """Runs side-by-side comparison across all active agents."""
        agents = [
            FixedScheduleAgent(),
            GreedyFillAgent(),
            RandomAgent(seed=42),
        ]
        if mc_agent is not None:
            agents.insert(0, mc_agent)

        results = []
        for ag in agents:
            res = cls.evaluate_agent(ag, scenario_name=scenario_name, num_episodes=num_episodes)
            results.append(res)

        return results
