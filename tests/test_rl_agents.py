"""Unit tests for Monte Carlo Control, Q-Learning, and Baselines."""
import pytest
import numpy as np

from rl.monte_carlo.monte_carlo_control import MonteCarloControl
from rl.agents.baselines import RandomAgent, FixedScheduleAgent, GreedyFillAgent
from rl.agents.q_learning import QLearningAgent
from simulation.environment.waste_env import WasteWiseEnv


def test_monte_carlo_control_training():
    env = WasteWiseEnv(seed=42, operating_horizon=12)
    mc = MonteCarloControl(seed=42, gamma=0.95, epsilon=0.5, epsilon_decay=0.9)

    # Train for 20 episodes
    results = mc.train(env, num_episodes=20)
    assert results["total_episodes"] == 20
    assert mc.epsilon < 0.5
    assert results["visited_state_actions"] > 0

    # Decision explanation check
    state = env.reset()
    exp = mc.get_decision_explanation(state)
    assert "agent" in exp
    assert "selected_action" in exp
    assert exp["selected_action"] in range(6)
    assert len(exp["action_values"]) == 6


def test_fixed_schedule_agent():
    env = WasteWiseEnv(seed=42, operating_horizon=12)
    agent = FixedScheduleAgent()
    state = env.reset()

    for step_idx in range(12):
        obs = env.get_continuous_observation()
        action = agent.select_action(state, observation=obs)
        assert action == agent.SCHEDULE[step_idx]
        state, _, done, _ = env.step(action)

    assert env.is_done


def test_greedy_fill_agent():
    env = WasteWiseEnv(seed=42, operating_horizon=12)
    agent = GreedyFillAgent()
    state = env.reset()

    # Step through episode
    while not env.is_done:
        obs = env.get_continuous_observation()
        action = agent.select_action(state, observation=obs)
        assert 0 <= action <= 5
        state, _, done, _ = env.step(action)

    assert env.is_done


def test_q_learning_agent():
    env = WasteWiseEnv(seed=42, operating_horizon=12)
    agent = QLearningAgent(seed=42)
    s = env.reset()

    action = agent.select_action(s, explore=False)
    assert 0 <= action <= 5

    next_s, r, done, _ = env.step(action)
    agent.update(s, action, r, next_s, done)
    # Check that Q-value was updated
    assert agent.q_table[s, action] != 0.0 or r == 0.0
