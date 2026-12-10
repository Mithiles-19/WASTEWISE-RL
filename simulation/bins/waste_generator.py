"""Stochastic waste generation engine supporting diurnal cycles, day types, and spikes."""
from enum import Enum
from typing import Optional, Dict
import numpy as np
from .profiles import BIN_PROFILES, BinProfile


class DayType(str, Enum):
    """Enumeration of operational day scenarios."""
    WEEKDAY = "weekday"
    WEEKEND = "weekend"
    FESTIVAL = "festival"


class WasteGenerationEngine:
    """Generates stochastic waste increments according to urban bin profiles and temporal scenarios."""

    def __init__(self, seed: Optional[int] = None):
        self._rng = np.random.default_rng(seed)

    def reseed(self, seed: Optional[int]) -> None:
        """Reseeds the random number generator for exact reproducibility."""
        self._rng = np.random.default_rng(seed)

    def generate_increment(
        self,
        bin_id: str,
        hour_step: int,
        day_type: DayType = DayType.WEEKDAY,
        event_multiplier: float = 1.0,
    ) -> float:
        """Samples the waste increment (volume units) generated during the given hour.
        
        Args:
            bin_id: ID of the bin ('Bin_A' .. 'Bin_E').
            hour_step: Discrete hour in [0..11].
            day_type: Operating scenario (WEEKDAY, WEEKEND, FESTIVAL).
            event_multiplier: External demand multiplier (e.g. weather / special events).
            
        Returns:
            amount: Non-negative float waste increment.
        """
        profile = BIN_PROFILES[bin_id]
        mean = profile.base_mean
        std = profile.base_std

        # Apply domain-specific temporal adjustments
        if bin_id == "Bin_A":
            # Residential: Morning (0-2) and Evening (8-11) domestic spikes
            diurnal = 1.0 + 0.35 * np.sin(2 * np.pi * (hour_step - 2) / 12.0)
            if day_type == DayType.WEEKEND:
                diurnal *= 1.15
            elif day_type == DayType.FESTIVAL:
                diurnal *= 1.30
            mean *= max(0.5, diurnal)

        elif bin_id == "Bin_B":
            # Shopping District: Ramps up during afternoon and evening
            ramp = 0.5 + 0.9 * (hour_step / 11.0)
            if day_type == DayType.WEEKEND:
                ramp *= 1.40  # Heavy weekend shopping
            elif day_type == DayType.FESTIVAL:
                ramp *= 1.70  # Major holiday shopping surge
            mean *= ramp

        elif bin_id == "Bin_C":
            # Hospital Area: High continuous clinical generation 24/7 with minimal variation
            hospital_factor = 1.0
            if day_type == DayType.FESTIVAL:
                hospital_factor = 1.15  # Emergency room / holiday activity
            mean *= hospital_factor

        elif bin_id == "Bin_D":
            # School Campus: Active during weekday operating hours (steps 1..7); near zero otherwise
            if day_type == DayType.WEEKDAY:
                if 1 <= hour_step <= 7:
                    mean *= 1.25
                else:
                    mean *= 0.15  # After school hours
            else:
                mean = 0.8  # Weekend / holidays schools closed

        elif bin_id == "Bin_E":
            # Public Park: Highly variable; quiet on weekdays, high surges on weekends and festivals
            if day_type == DayType.WEEKEND:
                mean *= 2.20
                std *= 1.50
            elif day_type == DayType.FESTIVAL:
                mean *= 2.80  # Festival crowds
                std *= 2.00
            else:
                mean *= 0.80

        elif bin_id == "Bin_F":
            # Industrial Harbor: Steady heavy generation weekdays, reduced weekends
            if day_type == DayType.WEEKEND:
                mean *= 0.60
            else:
                mean *= 1.20

        elif bin_id == "Bin_G":
            # Financial District: High daytime business peak (hours 2..8)
            if day_type == DayType.WEEKDAY:
                mean *= (1.30 if 2 <= hour_step <= 8 else 0.40)
            else:
                mean *= 0.35

        elif bin_id == "Bin_H":
            # Tech Innovation Hub: Steady daytime project activity
            if day_type == DayType.WEEKDAY:
                mean *= (1.20 if 1 <= hour_step <= 9 else 0.50)
            else:
                mean *= 0.50

        # Apply global event multiplier
        mean *= event_multiplier
        std *= np.sqrt(event_multiplier)

        # Sample from Gaussian distribution and truncate at zero
        sample = self._rng.normal(loc=mean, scale=std)
        return float(max(0.0, sample))

    def generate_all(
        self,
        hour_step: int,
        day_type: DayType = DayType.WEEKDAY,
        event_multiplier: float = 1.0,
    ) -> Dict[str, float]:
        """Generates waste increments for all 5 bins simultaneously."""
        return {
            b_id: self.generate_increment(b_id, hour_step, day_type, event_multiplier)
            for b_id in BIN_PROFILES
        }
