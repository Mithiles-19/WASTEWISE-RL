# WASTEWISE-RL: Project Architecture

## 1. System Overview

**WASTEWISE-RL** is an academic reinforcement learning simulation platform designed for adaptive waste collection and route optimization under stochastic bin-fill dynamics. The architecture emphasizes modularity, reproducible stochastic simulation, computational efficiency for tabular RL, and clean separation between the simulation engine, RL agents, and upcoming full-stack interfaces (FastAPI backend and React/Three.js frontend).

```mermaid
graph TD
    subgraph Simulation Core [simulation/]
        City[City Environment & Graph] --> RoadNetwork[Road Network & Distance Matrix]
        BinProfiles[Stochastic Bin Profiles] --> WasteGen[Waste Generation Engine]
        WasteGen --> Bins[5 Waste Bins A-E]
        Truck[Garbage Truck Kinematics] --> Env[WasteWiseEnv Step & Reset]
        RoadNetwork --> Env
        Bins --> Env
        StateEncoder[State Discretizer & Encoder] <--> Env
        RewardCalculator[Multi-Objective Reward Function] --> Env
        MetricsCollector[Metrics & Trajectory Logger] --> Env
    end

    subgraph RL Module [rl/ - Future Phase 3]
        Env --> AgentInterface[RL Agent Interface]
        AgentInterface --> MonteCarlo[First/Every-Visit MC Control]
        AgentInterface --> Policies[Epsilon-Greedy / Softmax]
        AgentInterface --> ValueTables[Q-Table 73,728 x 6]
    end

    subgraph Visual & Experiment [visualization/ & experiments/]
        Env --> CityVis[2D City Graph Plotter]
        Env --> BinVis[Bin Fill Heatmaps & Timeseries]
        Env --> RouteVis[Truck Trajectory Visualizer]
        Env --> ExpRunner[Batch Experiment Runner]
    end

    subgraph Interfaces [backend/ & frontend/ - Future Phases]
        Env --> FastAPIServer[FastAPI REST & WebSocket Server]
        FastAPIServer --> ReactThree[React + TypeScript + Three.js 3D City]
    end
```

---

## 2. Architectural Layers

### 2.1 Domain Layer (`simulation/`)
- **City & Road Network (`simulation/city/`, `simulation/road_network/`)**:
  - Encapsulates the synthetic urban topology as a weighted directed/undirected graph $G=(V, E, W)$.
  - Precomputes all-pairs shortest path matrices (using Dijkstra or Floyd-Warshall) for constant-time $O(1)$ distance and travel time queries during RL rollouts.
  - Generates reproducible 2D spatial layouts with configurable coordinates for visualization.

- **Waste Bins (`simulation/bins/`)**:
  - Implements individual waste bin entities with physical capacity constraints ($C_{\max}$), current fill levels, overflow trackers, and categorical priority weights.
  - Employs the **Strategy Pattern** for stochastic waste generation across heterogeneous urban zones (Residential, Shopping District, Hospital, School, Public Park).
  - Handles temporal scenarios (Normal Weekdays, Weekends, Festival/Holiday spikes).

- **Truck Kinematics (`simulation/truck/`)**:
  - Tracks location, available working hours ($T_{\text{remain}}$), cumulative travel distance, and fuel consumption.
  - Maintains collection logs (timestamps, visited bins, volume emptied, overflow cleared).
  - Explicit simplifying assumption: The collection vehicle has adequate compaction capacity for the daily shift, emptying visited bins in single operations.

- **Environment & State Machine (`simulation/environment/`)**:
  - Implements standard episodic lifecycle methods: `reset()`, `step(action)`, `get_state()`, `calculate_reward()`, `get_metrics()`.
  - Discretizes continuous bin levels into 4 tiers and encodes states into bijective integer indices $[0, 73727]$ for exact tabular RL.

### 2.2 Reinforcement Learning Layer (`rl/`)
- Scaffolding for tabular Monte Carlo methods (First-Visit, Every-Visit, On-Policy $\epsilon$-greedy control, Off-Policy with weighted importance sampling).
- Decoupled from deep RL libraries (PyTorch/TensorFlow) to guarantee academic transparency and exact tabular convergence.

### 2.3 Evaluation & Visualization Layer (`evaluation/`, `visualization/`)
- Independent plotting routines using Matplotlib and Plotly for publication-quality figures:
  - Network graph with node priorities and edge lengths.
  - Hourly bin fill level timeseries with capacity and overflow thresholds.
  - Spatial route maps showing truck movement sequences.

### 2.4 Service & Presentation Layer (`backend/`, `frontend/`)
- **Backend**: FastAPI asynchronous server exposing simulation stepping, state inspection, and RL rollout endpoints.
- **Frontend**: Scaffolding for a React + TypeScript + Three.js interactive 3D synthetic city visualization.

---

## 3. Design Principles & Patterns

1. **Pure Software Simulation**: Zero external hardware dependencies; operates in headless execution mode for rapid training ($> 10,000$ steps/sec) and interactive mode for rendering.
2. **Strategy Pattern for Waste Generation**: Decouples random distribution sampling (Poisson, Gamma, Diurnal sinusoidal) from bin state updates.
3. **Immutability & Reproducibility**: All stochastic components accept explicit NumPy random seeds (`np.random.Generator`), ensuring identical trajectories under identical seeds.
4. **Separation of Concerns**: The environment exposes observations and receives actions without embedding any agent policy logic.
5. **Memory and Cache Efficiency**: Distance matrices and state transition encodings are vectorized with NumPy for maximum CPU throughput.
