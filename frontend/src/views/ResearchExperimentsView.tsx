import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { PolicyComparison } from '../types/simulation';
import { FlaskConical, Download, CheckCircle2, ShieldAlert } from 'lucide-react';

export const ResearchExperimentsView: React.FC = () => {
  const [comparisons, setComparisons] = useState<PolicyComparison[]>([]);
  const [selectedScenario, setSelectedScenario] = useState('normal_weekday');
  const [numEpisodes, setNumEpisodes] = useState(15);
  const [isLoading, setIsLoading] = useState(false);

  const runBenchmark = async () => {
    setIsLoading(true);
    try {
      const data = await api.getComparison(selectedScenario, numEpisodes);
      setComparisons(data.comparison);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    runBenchmark();
  }, [selectedScenario]);

  const exportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(comparisons, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `wastewise_rl_benchmark_${selectedScenario}.json`;
    a.click();
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-cyber-bg text-slate-100 select-none">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h1 className="text-xl font-bold font-heading text-white flex items-center gap-2.5">
              <FlaskConical className="w-6 h-6 text-cyan-400" />
              Academic Research Experiments & Benchmarks
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Multi-episode empirical evaluations with statistical confidence bounds
            </p>
          </div>
          <button
            onClick={exportJSON}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono text-cyan-400 flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export Benchmark JSON
          </button>
        </div>

        {/* Experiment Controls */}
        <div className="p-4 rounded-xl glass-panel flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs font-mono">
            <div>
              <label className="text-slate-400 block mb-1">Scenario Preset</label>
              <select
                value={selectedScenario}
                onChange={(e) => setSelectedScenario(e.target.value)}
                className="py-1.5 px-3 rounded-lg bg-slate-900 border border-slate-800 text-cyan-400 font-bold"
              >
                <option value="normal_weekday">Normal Weekday</option>
                <option value="weekend">Weekend Surge</option>
                <option value="festival">Festival & Holiday Spike</option>
              </select>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Episodes per Policy</label>
              <select
                value={numEpisodes}
                onChange={(e) => setNumEpisodes(Number(e.target.value))}
                className="py-1.5 px-3 rounded-lg bg-slate-900 border border-slate-800 text-slate-200"
              >
                <option value="5">5 Episodes (Fast)</option>
                <option value="15">15 Episodes (Standard)</option>
                <option value="30">30 Episodes (Rigorous)</option>
              </select>
            </div>
          </div>

          <button
            onClick={runBenchmark}
            disabled={isLoading}
            className="py-2 px-4 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-mono text-xs font-bold transition disabled:opacity-50"
          >
            {isLoading ? 'Running Benchmark Suite...' : 'Re-run Benchmark Suite'}
          </button>
        </div>

        {/* Results Table */}
        <div className="p-5 rounded-xl glass-panel space-y-3">
          <div className="text-sm font-heading font-bold text-white">
            Empirical Results Table ({selectedScenario})
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2.5 px-3">Agent</th>
                  <th className="py-2.5 px-3">Mean Reward (± Std)</th>
                  <th className="py-2.5 px-3">Distance (km)</th>
                  <th className="py-2.5 px-3">Fuel (L)</th>
                  <th className="py-2.5 px-3">Waste (Units)</th>
                  <th className="py-2.5 px-3">Overflow Events</th>
                  <th className="py-2.5 px-3">Unnecessary Visits</th>
                  <th className="py-2.5 px-3">Efficiency (u/L)</th>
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
                    <td
                      className={`py-3 px-3 font-bold ${
                        c.mean_reward >= 0 ? 'text-cyan-400' : 'text-red-400'
                      }`}
                    >
                      {c.mean_reward >= 0 ? '+' : ''}
                      {c.mean_reward} <span className="text-slate-500 font-normal">± {c.std_reward}</span>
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
                    <td className="py-3 px-3 text-slate-400">{c.total_unnecessary_visits}</td>
                    <td className="py-3 px-3 text-emerald-400 font-bold">
                      {c.collection_efficiency}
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
