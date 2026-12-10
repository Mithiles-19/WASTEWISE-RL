"""Unit tests for multi-objective reward calculation and balancing."""
import pytest
from simulation.environment.reward import RewardCalculator, RewardWeights


def test_reward_weights_components():
    weights = RewardWeights(
        alpha_overflow=2.0,
        beta_travel_dist=0.5,
        gamma_unnecessary=15.0,
        delta_collection=0.4,
    )
    calc = RewardCalculator(weights=weights)

    # Case 1: Pure travel, no overflow, no collection, not unnecessary
    reward, breakdown = calc.compute(
        priority_weighted_overflow=0.0,
        travel_distance_km=10.0,
        is_unnecessary_collection=False,
        priority_weighted_collection=0.0,
    )
    assert reward == -5.0
    assert breakdown["travel_cost"] == -5.0

    # Case 2: High collection benefit
    reward2, breakdown2 = calc.compute(
        priority_weighted_overflow=0.0,
        travel_distance_km=5.0,
        is_unnecessary_collection=False,
        priority_weighted_collection=80.0,
    )
    # - (0.5 * 5.0) + (0.4 * 80.0) = -2.5 + 32.0 = 29.5
    assert pytest.approx(reward2, 0.001) == 29.5

    # Case 3: Severe overflow and unnecessary collection
    reward3, breakdown3 = calc.compute(
        priority_weighted_overflow=20.0,
        travel_distance_km=4.0,
        is_unnecessary_collection=True,
        priority_weighted_collection=10.0,
    )
    # - (2.0 * 20.0) - (0.5 * 4.0) - 15.0 + (0.4 * 10.0) = -40 - 2 - 15 + 4 = -53.0
    assert pytest.approx(reward3, 0.001) == -53.0
    assert breakdown3["overflow_penalty"] == -40.0
    assert breakdown3["unnecessary_penalty"] == -15.0
