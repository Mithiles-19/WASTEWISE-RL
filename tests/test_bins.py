"""Unit tests for waste bin model, capacities, tiers, and stochastic generator."""
import pytest
import numpy as np

from simulation.bins.bin import WasteBin
from simulation.bins.profiles import BIN_PROFILES
from simulation.bins.waste_generator import WasteGenerationEngine, DayType


def test_bin_initialization():
    b = WasteBin("Bin_A", "Bin_A", "Residential", priority_weight=1.0, capacity=100.0, initial_fill=25.0)
    assert b.bin_id == "Bin_A"
    assert b.current_fill == 25.0
    assert b.capacity == 100.0
    assert not b.is_overflow
    assert b.overflow_instantaneous == 0.0
    assert b.overflow_accumulated == 0.0
    assert b.get_fill_tier() == WasteBin.TIER_LOW  # 25% < 30%


def test_bin_fill_tiers():
    b = WasteBin("Bin_B", "Bin_B", "Commercial", capacity=100.0, initial_fill=0.0)
    
    # Low tier [0%, 30%)
    b.current_fill = 29.9
    assert b.get_fill_tier() == WasteBin.TIER_LOW

    # Medium tier [30%, 70%)
    b.current_fill = 30.0
    assert b.get_fill_tier() == WasteBin.TIER_MEDIUM
    b.current_fill = 69.9
    assert b.get_fill_tier() == WasteBin.TIER_MEDIUM

    # High tier [70%, 100%)
    b.current_fill = 70.0
    assert b.get_fill_tier() == WasteBin.TIER_HIGH
    b.current_fill = 99.9
    assert b.get_fill_tier() == WasteBin.TIER_HIGH

    # Overflow tier (>= 100%)
    b.current_fill = 100.0
    assert b.get_fill_tier() == WasteBin.TIER_OVERFLOW


def test_bin_capacity_capping_and_overflow():
    b = WasteBin("Bin_C", "Bin_C", "Healthcare", capacity=100.0, initial_fill=80.0)
    
    # Add 15 units -> total 95 units, no overflow
    ovf = b.add_waste(15.0)
    assert ovf == 0.0
    assert b.current_fill == 95.0
    assert not b.is_overflow
    assert b.overflow_accumulated == 0.0

    # Add 20 units -> 95 + 20 = 115 -> current capped at 100, overflow = 15
    ovf = b.add_waste(20.0)
    assert ovf == 15.0
    assert b.current_fill == 100.0
    assert b.is_overflow
    assert b.overflow_instantaneous == 15.0
    assert b.overflow_accumulated == 15.0

    # Add another 10 units -> current capped at 100, overflow = 10, accumulated = 25
    ovf2 = b.add_waste(10.0)
    assert ovf2 == 10.0
    assert b.current_fill == 100.0
    assert b.overflow_accumulated == 25.0


def test_bin_empty():
    b = WasteBin("Bin_A", "Bin_A", "Residential", capacity=100.0, initial_fill=65.0)
    b.overflow_instantaneous = 5.0
    b.is_overflow = True

    collected = b.empty()
    assert collected == 65.0
    assert b.current_fill == 0.0
    assert b.overflow_instantaneous == 0.0
    assert not b.is_overflow
    assert b.collection_count == 1
    assert b.total_waste_collected == 65.0


def test_waste_generator_non_negative_and_profiles():
    engine = WasteGenerationEngine(seed=42)
    
    for bin_id in BIN_PROFILES:
        for hour in range(12):
            inc = engine.generate_increment(bin_id, hour, DayType.WEEKDAY)
            assert inc >= 0.0, f"Waste increment for {bin_id} at hour {hour} was negative: {inc}"


def test_waste_generator_school_weekday_vs_weekend():
    engine = WasteGenerationEngine(seed=123)
    
    weekday_school_waste = [
        engine.generate_increment("Bin_D", h, DayType.WEEKDAY) for h in range(1, 7)
    ]
    weekend_school_waste = [
        engine.generate_increment("Bin_D", h, DayType.WEEKEND) for h in range(1, 7)
    ]
    
    assert np.mean(weekday_school_waste) > np.mean(weekend_school_waste) * 3.0


def test_waste_generator_park_festival_surge():
    engine = WasteGenerationEngine(seed=999)
    
    normal_park_waste = [
        engine.generate_increment("Bin_E", h, DayType.WEEKDAY) for h in range(12)
    ]
    festival_park_waste = [
        engine.generate_increment("Bin_E", h, DayType.FESTIVAL) for h in range(12)
    ]
    
    assert np.mean(festival_park_waste) > np.mean(normal_park_waste) * 2.0
