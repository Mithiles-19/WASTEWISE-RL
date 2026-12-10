"""WasteWiseEnv: Core episodic simulation environment for adaptive waste collection."""
from typing import Dict, Any, Tuple, Optional, List
import numpy as np

from ..city.city import City
from ..bins.bin import WasteBin
from ..bins.profiles import BIN_PROFILES
from ..bins.waste_generator import WasteGenerationEngine, DayType
from ..truck.truck import GarbageTruck
from ..scenarios.scenario_manager import SimulationScenario, ScenarioManager
from .state_encoder import StateEncoder
from .reward import RewardCalculator, RewardWeights
from .metrics import SimulationMetrics


class WasteWiseEnv:
    """Core academic simulation environment for WASTEWISE-RL.
    
    Provides standard episodic simulation stepping, stochastic bin fill dynamics,
    truck routing over a weighted city graph, state encoding into 73,728 discrete states,
    and multi-objective reward calculation.
    """

    ACTION_DEPOT = 0
    ACTION_BIN_A = 1
    ACTION_BIN_B = 2
    ACTION_BIN_C = 3
    ACTION_BIN_D = 4
    ACTION_BIN_E = 5

    ACTION_MAP = {
        0: "Depot",
        1: "Bin_A",
        2: "Bin_B",
        3: "Bin_C",
        4: "Bin_D",
        5: "Bin_E",
        6: "Bin_F",
        7: "Bin_G",
        8: "Bin_H",
    }

    BIN_KEYS = ["Bin_A", "Bin_B", "Bin_C", "Bin_D", "Bin_E"]
    EXTENDED_BIN_KEYS = ["Bin_A", "Bin_B", "Bin_C", "Bin_D", "Bin_E", "Bin_F", "Bin_G", "Bin_H"]

    def __init__(
        self,
        seed: Optional[int] = None,
        operating_horizon: int = 12,
        scenario: Optional[SimulationScenario] = None,
        reward_weights: Optional[RewardWeights] = None,
        initial_bin_fill_range: Tuple[float, float] = (15.0, 35.0),
        extended: bool = False,
    ):
        self.operating_horizon = operating_horizon
        self.initial_bin_fill_range = initial_bin_fill_range
        self.scenario = scenario or ScenarioManager.get_preset("normal_weekday")
        self.seed = seed
        self.extended = extended
        self._rng = np.random.default_rng(seed)

        # Core Subsystems
        self.city = City(seed=seed, extended=extended)
        self.generator = WasteGenerationEngine(seed=seed)
        self.reward_calculator = RewardCalculator(weights=reward_weights or RewardWeights())
        self.metrics = SimulationMetrics()
        self.truck = GarbageTruck(operating_horizon_hours=float(operating_horizon))

        # Active bins in city
        self.active_bin_keys = self.EXTENDED_BIN_KEYS if extended else self.BIN_KEYS

        # Instantiate Waste Bins
        self.bins: Dict[str, WasteBin] = {}
        for b_id in self.active_bin_keys:
            prof = BIN_PROFILES[b_id]
            self.bins[b_id] = WasteBin(
                bin_id=b_id,
                location_key=b_id,
                priority_category=prof.priority_category,
                priority_weight=prof.priority_weight,
                capacity=100.0,
            )

        # Simulation Step State
        self.current_step: int = 0
        self.is_done: bool = False

        # Initial Reset
        self.reset(seed=seed)

    def reset(
        self,
        seed: Optional[int] = None,
        scenario: Optional[SimulationScenario] = None,
    ) -> int:
        """Resets the simulation to the beginning of a fresh 12-hour working day.
        
        Returns:
            initial_state_idx: Bijective discrete state index in [0, 73727].
        """
        if seed is not None:
            self.seed = seed
            self._rng = np.random.default_rng(seed)
            self.generator.reseed(seed)

        if scenario is not None:
            self.scenario = scenario

        self.current_step = 0
        self.is_done = False
        self.metrics.reset()

        # Reset Truck to Depot
        self.truck.reset(initial_location="Depot")

        # Initialize Bins with randomized realistic starting levels
        low, high = self.initial_bin_fill_range
        for b_id in self.active_bin_keys:
            init_fill = float(self._rng.uniform(low, high))
            self.bins[b_id].reset(initial_fill=init_fill)

        return self.get_state()

    def step(self, action: int) -> Tuple[int, float, bool, Dict[str, Any]]:
        """Executes one simulation step (1 hour).
        
        Step lifecycle:
        1. Observe current state.
        2. Validate action and determine destination.
        3. Move truck and compute travel distance/fuel.
        4. Collect waste if destination is a bin.
        5. Generate new waste across all bins.
        6. Calculate overflow.
        7. Calculate reward.
        8. Record metrics and check termination.
        
        Returns:
            (next_state_idx, reward, is_done, info)
        """
        if self.is_done:
            raise RuntimeError("Simulation episode has ended. Call reset() before calling step().")

        if action not in self.ACTION_MAP:
            raise ValueError(f"Invalid action {action}. Must be in {list(self.ACTION_MAP.keys())}")

        destination = self.ACTION_MAP[action]

        # 3. Move Truck
        distance_km, fuel_travel = self.move_truck(destination)

        # 4. Collect Waste
        collected_waste, was_unnecessary = self.collect_waste(destination)

        # 5. Generate New Waste for all bins
        new_waste = self.generate_waste()

        # 6. Update Bins and compute Overflow
        step_raw_overflow, step_weighted_overflow = self.update_bins(new_waste)

        # 7. Calculate Reward
        reward, breakdown = self.calculate_reward(
            weighted_overflow=step_weighted_overflow,
            distance_km=distance_km,
            is_unnecessary=was_unnecessary,
            destination=destination,
            collected_amount=collected_waste,
        )

        # 8. Update Simulation Metrics
        total_fuel = fuel_travel + (self.truck.collection_idle_fuel if collected_waste > 0 else 0.0)
        self.metrics.record_step(
            step=self.current_step,
            action=action,
            reward=reward,
            reward_breakdown=breakdown,
            distance_km=distance_km,
            fuel_liters=total_fuel,
            raw_overflow=step_raw_overflow,
            weighted_overflow=step_weighted_overflow,
            waste_collected=collected_waste,
            is_unnecessary=was_unnecessary,
            truck_location=self.truck.current_location,
            bin_fills={b_id: self.bins[b_id].current_fill for b_id in self.active_bin_keys},
        )

        # Advance step
        self.current_step += 1
        if self.current_step >= self.operating_horizon:
            self.is_done = True

        next_state = self.get_state()

        info = {
            "step": self.current_step,
            "action": action,
            "destination": destination,
            "distance_km": distance_km,
            "fuel_liters": total_fuel,
            "waste_collected": collected_waste,
            "raw_overflow": step_raw_overflow,
            "weighted_overflow": step_weighted_overflow,
            "reward_breakdown": breakdown,
            "is_unnecessary": was_unnecessary,
            "continuous_observation": self.get_continuous_observation(),
        }

        return next_state, reward, self.is_done, info

    def get_state(self) -> int:
        """Returns the discrete bijective state index in [0, 73727].
        
        For extended topologies, the state index projects the primary 5 priority bins
        and clamps the truck location index to maintain full tabular RL compatibility.
        """
        primary_keys = self.active_bin_keys[:5]
        bin_tiers = tuple(self.bins[b_id].get_fill_tier() for b_id in primary_keys)
        raw_loc_idx = City.get_index_by_location_key(self.truck.current_location)
        truck_loc_idx = min(raw_loc_idx, 5)
        time_step = min(self.current_step, self.operating_horizon - 1)
        return StateEncoder.encode(bin_tiers, truck_loc_idx, time_step)  # type: ignore

    def get_continuous_observation(self) -> Dict[str, Any]:
        """Provides detailed continuous state information for logging and UI rendering."""
        return {
            "step": self.current_step,
            "remaining_hours": self.truck.remaining_working_hours,
            "truck_location": self.truck.current_location,
            "bins": {b_id: b.to_dict() for b_id, b in self.bins.items()},
            "truck": self.truck.to_dict(),
        }

    def generate_waste(self) -> Dict[str, float]:
        """Samples new stochastic waste increments for all active bins for the current step."""
        all_waste = self.generator.generate_all(
            hour_step=min(self.current_step, 11),
            day_type=self.scenario.day_type,
            event_multiplier=self.scenario.event_multiplier,
        )
        return {b_id: all_waste[b_id] for b_id in self.active_bin_keys if b_id in all_waste}

    def update_bins(self, waste_increments: Dict[str, float]) -> Tuple[float, float]:
        """Adds waste to each bin and aggregates overflow across the city.
        
        Returns:
            (raw_overflow, priority_weighted_overflow)
        """
        raw_overflow = 0.0
        weighted_overflow = 0.0

        for b_id, amount in waste_increments.items():
            if b_id in self.bins:
                b = self.bins[b_id]
                ovf = b.add_waste(amount)
                raw_overflow += ovf
                weighted_overflow += ovf * b.priority_weight

        return raw_overflow, weighted_overflow

    def move_truck(self, destination: str) -> Tuple[float, float]:
        """Moves the garbage truck to the destination and deducts fuel.
        
        Returns:
            (distance_km, fuel_spent)
        """
        origin = self.truck.current_location
        if origin == destination:
            dist = 0.0
        else:
            dist = self.city.get_distance(origin, destination)

        fuel_spent = self.truck.travel_to(
            destination=destination,
            distance_km=dist,
            transit_time_hours=1.0,
        )
        return dist, fuel_spent

    def collect_waste(self, destination: str) -> Tuple[float, bool]:
        """Collects waste if destination is a bin.
        
        Returns:
            (volume_collected, is_unnecessary)
        """
        if destination == "Depot":
            return 0.0, False

        b = self.bins[destination]
        # Check if collection is premature (< 30% fill capacity)
        is_unnecessary = (b.get_fill_tier() == WasteBin.TIER_LOW)
        collected = self.truck.collect(b, step_index=self.current_step)
        return collected, is_unnecessary

    def calculate_reward(
        self,
        weighted_overflow: float,
        distance_km: float,
        is_unnecessary: bool,
        destination: str,
        collected_amount: float,
    ) -> Tuple[float, Dict[str, float]]:
        """Calculates step reward."""
        priority_weight = 1.0
        if destination in self.bins:
            priority_weight = self.bins[destination].priority_weight

        weighted_collection = collected_amount * priority_weight

        return self.reward_calculator.compute(
            priority_weighted_overflow=weighted_overflow,
            travel_distance_km=distance_km,
            is_unnecessary_collection=is_unnecessary,
            priority_weighted_collection=weighted_collection,
        )

    def get_metrics(self) -> Dict[str, Any]:
        """Returns episode performance metrics."""
        return self.metrics.get_summary()

    def render_state(self, mode: str = "text") -> str:
        """Renders the current state as a formatted ASCII dashboard string."""
        summary_lines = [
            f"=== WASTEWISE-RL SIMULATION [Step {self.current_step}/{self.operating_horizon}] ===",
            f"Scenario: {self.scenario.name} | Truck Location: {self.truck.current_location}",
            f"Distance: {self.truck.total_distance_travelled:.1f} km | Fuel: {self.truck.total_fuel_consumed:.2f} L",
            "----------------------------------------------------------------",
            f"{'Bin':<7} | {'Category':<14} | {'Fill %':<8} | {'Tier':<10} | {'Overflow':<10} | {'Priority'}",
            "----------------------------------------------------------------",
        ]

        tier_names = ["Low", "Medium", "High", "OVERFLOW"]
        for b_id in self.active_bin_keys:
            b = self.bins[b_id]
            tier_str = tier_names[b.get_fill_tier()]
            ratio_pct = f"{b.get_fill_ratio() * 100:.1f}%"
            ovf_str = f"{b.overflow_instantaneous:.1f}" if b.is_overflow else "-"
            summary_lines.append(
                f"{b.bin_id:<7} | {b.priority_category:<14} | {ratio_pct:<8} | {tier_str:<10} | {ovf_str:<10} | {b.priority_weight:.1f}"
            )
        summary_lines.append("================================================================")
        rendered = "\n".join(summary_lines)
        if mode == "print":
            print(rendered)
        return rendered
