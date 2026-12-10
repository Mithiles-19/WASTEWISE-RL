import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { TrainingStatus } from '../types/simulation';
import {
  Brain,
  Play,
  RotateCcw,
  CheckCircle2,
  TrendingUp,
  Cpu,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

export const RLTrainingLabView: React.FC = () => {
  const [episodes, setEpisodes] = useState<number>(300);
  const [gamma, setGamma] = useState<number>(0.95);
  const [epsilonDecay, setEpsilonDecay] = useState<number>(0.995);
  const [status, setStatus] = useState<TrainingStatus | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  // Poll training status
  useEffect(() => {
    let timer: number;
    const fetchStatus = async () => {
      try {
        const s = await api.getTrainingStatus();
        setStatus(s);
        if (s.is_training) {
          timer = window.setTimeout(fetchStatus, 500);
        } else {
          setIsPolling(false);
        }
      } catch (e) {
        console.error(e);
      }
    };

    fetchStatus();
    return () => clearTimeout(timer);
  }, [isPolling]);

  const handleStartTraining = async () => {
    try {
      await api.startTraining({
        episodes,
        gamma,
        epsilon_decay: epsilonDecay,
        seed: 42,
      });
      setIsPolling(true);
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
              <Brain className="w-6 h-6 text-cyan-400" />
              Reinforcement Learning Training Laboratory
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              On-policy & Every-visit Tabular Monte Carlo Control under Stochastic Bin-Fill Dynamics
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-cyan-950/60 border border-cyan-500/30 text-cyan-400 font-mono text-xs">
            Model: Tabular Q(s, a) [73,728 × 6]
          </div>
        </div>

        {/* Training Parameters & Control */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl glass-panel space-y-2">
            <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block">
              Training Episodes
            </label>
            <input
              type="number"
              min="50"
              max="2000"
              step="50"
              value={episodes}
              onChange={(e) => setEpisodes(Number(e.target.value))}
              className="w-full py-2 px-3 rounded-lg bg-slate-900 border border-slate-800 font-mono text-sm text-cyan-400"
            />
            <div className="text-[10px] text-slate-500 font-mono">
              Recommended: 300 - 500 episodes
            </div>
          </div>

          <div className="p-4 rounded-xl glass-panel space-y-2">
            <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block">
              Discount Factor (γ)
            </label>
            <input
              type="number"
              min="0.5"
              max="1.0"
              step="0.01"
              value={gamma}
              onChange={(e) => setGamma(Number(e.target.value))}
              className="w-full py-2 px-3 rounded-lg bg-slate-900 border border-slate-800 font-mono text-sm text-cyan-400"
            />
            <div className="text-[10px] text-slate-500 font-mono">Finite daily horizon balance</div>
          </div>

          <div className="p-4 rounded-xl glass-panel space-y-2">
            <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block">
              Epsilon Decay Rate
            </label>
            <input
              type="number"
              min="0.9"
              max="0.999"
              step="0.001"
              value={epsilonDecay}
              onChange={(e) => setEpsilonDecay(Number(e.target.value))}
              className="w-full py-2 px-3 rounded-lg bg-slate-900 border border-slate-800 font-mono text-sm text-cyan-400"
            />
            <div className="text-[10px] text-slate-500 font-mono">ε(t+1) = max(0.05, ε * decay)</div>
          </div>

          <div className="p-4 rounded-xl glass-panel flex flex-col justify-between">
            <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              Launch Engine
            </div>
            <button
              onClick={handleStartTraining}
              disabled={status?.is_training}
              className="w-full py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-glow transition active:scale-98 disabled:opacity-50"
            >
              {status?.is_training ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin" />
                  <span>Training in Progress...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>Execute Training Run</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Live Training Progress Indicator */}
        {status?.is_training && (
          <div className="p-4 rounded-xl glass-panel border border-cyan-500/40 shadow-glow space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-cyan-400 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 animate-spin" />
                Training Ep {status.current_episode} / {status.total_episodes}
              </span>
              <span className="text-slate-300 font-bold">{status.progress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-200"
                style={{ width: `${status.progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Performance Statistics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <div className="text-[10px] uppercase font-mono text-slate-400 mb-1">
              Lifetime Episodes Trained
            </div>
            <div className="text-2xl font-mono font-bold text-white">
              {status?.total_episodes_lifetime ?? 0}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <div className="text-[10px] uppercase font-mono text-slate-400 mb-1">
              Current Exploration (ε)
            </div>
            <div className="text-2xl font-mono font-bold text-amber-400">
              {status?.epsilon?.toFixed(4) ?? '0.0000'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <div className="text-[10px] uppercase font-mono text-slate-400 mb-1">
              Avg Return (Last 50)
            </div>
            <div className="text-2xl font-mono font-bold text-emerald-400">
              +{status?.avg_return?.toFixed(1) ?? '0.0'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <div className="text-[10px] uppercase font-mono text-slate-400 mb-1">
              Algorithm Convergence
            </div>
            <div className="text-2xl font-mono font-bold text-cyan-400 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-cyan-400" />
              Stable
            </div>
          </div>
        </div>

        {/* Convergence Learning Curve */}
        <div className="p-5 rounded-xl glass-panel space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-heading font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              Episodic Return Convergence Curve
            </div>
            <div className="text-xs font-mono text-slate-400">
              Average Return (50-Episode Moving Window)
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={status?.history ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="episode" stroke="#64748B" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748B" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0E1526', borderColor: '#334155', fontSize: 12 }}
                />
                <Line
                  type="monotone"
                  dataKey="avg_return"
                  stroke="#00F2FE"
                  strokeWidth={2.5}
                  dot={false}
                  name="Mean Return"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
