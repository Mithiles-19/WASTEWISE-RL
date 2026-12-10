"""Sample simulation execution script demonstrating WASTEWISE-RL episodic run and visualizations."""
import os
import json
import numpy as np

from simulation.environment.waste_env import WasteWiseEnv
from simulation.scenarios.scenario_manager import ScenarioManager
from visualization.city_visualizer import CityVisualizer
from visualization.bin_visualizer import BinVisualizer
from visualization.route_visualizer import RouteVisualizer


def run_sample_episode(seed: int = 42, scenario_name: str = "normal_weekday"):
    print("=" * 70)
    print("  WASTEWISE-RL: SAMPLE SIMULATION RUN")
    print(f"  Seed: {seed} | Scenario: {scenario_name}")
    print("=" * 70)

    output_dir = os.path.join(os.path.dirname(__file__), "outputs")
    os.makedirs(output_dir, exist_ok=True)

    scenario = ScenarioManager.get_preset(scenario_name)
    env = WasteWiseEnv(seed=seed, scenario=scenario, operating_horizon=12)
    s0 = env.reset(seed=seed)

    print(f"\n[Initial State] Discrete State Index: {s0}")
    print(env.render_state(mode="text"))

    # Generate and save City Graph
    city_graph_path = os.path.join(output_dir, "city_graph.png")
    CityVisualizer.plot_city_graph(city=env.city, save_path=city_graph_path)
    print(f"[Visualization Saved] City graph -> {city_graph_path}")

    # Heuristic demonstration policy:
    # Truck visits bins based on urgency, with high priority given to Bin C (Hospital) and high fill bins,
    # then returns to Depot at hour 11.
    demonstration_actions = [
        WasteWiseEnv.ACTION_BIN_C,  # Step 1: Visit Hospital (Bin C)
        WasteWiseEnv.ACTION_BIN_B,  # Step 2: Visit Shopping (Bin B)
        WasteWiseEnv.ACTION_BIN_A,  # Step 3: Visit Residential (Bin A)
        WasteWiseEnv.ACTION_BIN_E,  # Step 4: Visit Park (Bin E)
        WasteWiseEnv.ACTION_BIN_D,  # Step 5: Visit School (Bin D)
        WasteWiseEnv.ACTION_BIN_B,  # Step 6: Return to Shopping (Bin B) due to rapid afternoon accumulation
        WasteWiseEnv.ACTION_BIN_C,  # Step 7: Return to Hospital (Bin C) critical collection
        WasteWiseEnv.ACTION_BIN_A,  # Step 8: Visit Residential (Bin A) evening domestic surge
        WasteWiseEnv.ACTION_BIN_E,  # Step 9: Visit Park (Bin E)
        WasteWiseEnv.ACTION_BIN_D,  # Step 10: Visit School (Bin D)
        WasteWiseEnv.ACTION_BIN_B,  # Step 11: Final clear of Shopping (Bin B)
        WasteWiseEnv.ACTION_DEPOT,  # Step 12: Return to Depot at end of shift
    ]

    total_reward = 0.0
    print("\n--- BEGINNING 12-HOUR SIMULATION STEPS ---")
    for step_num, action in enumerate(demonstration_actions, 1):
        next_s, reward, done, info = env.step(action)
        total_reward += reward

        dest = info["destination"]
        dist = info["distance_km"]
        collected = info["waste_collected"]
        ovf = info["raw_overflow"]
        fuel = info["fuel_liters"]
        bd = info["reward_breakdown"]

        print(
            f"Step {step_num:02d} | Action: {action} ({dest:<6}) | "
            f"Dist: {dist:4.1f} km | Collected: {collected:5.1f} | "
            f"Ovf: {ovf:4.1f} | Fuel: {fuel:4.2f} L | "
            f"Reward: {reward:+6.2f} (Net: {total_reward:+6.2f})"
        )

    print("\n--- EPISODE COMPLETED ---")
    print(env.render_state(mode="text"))

    metrics = env.get_metrics()
    print("\n" + "=" * 70)
    print("  SIMULATION PERFORMANCE METRICS SUMMARY")
    print("=" * 70)
    for k, v in metrics.items():
        print(f"  {k:<32}: {v}")
    print("=" * 70)

    # Save metrics to JSON
    metrics_path = os.path.join(output_dir, "sample_simulation_metrics.json")
    with open(metrics_path, "w") as f:
        json.dump(metrics, f, indent=2)
    print(f"[Metrics Saved] Telemetry -> {metrics_path}")

    # Generate and save Bin Fill Levels Timeseries
    bin_fill_path = os.path.join(output_dir, "bin_fill_levels.png")
    BinVisualizer.plot_fill_levels(env.metrics.step_history, save_path=bin_fill_path)
    print(f"[Visualization Saved] Bin fill dynamics -> {bin_fill_path}")

    # Generate and save Truck Route Trajectory
    route_path = os.path.join(output_dir, "truck_route.png")
    RouteVisualizer.plot_truck_route(env.metrics.step_history, city=env.city, save_path=route_path)
    print(f"[Visualization Saved] Truck route trajectory -> {route_path}")

    print("\nAll Phase 2 deliverables generated successfully!")


if __name__ == "__main__":
    run_sample_episode(seed=42)
