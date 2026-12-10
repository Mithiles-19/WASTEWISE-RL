import React, { useState } from 'react';
import { RouteDetails } from '../../types/simulation';
import { Navigation, Clock, Fuel, ShieldAlert, Award, ArrowRight, X, ChevronDown, ChevronUp } from 'lucide-react';

interface RouteInfoPanelProps {
  route: RouteDetails | null;
  onFollowRoute: (destination: string) => void;
  onClose?: () => void;
  isExecuting?: boolean;
}

export const RouteInfoPanel: React.FC<RouteInfoPanelProps> = ({
  route,
  onFollowRoute,
  onClose,
  isExecuting = false,
}) => {
  const [isMinimized, setIsMinimized] = useState(false);

  if (!route) return null;

  const isOverflow = route.overflow_risk.includes('CRITICAL') || route.overflow_risk.includes('HIGH');

  // Minimized Compact Bar View (Never blocks the city map)
  if (isMinimized) {
    return (
      <div className="absolute bottom-4 right-4 z-20 glass-panel rounded-xl p-2 px-3 shadow-glow border border-cyan-500/40 backdrop-blur-md flex items-center gap-3 animate-in fade-in duration-150">
        <div className="p-1 rounded-lg bg-cyan-500/10 text-cyan-400">
          <Navigation className="w-3.5 h-3.5" />
        </div>
        <div className="text-xs font-bold text-white font-heading">
          {route.destination.replace('_', ' ')}
        </div>
        <div className="text-xs font-mono text-slate-300">
          {route.distance_km} km
        </div>
        <div className="text-xs font-mono font-bold text-emerald-400">
          {route.expected_reward >= 0 ? `+${route.expected_reward}` : route.expected_reward}
        </div>
        <button
          onClick={() => onFollowRoute(route.destination)}
          disabled={isExecuting}
          className="px-2.5 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1 shadow-glow transition active:scale-95"
        >
          <span>Follow</span>
          <ArrowRight className="w-3 h-3" />
        </button>
        <button
          onClick={() => setIsMinimized(false)}
          title="Expand Panel"
          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Expanded Detailed View (Positioned non-intrusively in the bottom-right corner)
  return (
    <div className="absolute bottom-4 right-4 z-20 w-80 max-w-[calc(100vw-2rem)] glass-panel rounded-xl p-3.5 shadow-glow border border-cyan-500/40 backdrop-blur-md animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-700/60 mb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[9px] tracking-widest text-cyan-400/80 font-mono uppercase font-semibold">
              Proposed Route Target
            </div>
            <div className="text-sm font-bold text-white tracking-wide font-heading">
              {route.destination.replace('_', ' ')}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMinimized(true)}
            title="Minimize Panel"
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              title="Close"
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category & Overflow Alert */}
      <div className="flex items-center justify-between mb-2 text-xs">
        <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[11px]">
          {route.priority_category} (p={route.priority_weight})
        </span>
        <span
          className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold flex items-center gap-1 ${
            isOverflow
              ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse'
              : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
          }`}
        >
          {isOverflow && <ShieldAlert className="w-3 h-3" />}
          {route.overflow_risk}
        </span>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-1.5 mb-2.5">
        <div className="p-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
          <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
            <Navigation className="w-3 h-3 text-cyan-400" />
            Distance
          </div>
          <div className="text-xs font-mono font-bold text-slate-100">
            {route.distance_km} <span className="text-[9px] text-slate-400">km</span>
          </div>
        </div>

        <div className="p-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
          <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
            <Clock className="w-3 h-3 text-blue-400" />
            Transit Time
          </div>
          <div className="text-xs font-mono font-bold text-slate-100">
            {route.estimated_time_minutes} <span className="text-[9px] text-slate-400">min</span>
          </div>
        </div>

        <div className="p-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
          <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
            <Fuel className="w-3 h-3 text-amber-400" />
            Est. Fuel
          </div>
          <div className="text-xs font-mono font-bold text-slate-100">
            {route.estimated_fuel_liters} <span className="text-[9px] text-slate-400">L</span>
          </div>
        </div>

        <div className="p-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
          <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
            <Award className="w-3 h-3 text-emerald-400" />
            Est. Benefit
          </div>
          <div className="text-xs font-mono font-bold text-emerald-400">
            {route.expected_reward >= 0 ? `+${route.expected_reward}` : route.expected_reward}
          </div>
        </div>
      </div>

      {/* Path sequence */}
      <div className="text-[10px] text-slate-400 mb-2.5 bg-slate-900/40 p-1.5 rounded border border-slate-800/60 font-mono">
        <span className="text-slate-500 uppercase tracking-wider text-[8px] block mb-0.5">
          Network Path:
        </span>
        {route.path_nodes.join(' → ')}
      </div>

      {/* Follow Proposed Route Action Button */}
      <button
        onClick={() => onFollowRoute(route.destination)}
        disabled={isExecuting}
        className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-glow hover:shadow-glow-lg transition active:scale-98 disabled:opacity-50"
      >
        <span>Follow Proposed Route</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
