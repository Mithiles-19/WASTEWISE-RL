import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { PolicyComparison } from '../types/simulation';
import { Route, Navigation, Fuel, Award, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface RouteOptimizationProps {
  onFollowRoute: (destination: string) => void;
}

export const RouteOptimizationView: React.FC<RouteOptimizationProps> = ({ onFollowRoute }) => {
  const [comparisons, setComparisons] = useState<PolicyComparison[]>([]);
  const [selectedPolicy, setSelectedPolicy] = useState<string>('Monte Carlo Control');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchComp = async () => {
      setIsLoading(true);
      try {
        const data = await api.getComparison('normal_weekday', 12);
        setComparisons(data.comparison);
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchComp();
  }, []);

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-cyber-bg text-slate-100 select-none">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h1 className="text-xl font-bold font-heading text-white flex items-center gap-2.5">
              <Route className="w-6 h-6 text-cyan-400" />
              Autonomous Route Optimization & Policy Comparison
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Side-by-side trade-off analysis: Monte Carlo RL vs Heuristics & Fixed Schedules
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-lg bg-cyan-950/60 border border-cyan-500/30 text-cyan-400 font-mono text-xs font-bold">
            12-Hour Operational Horizon
          </span>
        </div>

        {/* Policy Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {comparisons.map((c) => {
            const isSelected = selectedPolicy === c.agent;
            const isMC = c.agent.includes('Monte Carlo');

            return (
              <div
                key={c.agent}
                onClick={() => setSelectedPolicy(c.agent)}
                className={`p-4 rounded-xl border cursor-pointer transition ${
                  isSelected
                    ? 'glass-panel border-cyan-500/60 shadow-glow'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-heading font-bold text-sm text-white">{c.agent}</span>
                  {isMC && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
                      AI Policy
                    </span>
                  )}
                </div>

                <div className="space-y-2 mt-3 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mean Reward:</span>
                    <span
                      className={`font-bold ${
                        c.mean_reward >= 0 ? 'text-cyan-400' : 'text-red-400'
                      }`}
                    >
                      {c.mean_reward >= 0 ? '+' : ''}
                      {c.mean_reward}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Distance:</span>
                    <span className="text-slate-200">{c.mean_distance_km} km</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Fuel Consumed:</span>
                    <span className="text-amber-400">{c.mean_fuel_liters} L</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Overflow Events:</span>
                    <span
                      className={`font-bold ${
                        c.total_overflow_events === 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {c.total_overflow_events}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Efficiency:</span>
                    <span className="text-emerald-400 font-bold">
                      {c.collection_efficiency} u/L
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Detailed Trajectory Analysis Table */}
        <div className="p-5 rounded-xl glass-panel space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-heading font-bold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-cyan-400" />
              Comparative Policy Benchmark Matrix
            </h2>
            <span className="text-xs text-slate-400 font-mono">
              Evaluated over 12 stochastic simulation episodes
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2.5 px-3">Policy / Agent</th>
                  <th className="py-2.5 px-3">Scenario</th>
                  <th className="py-2.5 px-3">Mean Return</th>
                  <th className="py-2.5 px-3">Distance (km)</th>
                  <th className="py-2.5 px-3">Fuel (L)</th>
                  <th className="py-2.5 px-3">Waste Collected</th>
                  <th className="py-2.5 px-3">Overflow Events</th>
                  <th className="py-2.5 px-3">Efficiency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {comparisons.map((c) => (
                  <tr key={c.agent} className="hover:bg-slate-900/40 transition">
                    <td className="py-3 px-3 font-bold text-white flex items-center gap-1.5">
                      {c.agent.includes('Monte Carlo') && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                      )}
                      {c.agent}
                    </td>
                    <td className="py-3 px-3 text-slate-400">{c.scenario}</td>
                    <td
                      className={`py-3 px-3 font-bold ${
                        c.mean_reward >= 0 ? 'text-cyan-400' : 'text-red-400'
                      }`}
                    >
                      {c.mean_reward >= 0 ? '+' : ''}
                      {c.mean_reward}
                    </td>
                    <td className="py-3 px-3 text-slate-300">{c.mean_distance_km}</td>
                    <td className="py-3 px-3 text-amber-400">{c.mean_fuel_liters}</td>
                    <td className="py-3 px-3 text-slate-200">{c.mean_waste_collected}</td>
                    <td
                      className={`py-3 px-3 font-bold ${
                        c.total_overflow_events === 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {c.total_overflow_events}
                    </td>
                    <td className="py-3 px-3 text-emerald-400 font-bold">
                      {c.collection_efficiency} u/L
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
