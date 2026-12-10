"""Multi-objective reward function calculation with unit calibration."""
from dataclasses import dataclass
from typing import Dict, Any, Tuple


@dataclass
class RewardWeights:
    """Configurable weights for the multi-objective reward function:
    R = - alpha * O - beta * F - gamma * W + delta * C
    """
    alpha_overflow: float = 2.0         # Penalty per priority-weighted unit of overflow
    beta_travel_dist: float = 0.5       # Cost per kilometer of transit
    gamma_unnecessary: float = 15.0     # Penalty for emptying nearly-empty bin (<30% fill)
    delta_collection: float = 0.4       # Benefit per priority-weighted unit of waste collected


class RewardCalculator:
    """Computes transparent, balanced reward signals avoiding objective dominance."""

    def __init__(self, weights: RewardWeights = RewardWeights()):
        self.weights = weights

    def compute(
        self,
        priority_weighted_overflow: float,
        travel_distance_km: float,
        is_unnecessary_collection: bool,
        priority_weighted_collection: float,
    ) -> Tuple[float, Dict[str, float]]:
        """Calculates scalar reward and returns structured component breakdown.
        
        Args:
            priority_weighted_overflow: Sum of (priority * overflow_amount).
            travel_distance_km: Distance covered during transit.
            is_unnecessary_collection: True if truck emptied a Low tier (<30%) bin.
            priority_weighted_collection: Sum of (priority * waste_collected).
            
        Returns:
            scalar_reward: Combined reward for the current step.
            breakdown: Dictionary of reward components for logging.
        """
        overflow_penalty = self.weights.alpha_overflow * priority_weighted_overflow
        travel_cost = self.weights.beta_travel_dist * travel_distance_km
        unnecessary_penalty = self.weights.gamma_unnecessary if is_unnecessary_collection else 0.0
        collection_reward = self.weights.delta_collection * priority_weighted_collection

        net_reward = - overflow_penalty - travel_cost - unnecessary_penalty + collection_reward

        breakdown = {
            "net_reward": round(net_reward, 3),
            "overflow_penalty": round(-overflow_penalty, 3),
            "travel_cost": round(-travel_cost, 3),
            "unnecessary_penalty": round(-unnecessary_penalty, 3),
            "collection_reward": round(collection_reward, 3),
        }

        return net_reward, breakdown
