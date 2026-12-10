"""Scenario definitions and presets for stochastic waste generation."""
from dataclasses import dataclass
from typing import Dict, Optional
from ..bins.waste_generator import DayType


@dataclass
class SimulationScenario:
    """Configurable scenario parameterizing a simulation episode."""
    name: str
    day_type: DayType
    event_multiplier: float
    description: str


class ScenarioManager:
    """Provides standard predefined scenarios and custom scenario factory."""

    PRESETS: Dict[str, SimulationScenario] = {
        "normal_weekday": SimulationScenario(
            name="Normal Weekday",
            day_type=DayType.WEEKDAY,
            event_multiplier=1.0,
            description="Typical Monday-Friday workday: schools active, standard residential and commercial flows."
        ),
        "weekend": SimulationScenario(
            name="Weekend Surge",
            day_type=DayType.WEEKEND,
            event_multiplier=1.2,
            description="Saturday/Sunday: schools closed, major surges in public parks and shopping districts."
        ),
        "festival": SimulationScenario(
            name="Festival & Holiday Spike",
            day_type=DayType.FESTIVAL,
            event_multiplier=1.6,
            description="Public holiday / festival: extreme waste generation spikes across all public zones."
        ),
    }

    @classmethod
    def get_preset(cls, name: str) -> SimulationScenario:
        """Retrieves a preset scenario by key."""
        if name not in cls.PRESETS:
            raise KeyError(f"Unknown scenario preset '{name}'. Options: {list(cls.PRESETS.keys())}")
        return cls.PRESETS[name]
