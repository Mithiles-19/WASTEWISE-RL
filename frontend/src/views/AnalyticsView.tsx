import React from 'react';
import { SimulationState } from '../types/simulation';
import { BarChart3, Fuel, TrendingUp, Navigation } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';

interface AnalyticsProps {
  state: SimulationState | null;
}

export const AnalyticsView: React.FC<AnalyticsProps> = ({ state }) => {
  const history = state?.step_history ?? [];

  // Format data for Recharts
  const chartData = history.map((step) => ({
    hour: `H${step.step}`,
    reward: step.reward,
    fuel: step.fuel_liters,
    distance: step.distance_km,
    waste: step.waste_collected,
    overflow: step.raw_overflow,
    Bin_A: step.bin_fills.Bin_A ?? 0,
    Bin_B: step.bin_fills.Bin_B ?? 0,
    Bin_C: step.bin_fills.Bin_C ?? 0,
    Bin_D: step.bin_fills.Bin_D ?? 0,
    Bin_E: step.bin_fills.Bin_E ?? 0,
  }));

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-cyber-bg text-slate-100 select-none">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h1 className="text-xl font-bold font-heading text-white flex items-center gap-2.5">
              <BarChart3 className="w-6 h-6 text-cyan-400" />
              Live Simulation Telemetry & Analytics
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Real-time timeseries metrics for bin fill levels, fuel consumption, distance, and rewards
            </p>
          </div>
          <span className="text-xs font-mono text-cyan-400 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
            {history.length} Steps Logged
          </span>
        </div>

        {/* Bin Fill Level Dynamics Timeseries */}
        <div className="p-5 rounded-xl glass-panel space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-heading font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              Stochastic Bin Fill Trends (0 - 100% Capacity)
            </h2>
            <div className="flex items-center gap-3 text-[11px] font-mono">
              <span className="text-[#27AE60]">■ Bin A</span>
              <span className="text-[#E67E22]">■ Bin B</span>
              <span className="text-[#E74C3C]">■ Bin C</span>
              <span className="text-[#2980B9]">■ Bin D</span>
              <span className="text-[#8E44AD]">■ Bin E</span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="hour" stroke="#64748B" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748B" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0E1526', borderColor: '#334155', fontSize: 12 }}
                />
                <Line type="monotone" dataKey="Bin_A" stroke="#27AE60" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Bin_B" stroke="#E67E22" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Bin_C" stroke="#E74C3C" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Bin_D" stroke="#2980B9" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Bin_E" stroke="#8E44AD" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2-Column Grid: Fuel & Reward */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Fuel & Distance per step */}
          <div className="p-5 rounded-xl glass-panel space-y-3">
            <h2 className="text-sm font-heading font-bold text-white flex items-center gap-2">
              <Fuel className="w-4 h-4 text-amber-400" />
              Fuel Consumption & Distance per Step
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="hour" stroke="#64748B" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#64748B" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0E1526', borderColor: '#334155', fontSize: 12 }}
                  />
                  <Bar dataKey="fuel" fill="#F59E0B" name="Fuel (L)" />
                  <Bar dataKey="distance" fill="#38BDF8" name="Distance (km)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Reward Trajectory */}
          <div className="p-5 rounded-xl glass-panel space-y-3">
            <h2 className="text-sm font-heading font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              Step Reward Trajectory
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="hour" stroke="#64748B" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#64748B" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0E1526', borderColor: '#334155', fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="reward"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    name="Step Reward"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
