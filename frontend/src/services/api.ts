import {
  SimulationState,
  CityNetwork,
  RouteDetails,
  ScenarioPreset,
  PolicyComparison,
  TrainingStatus,
} from '../types/simulation';

const API_BASE = '/api';

export const api = {
  async getHealth() {
    const res = await fetch(`${API_BASE}/health`);
    return res.json();
  },

  async getCityNetwork(): Promise<CityNetwork> {
    const res = await fetch(`${API_BASE}/city/network`);
    if (!res.ok) throw new Error('Failed to fetch city network');
    return res.json();
  },

  async getSimulationState(): Promise<SimulationState> {
    const res = await fetch(`${API_BASE}/simulation/state`);
    if (!res.ok) throw new Error('Failed to fetch simulation state');
    return res.json();
  },

  async resetSimulation(seed = 42, scenario = 'normal_weekday'): Promise<SimulationState> {
    const res = await fetch(`${API_BASE}/simulation/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seed, scenario }),
    });
    if (!res.ok) throw new Error('Failed to reset simulation');
    return res.json();
  },

  async stepSimulation(action: number) {
    const res = await fetch(`${API_BASE}/simulation/step`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) throw new Error('Failed to execute simulation step');
    return res.json();
  },

  async startContinuous() {
    const res = await fetch(`${API_BASE}/simulation/start`, { method: 'POST' });
    return res.json();
  },

  async pauseContinuous() {
    const res = await fetch(`${API_BASE}/simulation/pause`, { method: 'POST' });
    return res.json();
  },

  async setSpeed(speed: number) {
    const res = await fetch(`${API_BASE}/simulation/speed?speed=${speed}`, { method: 'POST' });
    return res.json();
  },

  async planRoute(destination: string): Promise<RouteDetails> {
    const res = await fetch(`${API_BASE}/route/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ destination }),
    });
    if (!res.ok) throw new Error('Failed to plan route');
    return res.json();
  },

  async followRoute(destination: string) {
    const res = await fetch(`${API_BASE}/route/select`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ destination }),
    });
    if (!res.ok) throw new Error('Failed to follow route');
    return res.json();
  },

  async triggerSpike(binId?: string, amount = 35.0) {
    const res = await fetch(`${API_BASE}/simulation/spike`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bin_id: binId, amount }),
    });
    return res.json();
  },

  async getScenarios(): Promise<ScenarioPreset[]> {
    const res = await fetch(`${API_BASE}/scenarios`);
    return res.json();
  },

  async applyScenario(name: string) {
    const res = await fetch(`${API_BASE}/scenarios/apply?name=${name}`, { method: 'POST' });
    return res.json();
  },

  async getComparison(scenario = 'normal_weekday', episodes = 12): Promise<{ comparison: PolicyComparison[] }> {
    const res = await fetch(`${API_BASE}/analytics/comparison?scenario=${scenario}&episodes=${episodes}`);
    return res.json();
  },

  async startTraining(params: { episodes: number; gamma: number; epsilon_decay: number; seed?: number }) {
    const res = await fetch(`${API_BASE}/training/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return res.json();
  },

  async getTrainingStatus(): Promise<TrainingStatus> {
    const res = await fetch(`${API_BASE}/training/status`);
    return res.json();
  },
};

// WebSocket Real-time Client with Automatic Polling Fallback
export class SimulationSocket {
  private ws: WebSocket | null = null;
  private onStateCallback: ((state: SimulationState) => void) | null = null;
  private reconnectTimeout: number | null = null;
  private pollInterval: number | null = null;

  constructor(onState: (state: SimulationState) => void) {
    this.onStateCallback = onState;
    this.connect();

    // Resilient fallback polling every 1.2s to guarantee real-time updates
    this.pollInterval = window.setInterval(async () => {
      try {
        const s = await api.getSimulationState();
        if (this.onStateCallback) {
          this.onStateCallback(s);
        }
      } catch (e) {
        // quiet fallback
      }
    }, 1200);
  }

  private connect() {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const isViteDev = window.location.port === '5173';
      const wsHost = isViteDev ? `${window.location.hostname}:8000` : window.location.host;
      const url = `${protocol}//${wsHost}/ws/simulation`;
      
      this.ws = new WebSocket(url);
      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (this.onStateCallback) {
            this.onStateCallback(data);
          }
        } catch (err) {
          console.error('WS parse error:', err);
        }
      };

      this.ws.onclose = () => {
        this.reconnectTimeout = window.setTimeout(() => this.connect(), 4000);
      };

      this.ws.onerror = (err) => {
        console.warn('WS notice, polling fallback active');
      };
    } catch (e) {
      console.warn('WS init notice, polling fallback active');
    }
  }

  public disconnect() {
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    if (this.pollInterval) clearInterval(this.pollInterval);
    if (this.ws) this.ws.close();
  }
}
