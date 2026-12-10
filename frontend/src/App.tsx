import React, { useState, useEffect } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar, ViewType } from './components/layout/Sidebar';
import { CommandCenterView } from './views/CommandCenterView';
import { LiveSimulationView } from './views/LiveSimulationView';
import { RLTrainingLabView } from './views/RLTrainingLabView';
import { RouteOptimizationView } from './views/RouteOptimizationView';
import { BinMonitoringView } from './views/BinMonitoringView';
import { ScenarioSimulatorView } from './views/ScenarioSimulatorView';
import { AnalyticsView } from './views/AnalyticsView';
import { ResearchExperimentsView } from './views/ResearchExperimentsView';
import { api, SimulationSocket } from './services/api';
import {
  SimulationState,
  CityNetwork,
  RouteDetails,
} from './types/simulation';

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewType>('command-center');
  const [state, setState] = useState<SimulationState | null>(null);
  const [city, setCity] = useState<CityNetwork | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<RouteDetails | null>(null);
  const [speed, setSpeed] = useState<number>(1.0);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  // Initialize City and state
  useEffect(() => {
    api
      .getCityNetwork()
      .then(setCity)
      .catch((err) => console.error('Error fetching city network:', err));

    api
      .getSimulationState()
      .then((s) => {
        setState(s);
        setIsConnected(true);
        if (s.recommendation?.route) {
          setSelectedRoute(s.recommendation.route);
        }
      })
      .catch(() => setIsConnected(false));

    // Connect WebSocket
    const socket = new SimulationSocket((updatedState) => {
      setState(updatedState);
      setIsConnected(true);
    });

    return () => socket.disconnect();
  }, []);

  // Handlers for simulation stepping and route following
  const handleStep = async () => {
    if (!state) return;
    try {
      // Use AI recommended action or default
      const action = state.recommendation?.selected_action ?? 0;
      const res = await api.stepSimulation(action);
      setState(res.current_state);
      if (res.current_state?.recommendation?.route) {
        setSelectedRoute(res.current_state.recommendation.route);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePlay = async () => {
    try {
      await api.startContinuous();
    } catch (e) {
      console.error(e);
    }
  };

  const handlePause = async () => {
    try {
      await api.pauseContinuous();
    } catch (e) {
      console.error(e);
    }
  };

  const handleReset = async () => {
    try {
      const newState = await api.resetSimulation(42, state?.scenario?.name ?? 'normal_weekday');
      setState(newState);
      if (newState.recommendation?.route) {
        setSelectedRoute(newState.recommendation.route);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSpeedChange = async (newSpeed: number) => {
    setSpeed(newSpeed);
    try {
      await api.setSpeed(newSpeed);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectDestination = async (dest: string) => {
    try {
      const route = await api.planRoute(dest);
      setSelectedRoute(route);
    } catch (e) {
      console.error(e);
    }
  };

  const handleFollowRoute = async (dest: string) => {
    try {
      const res = await api.followRoute(dest);
      setState(res.current_state);
      if (res.current_state?.recommendation?.route) {
        setSelectedRoute(res.current_state.recommendation.route);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-cyber-bg text-slate-100 overflow-hidden font-sans">
      <Header
        state={state}
        onStep={handleStep}
        onPlay={handlePlay}
        onPause={handlePause}
        onReset={handleReset}
        onSpeedChange={handleSpeedChange}
        speed={speed}
        isConnected={isConnected}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar currentView={currentView} onViewChange={setCurrentView} />

        <main className="flex-1 flex overflow-hidden">
          {currentView === 'command-center' && (
            <CommandCenterView
              state={state}
              city={city}
              selectedRoute={selectedRoute}
              speed={speed}
              onSelectDestination={handleSelectDestination}
              onFollowRoute={handleFollowRoute}
            />
          )}

          {currentView === 'live-simulation' && (
            <LiveSimulationView
              state={state}
              city={city}
              selectedRoute={selectedRoute}
              speed={speed}
              onSelectDestination={handleSelectDestination}
              onFollowRoute={handleFollowRoute}
            />
          )}

          {currentView === 'rl-lab' && <RLTrainingLabView />}

          {currentView === 'route-optimization' && (
            <RouteOptimizationView onFollowRoute={handleFollowRoute} />
          )}

          {currentView === 'bin-monitoring' && (
            <BinMonitoringView
              bins={state?.bins ?? {}}
              onSelectDestination={handleSelectDestination}
            />
          )}

          {currentView === 'scenario-simulator' && (
            <ScenarioSimulatorView
              onScenarioApplied={() => {
                api.getSimulationState().then(setState).catch(console.error);
              }}
            />
          )}

          {currentView === 'analytics' && <AnalyticsView state={state} />}

          {currentView === 'research' && <ResearchExperimentsView />}
        </main>
      </div>
    </div>
  );
};

export default App;
