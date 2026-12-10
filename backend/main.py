"""WASTEWISE-RL: Advanced FastAPI Smart City Backend API."""
from typing import Dict, Any, List, Optional
import asyncio
import threading
import os
import time
import json
import numpy as np

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from simulation.environment.waste_env import WasteWiseEnv
from simulation.scenarios.scenario_manager import ScenarioManager, SimulationScenario
from simulation.road_network.route_service import RouteService
from simulation.bins.profiles import BIN_PROFILES
from rl.monte_carlo.monte_carlo_control import MonteCarloControl
from rl.agents.baselines import RandomAgent, FixedScheduleAgent, GreedyFillAgent
from evaluation.policy_evaluator import PolicyEvaluator

app = FastAPI(
    title="WASTEWISE-RL Smart City Command Center API",
    description="Backend simulation engine, route optimizer, and RL decision services.",
    version="2.0.0",
)

# Enable CORS for frontend Vite dev server and production builds
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------
# Global State Singletons
# ---------------------------------------------------------
CHECKPOINT_PATH = os.path.join(os.path.dirname(__file__), "..", "rl", "checkpoints", "mc_policy.npz")

active_env: WasteWiseEnv = WasteWiseEnv(seed=42, extended=True)
route_service: RouteService = RouteService(city=active_env.city)

# Initialize Monte Carlo RL Agent
mc_agent = MonteCarloControl(seed=42)
if os.path.exists(CHECKPOINT_PATH):
    mc_agent.load(CHECKPOINT_PATH)
else:
    # Quick bootstrap training (300 episodes takes ~0.2s)
    mc_agent.train(active_env, num_episodes=300)
    mc_agent.save(CHECKPOINT_PATH)

# Baseline agents
baseline_agents = {
    "monte_carlo": mc_agent,
    "fixed_schedule": FixedScheduleAgent(),
    "greedy_fill": GreedyFillAgent(),
    "random": RandomAgent(seed=42),
}

# Continuous Simulation Loop State
simulation_running = False
simulation_speed = 1.0  # multiplier: 1.0 = 1 sec per step, 2.0 = 0.5 sec, etc.
connected_websockets: List[WebSocket] = []

# Training Task State
training_lock = threading.Lock()
training_status = {
    "is_training": False,
    "progress": 0.0,
    "current_episode": 0,
    "total_episodes": 0,
    "avg_return": 0.0,
    "epsilon": 0.0,
    "history": [],
}

# ---------------------------------------------------------
# Pydantic Request Models
# ---------------------------------------------------------
class ResetRequest(BaseModel):
    seed: Optional[int] = 42
    scenario: str = "normal_weekday"


class StepRequest(BaseModel):
    action: int = Field(..., ge=0, le=8, description="Action index [0..8]")


class RouteSelectRequest(BaseModel):
    destination: str = Field(..., description="Destination node key, e.g. 'Bin_C'")


class PlanRouteRequest(BaseModel):
    origin: Optional[str] = None
    destination: str


class TrainRequest(BaseModel):
    episodes: int = Field(500, ge=10, le=5000)
    gamma: float = Field(0.95, ge=0.5, le=1.0)
    epsilon_decay: float = Field(0.995, ge=0.90, le=0.999)
    seed: Optional[int] = 42


class SpikeRequest(BaseModel):
    bin_id: Optional[str] = None  # None applies spike to all bins
    amount: float = Field(35.0, ge=5.0, le=100.0)


class ConfigRequest(BaseModel):
    operating_horizon: Optional[int] = None
    initial_fuel: Optional[float] = None


# ---------------------------------------------------------
# Helper Functions & Broadcast
# ---------------------------------------------------------
async def broadcast_state():
    """Broadcasts current simulation state to all connected WebSockets."""
    if not connected_websockets:
        return
    state_payload = get_full_simulation_payload()
    disconnected = []
    for ws in connected_websockets:
        try:
            await ws.send_json(state_payload)
        except Exception:
            disconnected.append(ws)
    for ws in disconnected:
        if ws in connected_websockets:
            connected_websockets.remove(ws)


def get_full_simulation_payload() -> Dict[str, Any]:
    global active_env
    cont_obs = active_env.get_continuous_observation()
    metrics = active_env.get_metrics()
    discrete_state = active_env.get_state()
    
    # Get RL recommendation for current state
    rec = mc_agent.get_decision_explanation(discrete_state, observation=cont_obs)
    dest_key = WasteWiseEnv.ACTION_MAP[rec["selected_action"]]
    route_details = route_service.get_route_details(
        origin=active_env.truck.current_location,
        destination=dest_key,
        env=active_env,
    )

    return {
        "step": active_env.current_step,
        "operating_horizon": active_env.operating_horizon,
        "is_done": active_env.is_done,
        "scenario": {
            "name": active_env.scenario.name,
            "day_type": active_env.scenario.day_type.value,
            "event_multiplier": active_env.scenario.event_multiplier,
            "description": active_env.scenario.description,
        },
        "discrete_state_idx": discrete_state,
        "truck": active_env.truck.to_dict(),
        "bins": {b_id: b.to_dict() for b_id, b in active_env.bins.items()},
        "metrics": metrics,
        "recent_step": active_env.metrics.step_history[-1] if active_env.metrics.step_history else None,
        "step_history": active_env.metrics.step_history,
        "recommendation": {
            **rec,
            "route": route_details,
        },
        "is_running": simulation_running,
        "speed": simulation_speed,
    }


# ---------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------
@app.get("/api/health")
def health_check():
    return {
        "status": "online",
        "system": "WASTEWISE-RL Smart City Command Center",
        "version": "2.0.0",
        "active_scenario": active_env.scenario.name,
        "current_step": active_env.current_step,
        "mc_trained_episodes": mc_agent.total_episodes_trained,
    }


@app.get("/api/city")
def get_city():
    """Returns basic city topology."""
    return {
        "nodes": active_env.city.coordinates,
        "labels": active_env.city.labels,
        "distance_matrix": active_env.city.distance_matrix.tolist(),
        "canonical_keys": active_env.city.LOCATION_KEYS,
    }


@app.get("/api/city/network")
def get_city_network():
    """Returns rich 3D city graph topology, buildings metadata, and road segments."""
    G = active_env.city.city_graph.graph
    coords = active_env.city.coordinates

    # Format nodes with 3D architectural profiles
    nodes_meta = []
    for node_id, pos in coords.items():
        if node_id == "Depot":
            b_type = "depot"
            color = "#2C3E50"
            size = [2.2, 1.4, 2.0]
            label = "Depot Logistics Hub"
            icon = "warehouse"
        else:
            prof = BIN_PROFILES[node_id]
            b_type = prof.priority_category.lower()
            color = {
                "Bin_A": "#27AE60",
                "Bin_B": "#E67E22",
                "Bin_C": "#E74C3C",
                "Bin_D": "#2980B9",
                "Bin_E": "#8E44AD",
                "Bin_F": "#F39C12",
                "Bin_G": "#00ADB5",
                "Bin_H": "#9B59B6",
            }.get(node_id, "#3498DB")
            size = {
                "Bin_A": [1.5, 1.8, 1.5],  # Residential apartment blocks
                "Bin_B": [2.2, 2.5, 2.0],  # Commercial shopping complex
                "Bin_C": [2.4, 2.8, 2.2],  # Multi-wing Hospital with helipad
                "Bin_D": [2.0, 1.4, 2.4],  # School campus
                "Bin_E": [1.8, 0.5, 1.8],  # Open public park
                "Bin_F": [2.8, 1.6, 2.2],  # Industrial Harbor & Warehouse
                "Bin_G": [1.8, 3.8, 1.8],  # Financial Skyscraper
                "Bin_H": [2.4, 2.0, 2.4],  # Tech Innovation Hub
            }.get(node_id, [1.5, 1.5, 1.5])
            label = prof.name
            icon = "trash-2"

        nodes_meta.append({
            "id": node_id,
            "x": float(pos[0]),
            "y": float(pos[1]),
            "building_type": b_type,
            "color": color,
            "size": size,
            "label": label,
            "icon": icon,
        })

    # Format edges with segment lengths
    edges_meta = []
    for u, v, d in G.edges(data=True):
        p1 = coords[u]
        p2 = coords[v]
        edges_meta.append({
            "source": u,
            "target": v,
            "weight_km": float(d["weight"]),
            "coords": [[float(p1[0]), float(p1[1])], [float(p2[0]), float(p2[1])]],
        })

    return {
        "nodes": nodes_meta,
        "edges": edges_meta,
        "bounds": {"min_x": -11.0, "max_x": 12.0, "min_y": -11.0, "max_y": 11.0},
        "distance_matrix": active_env.city.distance_matrix.tolist(),
        "canonical_keys": active_env.city.LOCATION_KEYS,
    }


@app.get("/api/simulation/state")
def get_simulation_state():
    return get_full_simulation_payload()


@app.post("/api/simulation/reset")
async def reset_simulation(req: ResetRequest):
    global active_env, simulation_running
    simulation_running = False
    scenario = ScenarioManager.get_preset(req.scenario)
    active_env = WasteWiseEnv(seed=req.seed, scenario=scenario, extended=True)
    active_env.reset(seed=req.seed)
    payload = get_full_simulation_payload()
    await broadcast_state()
    return payload


@app.post("/api/simulation/step")
async def step_simulation(req: StepRequest):
    global active_env
    if active_env.is_done:
        raise HTTPException(status_code=400, detail="Episode completed. Reset before stepping.")

    next_s, reward, done, info = active_env.step(req.action)
    payload = get_full_simulation_payload()
    await broadcast_state()
    return {
        "next_state_idx": next_s,
        "reward": reward,
        "done": done,
        "info": info,
        "current_state": payload,
    }


@app.post("/api/simulation/start")
async def start_continuous_simulation():
    global simulation_running
    if simulation_running:
        return {"status": "already_running"}

    simulation_running = True

    async def run_loop():
        global simulation_running
        while simulation_running and not active_env.is_done:
            # RL agent selects the action
            state_idx = active_env.get_state()
            action = mc_agent.select_action(state_idx, explore=False)
            active_env.step(action)
            await broadcast_state()
            delay = max(0.2, 1.0 / max(0.1, simulation_speed))
            await asyncio.sleep(delay)
        simulation_running = False
        await broadcast_state()

    asyncio.create_task(run_loop())
    return {"status": "started", "speed": simulation_speed}


@app.post("/api/simulation/pause")
async def pause_continuous_simulation():
    global simulation_running
    simulation_running = False
    await broadcast_state()
    return {"status": "paused"}


@app.post("/api/simulation/speed")
def set_speed(speed: float):
    global simulation_speed
    simulation_speed = max(0.25, min(10.0, speed))
    return {"speed": simulation_speed}


@app.get("/api/bins")
def get_bins():
    return {b_id: b.to_dict() for b_id, b in active_env.bins.items()}


@app.get("/api/truck")
def get_truck():
    return active_env.truck.to_dict()


@app.get("/api/route/recommended")
def get_recommended_route():
    """Returns AI agent's recommended destination, predicted Q-values, and route path."""
    cont_obs = active_env.get_continuous_observation()
    discrete_state = active_env.get_state()
    rec = mc_agent.get_decision_explanation(discrete_state, observation=cont_obs)
    dest_key = WasteWiseEnv.ACTION_MAP[rec["selected_action"]]
    
    route_details = route_service.get_route_details(
        origin=active_env.truck.current_location,
        destination=dest_key,
        env=active_env,
    )
    return {
        **rec,
        "route": route_details,
    }


@app.post("/api/route/plan")
def plan_route(req: PlanRouteRequest):
    """Calculates route details from current truck location (or specified origin) to any destination."""
    origin = req.origin or active_env.truck.current_location
    if req.destination not in active_env.city.LOCATION_KEYS:
        raise HTTPException(status_code=400, detail=f"Invalid destination '{req.destination}'")

    details = route_service.get_route_details(origin, req.destination, env=active_env)
    return details


@app.post("/api/route/select")
async def select_and_follow_route(req: RouteSelectRequest):
    """Executes the action corresponding to the selected destination."""
    if active_env.is_done:
        raise HTTPException(status_code=400, detail="Episode has finished. Reset first.")

    # Find matching action index
    dest = req.destination
    action_match = None
    for act_idx, name in WasteWiseEnv.ACTION_MAP.items():
        if name.lower() == dest.lower():
            action_match = act_idx
            break

    if action_match is None:
        raise HTTPException(status_code=400, detail=f"No matching action for destination '{dest}'")

    next_s, reward, done, info = active_env.step(action_match)
    payload = get_full_simulation_payload()
    await broadcast_state()
    return {
        "selected_destination": dest,
        "action": action_match,
        "reward": reward,
        "done": done,
        "info": info,
        "current_state": payload,
    }


@app.post("/api/simulation/spike")
async def trigger_waste_spike(req: SpikeRequest):
    """Injects an instantaneous waste spike to test resilience and overflow dynamics."""
    if req.bin_id:
        if req.bin_id not in active_env.bins:
            raise HTTPException(status_code=400, detail=f"Unknown bin '{req.bin_id}'")
        b = active_env.bins[req.bin_id]
        ovf = b.add_waste(req.amount)
        result = {req.bin_id: {"added": req.amount, "overflow": ovf}}
    else:
        result = {}
        for b_id, b in active_env.bins.items():
            ovf = b.add_waste(req.amount)
            result[b_id] = {"added": req.amount, "overflow": ovf}

    await broadcast_state()
    return {"status": "spike_applied", "details": result}


@app.get("/api/scenarios")
def list_scenarios():
    return [
        {
            "id": k,
            "name": s.name,
            "day_type": s.day_type.value,
            "event_multiplier": s.event_multiplier,
            "description": s.description,
        }
        for k, s in ScenarioManager.PRESETS.items()
    ]


@app.post("/api/scenarios/apply")
async def apply_scenario(name: str):
    global active_env
    scenario = ScenarioManager.get_preset(name)
    active_env.scenario = scenario
    await broadcast_state()
    return {
        "status": "scenario_applied",
        "scenario": {
            "name": scenario.name,
            "day_type": scenario.day_type.value,
            "event_multiplier": scenario.event_multiplier,
            "description": scenario.description,
        },
    }


@app.get("/api/metrics")
def get_metrics():
    return {
        "current_episode": active_env.get_metrics(),
        "history": active_env.metrics.step_history,
    }


@app.get("/api/analytics/comparison")
def get_comparison(scenario: str = "normal_weekday", episodes: int = 15):
    """Compares Monte Carlo policy against Fixed Schedule, Greedy Fill, and Random policies."""
    results = PolicyEvaluator.compare_all_policies(
        mc_agent=mc_agent,
        scenario_name=scenario,
        num_episodes=episodes,
    )
    return {
        "scenario": scenario,
        "episodes_per_policy": episodes,
        "comparison": results,
    }


@app.post("/api/training/start")
def start_training(req: TrainRequest):
    global training_status
    if training_status["is_training"]:
        return {"status": "training_already_in_progress"}

    def run_training_worker():
        global training_status, mc_agent
        with training_lock:
            training_status["is_training"] = True
            training_status["total_episodes"] = req.episodes
            training_status["current_episode"] = 0
            training_status["history"] = []

            # Create training environment
            train_env = WasteWiseEnv(seed=req.seed)
            ep_rewards = []

            for ep in range(1, req.episodes + 1):
                traj = mc_agent.generate_episode(train_env, explore=True)
                ep_ret = mc_agent.train_step(traj)
                ep_rewards.append(ep_ret)
                mc_agent.epsilon = max(mc_agent.epsilon_min, mc_agent.epsilon * req.epsilon_decay)
                mc_agent.total_episodes_trained += 1

                training_status["current_episode"] = ep
                training_status["progress"] = round(ep / req.episodes * 100, 1)
                training_status["epsilon"] = round(float(mc_agent.epsilon), 4)

                if ep % 20 == 0 or ep == req.episodes:
                    avg_50 = float(np.mean(ep_rewards[-50:]))
                    training_status["avg_return"] = round(avg_50, 2)
                    training_status["history"].append({
                        "episode": mc_agent.total_episodes_trained,
                        "avg_return": round(avg_50, 2),
                        "epsilon": round(float(mc_agent.epsilon), 4),
                    })

            mc_agent.save(CHECKPOINT_PATH)
            training_status["is_training"] = False

    t = threading.Thread(target=run_training_worker, daemon=True)
    t.start()
    return {"status": "training_started", "episodes": req.episodes}


@app.get("/api/training/status")
def get_training_status():
    return {
        **training_status,
        "total_episodes_lifetime": mc_agent.total_episodes_trained,
        "current_epsilon": round(float(mc_agent.epsilon), 4),
    }


# ---------------------------------------------------------
# WebSocket Endpoint for Real-time Streaming
# ---------------------------------------------------------
@app.websocket("/ws/simulation")
async def websocket_simulation_endpoint(websocket: WebSocket):
    await websocket.accept()
    connected_websockets.append(websocket)
    # Send immediate initial state
    try:
        await websocket.send_json(get_full_simulation_payload())
        while True:
            # Handle client commands if any
            data = await websocket.receive_text()
            cmd = json.loads(data)
            if cmd.get("action") == "step":
                act = cmd.get("value", 0)
                active_env.step(act)
                await broadcast_state()
            elif cmd.get("action") == "reset":
                active_env.reset()
                await broadcast_state()
    except WebSocketDisconnect:
        if websocket in connected_websockets:
            connected_websockets.remove(websocket)
    except Exception:
        if websocket in connected_websockets:
            connected_websockets.remove(websocket)


# ---------------------------------------------------------
# Mount Frontend Production Build (if available)
# ---------------------------------------------------------
frontend_dist = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.exists(frontend_dist):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")

