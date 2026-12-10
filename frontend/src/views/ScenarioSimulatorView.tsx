import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { ScenarioPreset } from '../types/simulation';
import { Sliders, Sun, Calendar, Sparkles, Check, ArrowRight } from 'lucide-react';

interface ScenarioProps {
  onScenarioApplied: () => void;
}

export const ScenarioSimulatorView: React.FC<ScenarioProps> = ({ onScenarioApplied }) => {
  const [scenarios, setScenarios] = useState<ScenarioPreset[]>([]);
  const [activeScenarioId, setActiveScenarioId] = useState<string>('normal_weekday');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    api.getScenarios().then(setScenarios).catch(console.error);
  }, []);

  const handleApply = async (id: string) => {
    setIsLoading(true);
    try {
      await api.applyScenario(id);
      setActiveScenarioId(id);
      onScenarioApplied();
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-cyber-bg text-slate-100 select-none">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h1 className="text-xl font-bold font-heading text-white flex items-center gap-2.5">
              <Sliders className="w-6 h-6 text-cyan-400" />
              Urban Operating Scenario Simulator
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Test RL adaptability across standard workdays, weekend rushes, and festival surges
            </p>
          </div>
        </div>

        {/* Scenarios Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {scenarios.map((sc) => {
            const isActive = activeScenarioId === sc.id;
            return (
              <div
                key={sc.id}
                className={`p-5 rounded-2xl border transition flex flex-col justify-between ${
                  isActive
                    ? 'glass-panel border-cyan-500/60 shadow-glow'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-heading font-bold text-base text-white">
                      {sc.name}
                    </span>
                    {isActive ? (
                      <span className="p-1 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
                        <Check className="w-4 h-4" />
                      </span>
                    ) : (
                      <span className="text-xs font-mono text-slate-500">
                        {sc.event_multiplier}x
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 font-mono leading-relaxed mb-4">
                    {sc.description}
                  </p>

                  <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80 text-xs font-mono space-y-1 mb-4">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Day Type:</span>
                      <span className="text-cyan-400 font-bold uppercase">{sc.day_type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Demand Multiplier:</span>
                      <span className="text-white font-bold">{sc.event_multiplier}x</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleApply(sc.id)}
                  disabled={isLoading || isActive}
                  className={`w-full py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition ${
                    isActive
                      ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-default'
                      : 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 shadow-glow'
                  }`}
                >
                  <span>{isActive ? 'Active Scenario' : 'Activate Scenario'}</span>
                  {!isActive && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
