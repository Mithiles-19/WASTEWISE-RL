"""Waste bin domain model with capacity constraints, tiers, and overflow tracking."""
from typing import Optional, Dict, Any


class WasteBin:
    """Represents an individual waste collection bin with physical capacity and state tracking."""

    # Categorical Fill Tiers:
    # 0: Low [0%, 30%)
    # 1: Medium [30%, 70%)
    # 2: High [70%, 100%)
    # 3: Overflow (100% or active overflow)
    TIER_LOW = 0
    TIER_MEDIUM = 1
    TIER_HIGH = 2
    TIER_OVERFLOW = 3

    def __init__(
        self,
        bin_id: str,
        location_key: str,
        priority_category: str,
        priority_weight: float = 1.0,
        capacity: float = 100.0,
        initial_fill: float = 0.0,
    ):
        self.bin_id = bin_id
        self.location_key = location_key
        self.priority_category = priority_category
        self.priority_weight = float(priority_weight)
        self.capacity = float(capacity)

        self.current_fill: float = 0.0
        self.overflow_instantaneous: float = 0.0
        self.overflow_accumulated: float = 0.0
        self.is_overflow: bool = False
        self.collection_count: int = 0
        self.total_waste_collected: float = 0.0

        self.reset(initial_fill=initial_fill)

    def reset(self, initial_fill: float = 0.0) -> None:
        """Resets the bin state to start a new episode."""
        self.current_fill = min(self.capacity, max(0.0, float(initial_fill)))
        self.overflow_instantaneous = 0.0
        self.overflow_accumulated = 0.0
        self.is_overflow = (self.current_fill >= self.capacity)
        self.collection_count = 0
        self.total_waste_collected = 0.0

    def add_waste(self, amount: float) -> float:
        """Simulates incoming waste. Bounded strictly at capacity; excess counts as overflow.
        
        Returns:
            overflow_generated (float): Overflow amount exceeding capacity.
        """
        amount = max(0.0, float(amount))
        potential_fill = self.current_fill + amount

        if potential_fill > self.capacity:
            overflow = potential_fill - self.capacity
            self.current_fill = self.capacity
            self.overflow_instantaneous = overflow
            self.overflow_accumulated += overflow
            self.is_overflow = True
        else:
            overflow = 0.0
            self.current_fill = potential_fill
            self.overflow_instantaneous = 0.0
            self.is_overflow = False

        return overflow

    def empty(self) -> float:
        """Empties the waste bin completely.
        
        Returns:
            collected_amount (float): The volume of waste collected from the bin.
        """
        collected = self.current_fill
        self.total_waste_collected += collected
        self.current_fill = 0.0
        self.overflow_instantaneous = 0.0
        self.is_overflow = False
        self.collection_count += 1
        return collected

    def get_fill_ratio(self) -> float:
        """Returns fill ratio in range [0.0, 1.0]."""
        return self.current_fill / self.capacity

    def get_fill_tier(self) -> int:
        """Discretizes continuous fill into 4 discrete tiers:
        0: Low [0%, 30%)
        1: Medium [30%, 70%)
        2: High [70%, 100%)
        3: Overflow (100% or overflow occurred)
        """
        if self.is_overflow or self.current_fill >= self.capacity:
            return self.TIER_OVERFLOW
        ratio = self.get_fill_ratio()
        if ratio < 0.30:
            return self.TIER_LOW
        elif ratio < 0.70:
            return self.TIER_MEDIUM
        else:
            return self.TIER_HIGH

    def to_dict(self) -> Dict[str, Any]:
        """Serializes current bin state."""
        return {
            "bin_id": self.bin_id,
            "location_key": self.location_key,
            "priority_category": self.priority_category,
            "priority_weight": self.priority_weight,
            "capacity": self.capacity,
            "current_fill": round(self.current_fill, 2),
            "fill_ratio": round(self.get_fill_ratio(), 4),
            "fill_tier": self.get_fill_tier(),
            "is_overflow": self.is_overflow,
            "overflow_instantaneous": round(self.overflow_instantaneous, 2),
            "overflow_accumulated": round(self.overflow_accumulated, 2),
            "collection_count": self.collection_count,
            "total_waste_collected": round(self.total_waste_collected, 2),
        }
