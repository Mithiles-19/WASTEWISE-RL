# WASTEWISE-RL: Development Roadmap

## Phase Overview

| Phase | Milestone Name | Status | Deliverables |
|---|---|---|---|
| **Phase 1** | **Project Foundation** | **Completed** | Architecture, Technical Requirements, Mathematical Spec, MDP Formulation, Roadmap |
| **Phase 2** | **Simulation Environment** | **Completed** | City graph, stochastic bins, truck model, state encoder, reward system, test suite, visualizations |
| **Phase 3** | **Monte Carlo RL Algorithms** | *Scheduled* | First-Visit MC, Every-Visit MC, On-Policy $\epsilon$-greedy, Off-Policy Importance Sampling |
| **Phase 4** | **Baseline Policies & Benchmarking**| *Scheduled* | Random agent, Greedy fill threshold, Fixed schedule, Oracle comparative evals |
| **Phase 5** | **FastAPI Backend Services** | *Scheduled* | REST API, simulation runner, state inspection, WebSocket real-time episode streaming |
| **Phase 6** | **Interactive 3D UI** | *Scheduled* | React + TypeScript + Three.js 3D city map, truck animation, bin fill monitors |

---

## Phase Details

### Phase 1: Project Foundation (Current)
- [x] Workspace inspection and clean directory scaffolding.
- [x] Complete architectural specifications.
- [x] Mathematical formulation of road network, bin profiles, truck kinematics.
- [x] Exact MDP formulation with 73,728 discrete state space.
- [x] Clear roadmap for academic submission.

### Phase 2: Core Simulation Engine (Current)
- [x] Synthetic 6-node city graph with shortest path distance matrix.
- [x] Stochastic waste generation models (Residential, Commercial, Hospital, School, Park).
- [x] Truck kinematics with distance, time, and fuel tracking.
- [x] Bijective state encoder/decoder ($4^5 \times 6 \times 12$).
- [x] Balanced multi-objective reward function.
- [x] Automated Pytest test suite covering all functional requirements.
- [x] Matplotlib/Plotly visualization modules (city graph, bin fill curves, truck trajectories).

### Phase 3: Monte Carlo RL Implementation
- Pure tabular Monte Carlo implementation in NumPy.
- First-Visit and Every-Visit Monte Carlo prediction for state-action values $Q(s, a)$.
- On-policy Monte Carlo control with decaying $\epsilon$-greedy exploration:
  $$\epsilon(e) = \max\left(\epsilon_{\min}, \epsilon_0 \cdot \exp(-\lambda e)\right)$$
- Off-policy Monte Carlo control with Ordinary and Weighted Importance Sampling.
- Convergence analysis and variance comparison across MC variants.

### Phase 4: Comparative Benchmarks & Experiments
- Baseline 1: Uniform Random Policy.
- Baseline 2: Fixed Static Route (Cyclic: Depot $\to$ A $\to$ B $\to$ C $\to$ D $\to$ E $\to$ Depot).
- Baseline 3: Greedy Fill-Threshold Heuristic (Always visit highest fill bin $> 70\%$).
- Comprehensive evaluation metrics: total overflow events, total fuel consumed, unnecessary collections, net reward.
- Statistical significance tests over 1,000 test episodes.

### Phase 5: Backend Integration
- FastAPI service with asynchronous execution endpoints.
- Endpoints: `/simulation/step`, `/simulation/reset`, `/agent/train`, `/agent/evaluate`.
- Pydantic models for type-safe state representations.

### Phase 6: Frontend Visualization
- React + TypeScript application with Three.js / React Three Fiber.
- 3D low-poly city visualization with dynamic bin level indicators and animated truck motion.
