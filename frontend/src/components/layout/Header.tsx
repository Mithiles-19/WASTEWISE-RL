import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Cpu,
  Clock,
  Radio,
  Zap,
} from 'lucide-react';
import { SimulationState } from '../../types/simulation';

interface HeaderProps {
  state: SimulationState | null;
  onStep: () => void;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  speed: number;
  isConnected: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  state,
  onStep,
  onPlay,
  onPause,
  onReset,
  onSpeedChange,
  speed,
  isConnected,
}) => {
  const isRunning = state?.is_running ?? false;
  const currentStep = state?.step ?? 0;
  const horizon = state?.operating_horizon ?? 12;

  return (
    <header className="h-16 border-b border-slate-800 bg-cyber-dark/95 backdrop-blur-md px-4 flex items-center justify-between z-30 select-none">
      {/* Brand Identity */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/40 text-cyan-400 shadow-glow">
          <Cpu className="w-5 h-5 animate-pulse" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-base font-black tracking-wider text-white font-heading">
              WASTEWISE<span className="text-cyan-400">-RL</span>
            </span>
            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-400 font-semibold tracking-widest">
              v2.0 AI Core
            </span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5">
            <span>Adaptive Municipal Operations</span>
            <span className="text-slate-600">•</span>
            <span className="text-cyan-400/80">{state?.scenario.name ?? 'Normal Weekday'}</span>
          </div>
        </div>
      </div>

      {/* Center Status Indicators */}
      <div className="hidden md:flex items-center gap-4">
        {/* Simulation Clock */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs font-mono">
          <Clock className="w-4 h-4 text-cyan-400" />
          <span className="text-slate-400">Shift Hour:</span>
          <span className="text-white font-bold">{currentStep}</span>
          <span className="text-slate-500">/ {horizon}</span>
        </div>

        {/* Fleet & Status Badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs font-mono">
          <Zap className="w-4 h-4 text-amber-400" />
          <span className="text-slate-400">Truck:</span>
          <span className="text-cyan-400 font-bold">{state?.truck.current_location ?? 'Depot'}</span>
        </div>

        {/* Backend Connection Indicator */}
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs font-mono">
          <Radio className={`w-3.5 h-3.5 ${isConnected ? 'text-emerald-400 animate-pulse' : 'text-red-400'}`} />
          <span className={isConnected ? 'text-emerald-400' : 'text-red-400'}>
            {isConnected ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>
      </div>

      {/* Control Actions & Speed */}
      <div className="flex items-center gap-2">
        {/* Speed Selector */}
        <div className="flex items-center rounded-lg bg-slate-900/90 border border-slate-800 p-0.5 text-[11px] font-mono">
          {[0.5, 1, 2, 4].map((s) => (
            <button
              key={s}
              onClick={() => onSpeedChange(s)}
              className={`px-2 py-1 rounded transition ${
                speed === s
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Single Step */}
        <button
          onClick={onStep}
          disabled={isRunning || (state?.is_done ?? false)}
          title="Single Step Execution"
          className="p-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition disabled:opacity-40"
        >
          <StepForward className="w-4 h-4" />
        </button>

        {/* Play / Pause Toggle */}
        {isRunning ? (
          <button
            onClick={onPause}
            className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold flex items-center gap-1.5 shadow-glow transition"
          >
            <Pause className="w-3.5 h-3.5" />
            Pause
          </button>
        ) : (
          <button
            onClick={onPlay}
            disabled={state?.is_done ?? false}
            className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-mono text-xs font-bold flex items-center gap-1.5 shadow-glow transition disabled:opacity-40"
          >
            <Play className="w-3.5 h-3.5" />
            Start Run
          </button>
        )}

        {/* Reset Episode */}
        <button
          onClick={onReset}
          title="Reset Daily Shift"
          className="p-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
