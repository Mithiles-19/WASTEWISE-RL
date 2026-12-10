"""Unit tests for deterministic reproducibility using random seeds."""
import pytest
from simulation.environment.waste_env import WasteWiseEnv


def test_reproducibility_with_identical_seeds():
    env1 = WasteWiseEnv(seed=42)
    s0_1 = env1.reset(seed=42)
    
    env2 = WasteWiseEnv(seed=42)
    s0_2 = env2.reset(seed=42)
    
    assert s0_1 == s0_2

    # Step through identical sequence of actions
    actions = [1, 3, 2, 4, 5, 0, 1, 2, 3, 4, 5, 0]
    
    for a in actions:
        s1, r1, d1, info1 = env1.step(a)
        s2, r2, d2, info2 = env2.step(a)
        
        assert s1 == s2
        assert pytest.approx(r1, 1e-6) == r2
        assert d1 == d2
        assert pytest.approx(info1["raw_overflow"], 1e-6) == info2["raw_overflow"]
        assert pytest.approx(info1["fuel_liters"], 1e-6) == info2["fuel_liters"]


def test_divergence_with_different_seeds():
    env1 = WasteWiseEnv(seed=111)
    env1.reset(seed=111)
    
    env2 = WasteWiseEnv(seed=999)
    env2.reset(seed=999)
    
    # Even on the same actions, waste increments should differ due to different seeds
    rewards1 = [env1.step(a)[1] for a in [1, 2, 3, 4, 5]]
    rewards2 = [env2.step(a)[1] for a in [1, 2, 3, 4, 5]]
    
    assert rewards1 != rewards2
