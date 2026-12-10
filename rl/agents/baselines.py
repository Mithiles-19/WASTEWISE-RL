"""Standard benchmark baseline policies for comparative evaluation."""
from typing import Dict, Any, Optional, List
import numpy as np

from .base_agent import BaseAgent
from simulation.environment.waste_env import WasteWiseEnv


class RandomAgent(BaseAgent):
    """Uniformly selects random valid actions at every step."""

    def __init__(self, seed: Optional[int] = 42):
        super().__init__(name="Random Agent", num_actions=6)
        self._rng = np.random.default_rng(seed)

    def select_action(
        self,
        state_idx: int,
        observation: Optional[Dict[str, Any]] = None,
        explore: bool = False,
    ) -> int:
        return int(self._rng.integers(0, self.num_actions))

    def get_decision_explanation(
        self,
        state_idx: int,
        observation: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        act = self.select_action(state_idx, observation)
        action_names = ["Depot", "Bin_A", "Bin_B", "Bin_C", "Bin_D", "Bin_E"]
        return {
            "agent": "Random Agent",
            "selected_action": act,
            "destination": action_names[act],
            "action_values": {name: 0.0 for name in action_names},
            "reason": "Uniform random baseline action without state awareness.",
        }


class FixedScheduleAgent(BaseAgent):
    """Executes a fixed static cyclic route schedule.
    
    Standard municipal pattern:
    Depot -> Bin C (Hospital) -> Bin B (Commercial) -> Bin A (Residential)
    -> Bin E (Park) -> Bin D (School) -> Bin B -> Bin C -> Bin A -> Bin E -> Bin D -> Depot
    """

    SCHEDULE: List[int] = [
        WasteWiseEnv.ACTION_BIN_C,  # Step 1: Hospital (sanitary priority)
        WasteWiseEnv.ACTION_BIN_B,  # Step 2: Commercial (high volume)
        WasteWiseEnv.ACTION_BIN_A,  # Step 3: Residential
        WasteWiseEnv.ACTION_BIN_E,  # Step 4: Park
        WasteWiseEnv.ACTION_BIN_D,  # Step 5: School
        WasteWiseEnv.ACTION_BIN_B,  # Step 6: Commercial afternoon
        WasteWiseEnv.ACTION_BIN_C,  # Step 7: Hospital afternoon
        WasteWiseEnv.ACTION_BIN_A,  # Step 8: Residential evening
        WasteWiseEnv.ACTION_BIN_E,  # Step 9: Park
        WasteWiseEnv.ACTION_BIN_D,  # Step 10: School
        WasteWiseEnv.ACTION_BIN_B,  # Step 11: Commercial night
        WasteWiseEnv.ACTION_DEPOT,  # Step 12: Return to Depot
    ]

    def __init__(self):
        super().__init__(name="Fixed Schedule", num_actions=6)

    def select_action(
        self,
        state_idx: int,
        observation: Optional[Dict[str, Any]] = None,
        explore: bool = False,
    ) -> int:
        step = 0
        if observation and "step" in observation:
            step = observation["step"]
        else:
            step = state_idx % 12
        step_idx = min(step, len(self.SCHEDULE) - 1)
        return self.SCHEDULE[step_idx]

    def get_decision_explanation(
        self,
        state_idx: int,
        observation: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        act = self.select_action(state_idx, observation)
        action_names = ["Depot", "Bin_A", "Bin_B", "Bin_C", "Bin_D", "Bin_E"]
        step = observation.get("step", state_idx % 12) if observation else (state_idx % 12)
        return {
            "agent": "Fixed Schedule",
            "selected_action": act,
            "destination": action_names[act],
            "action_values": {name: (1.0 if i == act else 0.0) for i, name in enumerate(action_names)},
            "reason": f"Predetermined cyclic dispatch for operational hour {step + 1}.",
        }


class GreedyFillAgent(BaseAgent):
    """Greedy priority-weighted fill heuristic.
    
    Always selects the unvisited bin with the highest priority-weighted fill.
    If truck is at the end of the shift (step >= 11) or all bins are Low, returns to Depot.
    """

    BIN_ACTIONS = {
        "Bin_A": WasteWiseEnv.ACTION_BIN_A,
        "Bin_B": WasteWiseEnv.ACTION_BIN_B,
        "Bin_C": WasteWiseEnv.ACTION_BIN_C,
        "Bin_D": WasteWiseEnv.ACTION_BIN_D,
        "Bin_E": WasteWiseEnv.ACTION_BIN_E,
    }

    def __init__(self):
        super().__init__(name="Greedy Fill Heuristic", num_actions=6)

    def select_action(
        self,
        state_idx: int,
        observation: Optional[Dict[str, Any]] = None,
        explore: bool = False,
    ) -> int:
        step = observation.get("step", state_idx % 12) if observation else (state_idx % 12)
        
        # End of shift -> return to Depot
        if step >= 11:
            return WasteWiseEnv.ACTION_DEPOT

        if observation and "bins" in observation:
            bins = observation["bins"]
            # Find bin with highest priority_weight * current_fill
            best_urgency = -1.0
            best_action = WasteWiseEnv.ACTION_DEPOT

            for b_id, b_info in bins.items():
                fill = b_info.get("current_fill", 0.0)
                priority = b_info.get("priority_weight", 1.0)
                urgency = fill * priority
                if urgency > best_urgency and fill >= 30.0:  # Only visit if at least Medium tier
                    best_urgency = urgency
                    best_action = self.BIN_ACTIONS[b_id]

            # If all bins below 30%, pick the highest fill regardless
            if best_action == WasteWiseEnv.ACTION_DEPOT:
                for b_id, b_info in bins.items():
                    fill = b_info.get("current_fill", 0.0)
                    priority = b_info.get("priority_weight", 1.0)
                    urgency = fill * priority
                    if urgency > best_urgency:
                        best_urgency = urgency
                        best_action = self.BIN_ACTIONS[b_id]

            return best_action

        # Fallback if observation not passed: parse from state_idx
        return (state_idx % 5) + 1

    def get_decision_explanation(
        self,
        state_idx: int,
        observation: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        act = self.select_action(state_idx, observation)
        action_names = ["Depot", "Bin_A", "Bin_B", "Bin_C", "Bin_D", "Bin_E"]
        return {
            "agent": "Greedy Fill Heuristic",
            "selected_action": act,
            "destination": action_names[act],
            "action_values": {name: (1.0 if i == act else 0.0) for i, name in enumerate(action_names)},
            "reason": f"Maximum priority-weighted fill urgency at current step.",
        }
