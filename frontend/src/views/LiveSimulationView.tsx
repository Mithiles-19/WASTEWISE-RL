import React, { useState } from 'react';
import { SimulationState, CityNetwork, RouteDetails } from '../types/simulation';
import { CityCanvas } from '../components/city3d/CityCanvas';
import { api } from '../services/api';
import { Sliders, Zap, AlertTriangle, ShieldCheck, RefreshCw } from 'lucide-react';

interface LiveSimulationProps {
  state: SimulationState | null;
  city: CityNetwork | null;
  selectedRoute: RouteDetails | null;
  speed: number;
  onSelectDestination: (dest: string) => void;
  onFollowRoute: (dest: string) => void;
}

export const LiveSimulationView: React.FC<LiveSimulationProps> = ({
  state,
  city,
  selectedRoute,
  speed,
  onSelectDestination,
  onFollowRoute,
}) => {
  const [selectedSpikeBin, setSelectedSpikeBin] = useState<string>('Bin_B');
  const [spikeAmount, setSpikeAmount] = useState<number>(40.0);
  const [spikeSuccess, setSpikeSuccess] = useState<string | null>(null);

  const handleTriggerSpike = async () => {
    try {
      await api.triggerSpike(selectedSpikeBin, spikeAmount);
      setSpikeSuccess(`Successfully injected +${spikeAmount} units into ${selectedSpikeBin}!`);
      setTimeout(() => setSpikeSuccess(null), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex-1 flex h-[calc(100vh-4rem)] overflow-hidden bg-cyber-bg">
      {/* 3D Map Center Stage */}
      <div className="flex-1 relative h-full">
        <CityCanvas
          city={city}
          bins={state?.bins ?? {}}
          truck={state?.truck ?? {
            truck_id: 'Truck_01',
            current_location: 'Depot',
            remaining_working_hours: 12,
            total_distance_travelled_km: 0,
            total_fuel_consumed_liters: 0,
            collections_performed: 0,
          }}
          selectedRoute={selectedRoute}
          recommendedDestination={state?.recommendation?.destination}
          speed={speed}
          onSelectDestination={onSelectDestination}
          onFollowRoute={onFollowRoute}
        />
      </div>

      {/* Side Simulation Controls Drawer */}
      <div className="w-80 border-l border-slate-800 bg-cyber-dark/80 backdrop-blur-md p-4 flex flex-col justify-between overflow-y-auto select-none">
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800 text-sm font-heading font-bold text-white">
            <Sliders className="w-4 h-4 text-cyan-400" />
            Live Simulation Controls
          </div>

          {/* Current Scenario Info */}
          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
            <div className="text-[10px] uppercase font-mono text-slate-500 mb-1">
              Active Scenario
            </div>
            <div className="text-sm font-bold text-cyan-400 font-heading mb-1">
              {state?.scenario.name}
            </div>
            <div className="text-xs text-slate-400 font-mono leading-relaxed">
              {state?.scenario.description}
            </div>
          </div>

          {/* Inject Sudden Waste Spike (Stress Testing) */}
          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-200">
              <Zap className="w-4 h-4 text-amber-400" />
              Inject Waste Surge
            </div>
            <div className="text-[11px] text-slate-400 leading-normal">
              Test RL policy adaptation by injecting instantaneous waste spikes.
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase font-mono text-slate-500">Target Bin</label>
              <select
                value={selectedSpikeBin}
                onChange={(e) => setSelectedSpikeBin(e.target.value)}
                className="w-full py-1.5 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200"
              >
                {Object.values(state?.bins ?? {}).map((b) => (
                  <option key={b.bin_id} value={b.bin_id}>
                    {b.bin_id.replace('_', ' ')} ({b.priority_category})
                  </option>
                ))}
              </select>

              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Surge Volume:</span>
                <span className="text-amber-400 font-bold">{spikeAmount} units</span>
              </div>
              <input
                type="range"
                min="10"
                max="80"
                step="5"
                value={spikeAmount}
                onChange={(e) => setSpikeAmount(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />

              <button
                onClick={handleTriggerSpike}
                className="w-full py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-98"
              >
                <Zap className="w-3.5 h-3.5" />
                Trigger Surge Now
              </button>

              {spikeSuccess && (
                <div className="p-2 rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono animate-in fade-in">
                  {spikeSuccess}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Operating Horizon Information */}
        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs font-mono text-slate-400 space-y-1">
          <div className="flex justify-between">
            <span>Shift Horizon:</span>
            <span className="text-white font-bold">{state?.operating_horizon} Hours</span>
          </div>
          <div className="flex justify-between">
            <span>Remaining Time:</span>
            <span className="text-amber-400 font-bold">{state?.truck.remaining_working_hours} Hours</span>
          </div>
        </div>
      </div>
    </div>
  );
};
