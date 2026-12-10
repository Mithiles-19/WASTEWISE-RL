import React from 'react';
import { BinInfo } from '../types/simulation';
import { api } from '../services/api';
import { Trash2, AlertTriangle, ShieldCheck, Zap, Layers } from 'lucide-react';

interface BinMonitoringProps {
  bins: Record<string, BinInfo>;
  onSelectDestination: (dest: string) => void;
}

export const BinMonitoringView: React.FC<BinMonitoringProps> = ({
  bins,
  onSelectDestination,
}) => {
  const binList = Object.values(bins);

  const handleTriggerSpike = async (binId: string) => {
    try {
      await api.triggerSpike(binId, 35.0);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-cyber-bg text-slate-100 select-none">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h1 className="text-xl font-bold font-heading text-white flex items-center gap-2.5">
              <Trash2 className="w-6 h-6 text-cyan-400" />
              Municipal Waste Bins Monitoring Network
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Live fill levels, physical capacity thresholds, and environmental priority ratings
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-cyan-400">
            {binList.length || 8} Municipal Units
          </span>
        </div>

        {/* Bins Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {binList.map((bin) => {
            const isOvf = bin.is_overflow || bin.fill_tier === 3 || bin.current_fill >= 100;
            const fillPct = bin.current_fill;
            const statusColor = isOvf
              ? '#EF4444'
              : bin.fill_tier === 2
              ? '#F97316'
              : bin.fill_tier === 1
              ? '#F59E0B'
              : '#10B981';

            return (
              <div
                key={bin.bin_id}
                className="p-5 rounded-xl glass-panel space-y-3 relative overflow-hidden"
              >
                {/* Glow border for overflow */}
                {isOvf && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-red-500 animate-pulse" />
                )}

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-heading font-bold text-base text-white">
                      {bin.bin_id.replace('_', ' ')}
                    </h3>
                    <div className="text-xs text-slate-400 font-mono">{bin.priority_category}</div>
                  </div>
                  <div
                    className="text-xl font-mono font-bold"
                    style={{ color: statusColor }}
                  >
                    {fillPct.toFixed(0)}%
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono text-slate-400">
                    <span>Fill Level: {bin.current_fill.toFixed(1)} u</span>
                    <span>Max: {bin.capacity} u</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, fillPct)}%`,
                        backgroundColor: statusColor,
                      }}
                    />
                  </div>
                </div>

                {/* Metrics Breakdown */}
                <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-slate-900/50 p-2.5 rounded-lg border border-slate-800/60">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Priority Weight</span>
                    <span className="text-white font-bold">{bin.priority_weight}x</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Tier Category</span>
                    <span style={{ color: statusColor }} className="font-bold">
                      {bin.fill_tier === 3
                        ? 'OVERFLOW'
                        : bin.fill_tier === 2
                        ? 'High'
                        : bin.fill_tier === 1
                        ? 'Medium'
                        : 'Low'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Collections</span>
                    <span className="text-cyan-400 font-bold">{bin.collection_count} times</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Overflow Logged</span>
                    <span
                      className={`font-bold ${
                        bin.overflow_accumulated > 0 ? 'text-red-400' : 'text-slate-400'
                      }`}
                    >
                      {bin.overflow_accumulated.toFixed(1)} u
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => onSelectDestination(bin.bin_id)}
                    className="flex-1 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-mono text-xs font-bold transition"
                  >
                    View Route
                  </button>
                  <button
                    onClick={() => handleTriggerSpike(bin.bin_id)}
                    className="p-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 transition"
                    title="Simulate +35 unit waste surge"
                  >
                    <Zap className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
