# WASTEWISE-RL: Adaptive Waste Collection and Route Optimization

**WASTEWISE-RL** is an academic software simulation and tabular Reinforcement Learning framework for adaptive municipal waste collection under stochastic bin-fill dynamics.

---

## Project Structure

```
WASTEWISE-RL/
├── simulation/                  # Core simulation engine
│   ├── city/                   # Synthetic urban topology and graph
│   ├── bins/                   # Waste bin models, stochastic profiles, and generator
│   ├── truck/                  # Garbage truck kinematics and fuel dynamics
│   ├── road_network/           # Graph routing and distance matrix calculations
│   ├── environment/            # WasteWiseEnv, state encoder, rewards, and metrics
│   └── scenarios/              # Day scenarios (Normal, Weekend, Festival)
├── rl/                         # Reinforcement Learning modules
│   ├── monte_carlo/            # Tabular Monte Carlo algorithms (Phase 3)
│   ├── planning/               # Policy evaluation & value iteration utilities
│   ├── policies/               # Exploration strategies (Epsilon-greedy, Softmax)
│   └── agents/                 # Base agent and tabular MC agents
├── evaluation/                 # Benchmark metrics and policy comparison
├── experiments/                # Simulation runners and experiment scripts
├── visualization/              # Publication-quality plotting tools
├── backend/                    # FastAPI web server (Phase 5)
├── frontend/                   # React + TypeScript + Three.js UI (Phase 6)
├── tests/                      # Comprehensive Pytest suite
├── documentation/              # Architecture, mathematical models, and MDP specs
├── README.md                   # Project overview and quickstart
├── requirements.txt            # Python dependencies
└── .gitignore                  # Git ignore rules
```

---

## Quickstart

### 1. Launch the Full-Stack Command Center (Single Command)
FastAPI serves both the REST API, WebSocket streams, and the compiled 3D React production frontend:
```bash
python -m uvicorn backend.main:app --port 8000 --reload
```
Open your browser at: **`http://127.0.0.1:8000`**

### 2. Frontend Development Mode (Vite Hot-Reload)
For interactive frontend UI/3D development with hot module reloading:
```bash
# Terminal 1: Backend API
python -m uvicorn backend.main:app --port 8000 --reload

# Terminal 2: React + Three.js Vite Dev Server
cd frontend
npm run dev
```
Open your browser at: **`http://localhost:5173`**

### 3. Run Test Suite
```bash
pytest tests/ -v
```
35 automated unit and integration tests covering the city graph, bins, truck kinematics, tabular state encoding, multi-objective rewards, Monte Carlo control, baselines, and FastAPI endpoints.

---

## Command Center Views

1. **Command Center**: Complete municipal overview with 3D digital twin city, high-density KPI metrics, live bin monitoring, and Monte Carlo decision intelligence.
2. **Live City Simulation**: Full-screen 3D simulation with manual scenario manipulation and on-demand waste spike injection.
3. **RL Training Lab**: Interactive Monte Carlo control training with real-time return convergence curves and epsilon decay.
4. **Route Optimization**: Multi-policy side-by-side benchmark comparison (Monte Carlo RL vs Fixed Schedule vs Greedy Fill vs Random).
5. **Bin Monitoring**: Dedicated inspection cards for Bins A–E with fill levels, priority weights, and overflow logs.
6. **Scenario Simulator**: Scenario selection (Normal Weekday, Weekend Surge, Festival Spikes).
7. **Analytics**: Real-time timeseries charts for fill trends, fuel consumed, distance, and rewards.
8. **Research Experiments**: Statistical confidence benchmark tables exportable to JSON.

---

## Technical Specifications
- **State Space**: Compact discrete representation ($4^5 \times 6 \times 12 = 73,728$ states).
- **Action Space**: 6 discrete actions (Visit Bin A–E or Return to Depot).
- **Reward Function**: Calibrated multi-objective scalar: $R = -\alpha O - \beta F - \gamma W + \delta C$.
- **Simulation Step**: 1 hour per step, 12 steps per daily episode.
