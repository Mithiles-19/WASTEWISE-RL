export interface NodeMeta {
  id: string;
  x: number;
  y: number;
  building_type: string;
  color: string;
  size: [number, number, number];
  label: string;
  icon: string;
}

export interface EdgeMeta {
  source: string;
  target: string;
  weight_km: number;
  coords: [[number, number], [number, number]];
}

export interface CityNetwork {
  nodes: NodeMeta[];
  edges: EdgeMeta[];
  bounds: { min_x: number; max_x: number; min_y: number; max_y: number };
  distance_matrix: number[][];
  canonical_keys: string[];
}

export interface BinInfo {
  bin_id: string;
  location_key: string;
  priority_category: string;
  priority_weight: number;
  capacity: number;
  current_fill: number;
  fill_ratio: number;
  fill_tier: number;
  is_overflow: boolean;
  overflow_instantaneous: number;
  overflow_accumulated: number;
  collection_count: number;
  total_waste_collected: number;
}

export interface TruckInfo {
  truck_id: string;
  current_location: string;
  remaining_working_hours: number;
  total_distance_travelled_km: number;
  total_fuel_consumed_liters: number;
  collections_performed: number;
}

export interface SimulationMetrics {
  total_reward: number;
  total_distance_km: number;
  total_fuel_liters: number;
  total_waste_collected: number;
  total_raw_overflow: number;
  total_weighted_overflow: number;
  overflow_event_count: number;
  unnecessary_collection_count: number;
  steps_completed: number;
}

export interface StepRecord {
  step: number;
  action: number;
  truck_location: string;
  reward: number;
  reward_breakdown: {
    net_reward: number;
    overflow_penalty: number;
    travel_cost: number;
    unnecessary_penalty: number;
    collection_reward: number;
  };
  distance_km: number;
  fuel_liters: number;
  raw_overflow: number;
  weighted_overflow: number;
  waste_collected: number;
  is_unnecessary: boolean;
  bin_fills: Record<string, number>;
}

export interface RouteDetails {
  origin: string;
  destination: string;
  path_nodes: string[];
  waypoints: [number, number][];
  num_segments: number;
  distance_km: number;
  estimated_time_minutes: number;
  estimated_fuel_liters: number;
  current_fill: number;
  expected_collection: number;
  priority_category: string;
  priority_weight: number;
  overflow_risk: string;
  expected_reward: number;
  is_unnecessary: boolean;
  bin_info: BinInfo | null;
}

export interface AIDecision {
  agent: string;
  selected_action: number;
  destination: string;
  action_values: Record<string, number>;
  has_learned_experience?: boolean;
  state_visit_count?: number;
  reason: string;
  route: RouteDetails;
}

export interface SimulationState {
  step: number;
  operating_horizon: number;
  is_done: boolean;
  scenario: {
    name: string;
    day_type: string;
    event_multiplier: number;
    description: string;
  };
  discrete_state_idx: number;
  truck: TruckInfo;
  bins: Record<string, BinInfo>;
  metrics: SimulationMetrics;
  recent_step: StepRecord | null;
  step_history: StepRecord[];
  recommendation: AIDecision;
  is_running: boolean;
  speed: number;
}

export interface ScenarioPreset {
  id: string;
  name: string;
  day_type: string;
  event_multiplier: number;
  description: string;
}

export interface PolicyComparison {
  agent: string;
  scenario: string;
  num_episodes: number;
  mean_reward: number;
  std_reward: number;
  mean_distance_km: number;
  mean_fuel_liters: number;
  mean_waste_collected: number;
  mean_raw_overflow: number;
  total_overflow_events: number;
  total_unnecessary_visits: number;
  collection_efficiency: number;
}

export interface TrainingStatus {
  is_training: boolean;
  progress: number;
  current_episode: number;
  total_episodes: number;
  avg_return: number;
  epsilon: number;
  current_epsilon?: number;
  total_episodes_lifetime: number;
  history: Array<{ episode: number; avg_return: number; epsilon: number }>;
}
