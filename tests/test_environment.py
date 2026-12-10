"""Unit tests for WasteWiseEnv episodic stepping, actions, and limits."""
import pytest
from simulation.environment.waste_env import WasteWiseEnv


def test_environment_reset_and_initial_state():
    env = WasteWiseEnv(seed=42, operating_horizon=12)
    s0 = env.reset()
    
    assert isinstance(s0, int)
    assert 0 <= s0 < 73728
    assert env.current_step == 0
    assert not env.is_done
    assert env.truck.current_location == "Depot"


def test_environment_12_step_episode():
    env = WasteWiseEnv(seed=101, operating_horizon=12)
    env.reset()

    # Take 12 actions (visiting bins sequentially)
    actions = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 0]
    
    total_reward = 0.0
    for step_idx, a in enumerate(actions):
        next_s, r, done, info = env.step(a)
        total_reward += r
        assert isinstance(next_s, int)
        assert isinstance(r, float)
        assert "reward_breakdown" in info
        
        if step_idx < 11:
            assert not done
        else:
            assert done

    assert env.is_done
    metrics = env.get_metrics()
    assert metrics["steps_completed"] == 12
    assert pytest.approx(metrics["total_reward"], 0.01) == total_reward

    # Calling step after done should raise RuntimeError
    with pytest.raises(RuntimeError):
        env.step(0)


def test_render_state_ascii():
    env = WasteWiseEnv(seed=7)
    env.reset()
    text = env.render_state(mode="text")
    assert "WASTEWISE-RL SIMULATION" in text
    assert "Bin_A" in text
    assert "Bin_C" in text
    assert "Healthcare" in text
