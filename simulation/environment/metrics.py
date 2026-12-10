"""Telemetry and metrics aggregation for episodic runs."""
from typing import List, Dict, Any


class SimulationMetrics:
    """Records and aggregates step-level and episode-level simulation metrics."""

    def __init__(self):
        self.step_history: List[Dict[str, Any]] = []
        self.total_reward: float = 0.0
        self.total_raw_overflow: float = 0.0
        self.total_weighted_overflow: float = 0.0
        self.total_distance_km: float = 0.0
        self.total_fuel_liters: float = 0.0
        self.total_waste_collected: float = 0.0
        self.unnecessary_collection_count: int = 0
        self.overflow_event_count: int = 0

    def reset(self) -> None:
        """Resets all metrics counters for a fresh episode."""
        self.step_history.clear()
        self.total_reward = 0.0
        self.total_raw_overflow = 0.0
        self.total_weighted_overflow = 0.0
        self.total_distance_km = 0.0
        self.total_fuel_liters = 0.0
        self.total_waste_collected = 0.0
        self.unnecessary_collection_count = 0
        self.overflow_event_count = 0

    def record_step(
        self,
        step: int,
        action: int,
        reward: float,
        reward_breakdown: Dict[str, float],
        distance_km: float,
        fuel_liters: float,
        raw_overflow: float,
        weighted_overflow: float,
        waste_collected: float,
        is_unnecessary: bool,
        truck_location: str,
        bin_fills: Dict[str, float],
    ) -> None:
        """Records telemetry for an individual step."""
        self.total_reward += reward
        self.total_distance_km += distance_km
        self.total_fuel_liters += fuel_liters
        self.total_raw_overflow += raw_overflow
        self.total_weighted_overflow += weighted_overflow
        self.total_waste_collected += waste_collected

        if is_unnecessary:
            self.unnecessary_collection_count += 1
        if raw_overflow > 0.0:
            self.overflow_event_count += 1

        self.step_history.append({
            "step": step,
            "action": action,
            "truck_location": truck_location,
            "reward": round(reward, 3),
            "reward_breakdown": reward_breakdown,
            "distance_km": round(distance_km, 2),
            "fuel_liters": round(fuel_liters, 3),
            "raw_overflow": round(raw_overflow, 2),
            "weighted_overflow": round(weighted_overflow, 2),
            "waste_collected": round(waste_collected, 2),
            "is_unnecessary": is_unnecessary,
            "bin_fills": {k: round(v, 2) for k, v in bin_fills.items()},
        })

    def get_summary(self) -> Dict[str, Any]:
        """Returns comprehensive episode performance metrics."""
        return {
            "total_reward": round(self.total_reward, 2),
            "total_distance_km": round(self.total_distance_km, 2),
            "total_fuel_liters": round(self.total_fuel_liters, 2),
            "total_waste_collected": round(self.total_waste_collected, 2),
            "total_raw_overflow": round(self.total_raw_overflow, 2),
            "total_weighted_overflow": round(self.total_weighted_overflow, 2),
            "overflow_event_count": self.overflow_event_count,
            "unnecessary_collection_count": self.unnecessary_collection_count,
            "steps_completed": len(self.step_history),
        }
