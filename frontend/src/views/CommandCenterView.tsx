import React, { useState } from 'react';
import {
  SimulationState,
  CityNetwork,
  RouteDetails,
  BinInfo,
} from '../types/simulation';
import { CityCanvas } from '../components/city3d/CityCanvas';
import {
  Trash2,
  TrendingUp,
  Fuel,
  Navigation,
  ShieldAlert,
  Award,
  Brain,
  CheckCircle2,
  AlertTriangle,
  Maximize2,
  Minimize2,
} from 'lucide-react';

interface CommandCenterProps {
  state: SimulationState | null;
  city: CityNetwork | null;
  selectedRoute: RouteDetails | null;
  speed: number;
  onSelectDestination: (dest: string) => void;
  onFollowRoute: (dest: string) => void;
}

export const CommandCenterView: React.FC<CommandCenterProps> = ({
  state,
  city,
  selectedRoute,
  speed,
  onSelectDestination,
  onFollowRoute,
}) => {
  const [focusMap, setFocusMap] = useState(false);
  const metrics = state?.metrics;
  const bins = state?.bins ?? {};
  const truck = state?.truck ?? {
    truck_id: 'Truck_01',
    current_location: 'Depot',
    remaining_working_hours: 12,
    total_distance_travelled_km: 0,
    total_fuel_consumed_liters: 0,
    collections_performed: 0,
  };
  const recommendation = state?.recommendation;

  const binList: BinInfo[] = Object.values(bins);
  const avgFill =
    binList.length > 0
      ? binList.reduce((acc: number, b: BinInfo) => acc + b.current_fill, 0) / binList.length
      : 0;
  const overflowBins = binList.filter((b: BinInfo) => b.is_overflow || b.fill_tier === 3);

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] overflow-hidden bg-cyber-bg">
      {/* Top High-Density KPI Bar */}
      <div className="grid grid-cols-2 md:grid-cols-7 gap-2 p-3 border-b border-slate-800/80 bg-cyber-dark/60 backdrop-blur-md">
        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider mb-0.5">
            Avg Fill Level
          </div>
          <div className="text-base font-mono font-bold text-cyan-400">
            {avgFill.toFixed(1)}%
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider mb-0.5">
            Overflow Bins
          </div>
          <div
            className={`text-base font-mono font-bold ${
              overflowBins.length > 0 ? 'text-red-400 animate-pulse' : 'text-emerald-400'
            }`}
          >
            {overflowBins.length} <span className="text-xs text-slate-500">/ {binList.length || 8}</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider mb-0.5">
            Waste Collected
          </div>
          <div className="text-base font-mono font-bold text-slate-100">
            {metrics?.total_waste_collected.toFixed(1) ?? '0.0'}{' '}
            <span className="text-[10px] text-slate-400 font-normal">units</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider mb-0.5">
            Travel Distance
          </div>
          <div className="text-base font-mono font-bold text-slate-100">
            {metrics?.total_distance_km.toFixed(1) ?? '0.0'}{' '}
            <span className="text-[10px] text-slate-400 font-normal">km</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider mb-0.5">
            Fuel Consumed
          </div>
          <div className="text-base font-mono font-bold text-amber-400">
            {metrics?.total_fuel_liters.toFixed(2) ?? '0.00'}{' '}
            <span className="text-[10px] text-slate-400 font-normal">L</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider mb-0.5">
            Collection Effic.
          </div>
          <div className="text-base font-mono font-bold text-emerald-400">
            {(
              (metrics?.total_waste_collected ?? 0) /
              Math.max(0.1, metrics?.total_fuel_liters ?? 1)
            ).toFixed(1)}{' '}
            <span className="text-[10px] text-slate-400 font-normal">u/L</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider mb-0.5">
            Cumulative Reward
          </div>
          <div
            className={`text-base font-mono font-bold ${
              (metrics?.total_reward ?? 0) >= 0 ? 'text-cyan-400' : 'text-red-400'
            }`}
          >
            {(metrics?.total_reward ?? 0) >= 0 ? '+' : ''}
            {metrics?.total_reward.toFixed(1) ?? '0.0'}
          </div>
        </div>
      </div>

      {/* Main 3-Column Working Grid */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* LEFT PANEL: Bin Monitoring List */}
        {!focusMap && (
          <div className="w-72 border-r border-slate-800/80 bg-cyber-dark/40 backdrop-blur-sm flex flex-col p-3 overflow-y-auto select-none transition-all duration-300">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-xs font-mono">
              <span className="text-slate-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                <Trash2 className="w-3.5 h-3.5 text-cyan-400" />
                Municipal Bins
              </span>
              <span className="text-cyan-400 font-bold">{binList.length || 8} Active</span>
            </div>

          <div className="space-y-2">
            {binList.map((b) => {
              const isSelected = selectedRoute?.destination === b.bin_id;
              const fillPct = b.current_fill;
              const isOvf = b.is_overflow || b.fill_tier === 3;
              const statusColor = isOvf
                ? '#EF4444'
                : b.fill_tier === 2
                ? '#F97316'
                : b.fill_tier === 1
                ? '#F59E0B'
                : '#10B981';

              return (
                <div
                  key={b.bin_id}
                  onClick={() => onSelectDestination(b.bin_id)}
                  className={`p-2.5 rounded-xl border cursor-pointer transition ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-500/50 shadow-glow'
                      : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-heading font-bold text-xs text-white">
                      {b.bin_id.replace('_', ' ')}
                    </span>
                    <span
                      className="text-xs font-mono font-bold"
                      style={{ color: statusColor }}
                    >
                      {fillPct.toFixed(0)}%
                    </span>
                  </div>

                  <div className="text-[10px] text-slate-400 mb-1.5 flex items-center justify-between">
                    <span>{b.priority_category}</span>
                    <span className="font-mono text-slate-500">p={b.priority_weight}</span>
                  </div>

                  {/* Visual Fill Gauge */}
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, fillPct)}%`,
                        backgroundColor: statusColor,
                      }}
                    />
                  </div>

                  {isOvf && (
                    <div className="mt-1.5 flex items-center gap-1 text-[10px] text-red-400 font-mono">
                      <AlertTriangle className="w-3 h-3 text-red-400" />
                      Active Overflow Risk
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Depot Node Selector */}
          <div
            onClick={() => onSelectDestination('Depot')}
            className={`mt-3 p-2.5 rounded-xl border cursor-pointer transition ${
              selectedRoute?.destination === 'Depot'
                ? 'bg-cyan-500/15 border-cyan-500/50 shadow-glow'
                : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-heading font-bold text-slate-200">
                Logistics Depot
              </span>
              <span className="text-[10px] font-mono text-cyan-400 uppercase">
                Base
              </span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              Truck Home Station & Maintenance
            </div>
          </div>
        </div>
        )}

        {/* CENTER PANEL: Interactive 3D / 2D Digital Twin City Map */}
        <div className="flex-1 relative h-full">
          <CityCanvas
            city={city}
            bins={bins}
            truck={truck}
            selectedRoute={selectedRoute}
            recommendedDestination={recommendation?.destination}
            speed={speed}
            onSelectDestination={onSelectDestination}
            onFollowRoute={onFollowRoute}
            onToggleFocus={() => setFocusMap(!focusMap)}
            isFocused={focusMap}
          />
        </div>

        {/* RIGHT PANEL: AI Decision Intelligence */}
        {!focusMap && (
        <div className="w-80 border-l border-slate-800/80 bg-cyber-dark/40 backdrop-blur-sm flex flex-col p-3 overflow-y-auto select-none transition-all duration-300">
          <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800 text-xs font-mono">
            <span className="text-slate-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 text-cyan-400" />
              AI Decision Engine
            </span>
            <span className="px-1.5 py-0.5 rounded bg-cyan-950/60 text-cyan-400 text-[10px] border border-cyan-500/30">
              Monte Carlo
            </span>
          </div>

          {/* Recommendation Banner */}
          {recommendation && (
            <div className="p-3 rounded-xl bg-slate-900/80 border border-cyan-500/30 mb-3 shadow-glow">
              <div className="text-[10px] uppercase font-mono tracking-widest text-cyan-400 font-semibold mb-1">
                Recommended Action
              </div>
              <div className="text-base font-heading font-black text-white mb-1">
                Visit {recommendation.destination.replace('_', ' ')}
              </div>
              <div className="text-[11px] text-slate-300 font-mono leading-relaxed mb-2">
                {recommendation.reason}
              </div>

              <button
                onClick={() => onFollowRoute(recommendation.destination)}
                className="w-full py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-300 font-mono text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-glow"
              >
                <span>Dispatch Recommendation</span>
              </button>
            </div>
          )}

          {/* Action-Value (Q-Table) Breakdown */}
          <div className="mb-3">
            <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400 mb-2">
              Action Values (Q-Values)
            </div>
            <div className="space-y-1.5">
              {recommendation &&
                Object.entries(recommendation.action_values).map(([actName, val]) => {
                  const isBest = actName === recommendation.destination;
                  const numVal = Number(val) || 0;
                  return (
                    <div
                      key={actName}
                      className={`p-2 rounded-lg border text-xs font-mono flex items-center justify-between ${
                        isBest
                          ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300 font-bold'
                          : 'bg-slate-900/50 border-slate-800 text-slate-400'
                      }`}
                    >
                      <span>{actName.replace('_', ' ')}</span>
                      <span>{numVal.toFixed(2)}</span>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Current State Categorical Observation */}
          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs font-mono mb-3">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-2 font-semibold">
              Current Observation Vector
            </div>
            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between text-slate-400">
                <span>Discrete State ID:</span>
                <span className="text-cyan-400 font-bold">{state?.discrete_state_idx ?? 0}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Truck Location:</span>
                <span className="text-white font-bold">{truck.current_location}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Available Shift Time:</span>
                <span className="text-amber-400 font-bold">{truck.remaining_working_hours} hrs</span>
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
