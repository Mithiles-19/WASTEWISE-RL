# WASTEWISE-RL: Technical Requirements Specification

## 1. System Requirements

- **Runtime Environment**: Python 3.11 or newer (validated on Python 3.12.5).
- **Core Dependencies**:
  - `numpy >= 1.26.0` (array manipulations, state vectorization, random number generation).
  - `pandas >= 2.1.0` (metrics aggregation, trajectory logging, tabular analysis).
  - `matplotlib >= 3.8.0` & `plotly >= 5.18.0` (graph visualizations, timeseries plots, route maps).
  - `pytest >= 8.0.0` (comprehensive automated test suite).
  - `networkx >= 3.2.0` (graph representations, shortest path algorithms).
  - `pydantic >= 2.5.0` & `fastapi >= 0.110.0` (data validation and future backend API).
- **Strict Architectural Constraints**:
  - No Streamlit.
  - No deep RL frameworks (Gymnasium/Stable-Baselines3/Ray/RLlib) for core RL algorithms; must be pure Python/NumPy tabular Monte Carlo.

---

## 2. Functional Requirements

### FR-1: Urban City Graph Topology
- The system must model a city with exactly 1 waste depot and 5 waste bins labeled A, B, C, D, and E.
- The road network must be represented as a connected, weighted graph $G = (V, E)$ where edge weights represent travel distances in kilometers.
- The system must provide an $O(1)$ lookup distance matrix $D_{ij}$ precalculated using shortest-path graph algorithms.

### FR-2: Heterogeneous Stochastic Bin Generation
- Each bin must have an identical physical capacity $C_{\max} = 100.0$ volume units.
- Each bin must support distinct generation distributions:
  - **Bin A (Residential)**: Steady generation with morning and evening domestic peaks ($\mu \approx 6.0$).
  - **Bin B (Shopping District)**: High sustained commercial generation with afternoon peaks ($\mu \approx 14.0$).
  - **Bin C (Hospital Area)**: High steady generation with critical collection priority multiplier ($\mu \approx 11.0, w_C = 2.5$).
  - **Bin D (School Area)**: Active weekday generation, near-zero weekend generation ($\mu \approx 9.0$ on weekdays, $\approx 1.0$ on weekends).
  - **Bin E (Public Park)**: High variance, weather- and weekend-dependent surges ($\mu \approx 7.0$ base, up to $18.0$ on weekends/events).
- Bin fill levels must be strictly bounded in $[0, C_{\max}]$. Generation exceeding $C_{\max}$ must be logged as overflow.

### FR-3: Garbage Truck Kinematics & Operation
- The truck starts each episode at the Depot with 12 operating hours remaining.
- Moving between locations incurs travel distance $d(u, v)$ and travel time $t(u, v) = d(u, v) / v_{\text{avg}}$.
- Fuel consumption is computed as $F = \kappa_{\text{dist}} \cdot d(u, v) + \kappa_{\text{idle}} \cdot t_{\text{service}}$.
- Emptying a bin restores its fill level to $0.0$ and logs the collected volume.

### FR-4: Episodic Stepping Mechanics
- Each episode represents one operating day spanning $T = 12$ discrete hours.
- Each step follows the atomic lifecycle:
  1. Receive action $a_t \in \{0, 1, 2, 3, 4, 5\}$.
  2. Compute travel distance and transit time.
  3. Update truck location.
  4. Perform collection if location is a bin.
  5. Generate new waste for all bins.
  6. Calculate overflow and penalty.
  7. Compute multi-objective scalar reward.
  8. Log step metrics and advance clock.
- Terminal conditions: $t \ge T$ or truck returns to depot after completing collections.

### FR-5: State Discretization & Encoding
- Bin fill levels are discretized into 4 ordinal tiers:
  - Tier 0: Low ($[0\%, 30\%)$)
  - Tier 1: Medium ($[30\%, 70\%)$)
  - Tier 2: High ($[70\%, 100\%)$)
  - Tier 3: Overflow ($\ge 100\%$ / active overflow)
- Truck location is encoded as an integer $L \in \{0, 1, 2, 3, 4, 5\}$.
- Remaining time is encoded as an integer $t \in \{0, 1, \dots, 11\}$.
- State space cardinality is strictly $4^5 \times 6 \times 12 = 73,728$ states.
- The encoder must provide bidirectional mapping: `encode(bin_cats, loc, time) -> int` and `decode(int) -> tuple`.

### FR-6: Multi-Objective Configurable Reward Function
- Scalar reward is calculated as:
  $$R = -\alpha \cdot O_{\text{penalty}} - \beta \cdot F_{\text{cost}} - \gamma \cdot W_{\text{empty}} + \delta \cdot C_{\text{benefit}}$$
- Parameters must be fully configurable with defaults calibrated to prevent dominance.

---

## 3. Non-Functional Requirements

- **NFR-1 (Performance)**: Environment `step()` must execute in $< 0.1\text{ ms}$ on standard x86 CPU hardware to enable $> 100,000$ episodes/min during tabular RL training.
- **NFR-2 (Reproducibility)**: Setting a seed $S$ must produce identical random generation streams, trajectories, and rewards across runs.
- **NFR-3 (Test Coverage)**: Automated unit and integration tests must cover $\ge 90\%$ of simulation code.
- **NFR-4 (Modularity)**: Zero coupling between simulation models and RL algorithms.
