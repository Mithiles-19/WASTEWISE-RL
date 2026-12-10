import React from 'react';
import {
  LayoutDashboard,
  Navigation,
  Brain,
  Route,
  Trash2,
  Sliders,
  BarChart3,
  FlaskConical,
} from 'lucide-react';

export type ViewType =
  | 'command-center'
  | 'live-simulation'
  | 'rl-lab'
  | 'route-optimization'
  | 'bin-monitoring'
  | 'scenario-simulator'
  | 'analytics'
  | 'research';

interface SidebarProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange }) => {
  const navItems = [
    { id: 'command-center', label: 'Command Center', icon: LayoutDashboard },
    { id: 'live-simulation', label: 'Live Simulation', icon: Navigation },
    { id: 'rl-lab', label: 'RL Training Lab', icon: Brain },
    { id: 'route-optimization', label: 'Route Optimization', icon: Route },
    { id: 'bin-monitoring', label: 'Bin Monitoring', icon: Trash2 },
    { id: 'scenario-simulator', label: 'Scenario Simulator', icon: Sliders },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'research', label: 'Research Benchmarks', icon: FlaskConical },
  ] as const;

  return (
    <aside className="w-60 border-r border-slate-800 bg-cyber-dark/80 backdrop-blur-md flex flex-col justify-between p-3 select-none z-20">
      <div className="space-y-1">
        <div className="text-[10px] uppercase font-mono tracking-widest text-slate-500 font-semibold px-3 py-2">
          Operations
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id as ViewType)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-mono font-medium transition ${
                isActive
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-glow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* System Status Footprint */}
      <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 text-[11px] font-mono text-slate-400">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-slate-500">RL State Space:</span>
          <span className="text-cyan-400 font-bold">73,728</span>
        </div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-slate-500">Action Space:</span>
          <span className="text-slate-300 font-bold">6 Discrete</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Core Algorithm:</span>
          <span className="text-cyan-400">Monte Carlo</span>
        </div>
      </div>
    </aside>
  );
};
