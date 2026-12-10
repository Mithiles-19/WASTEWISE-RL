import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import { CityNetwork, BinInfo, TruckInfo, RouteDetails } from '../../types/simulation';
import { RoadNetwork3D } from './RoadNetwork3D';
import { Building3D } from './Building3D';
import { BinMarker3D } from './BinMarker3D';
import { GarbageTruck3D } from './GarbageTruck3D';
import { RoutePath3D } from './RoutePath3D';
import { RouteInfoPanel } from './RouteInfoPanel';
import { CityCanvasFallback } from './CityCanvasFallback';
import { Eye, Layers, Maximize2 } from 'lucide-react';

interface CityCanvasProps {
  city: CityNetwork | null;
  bins: Record<string, BinInfo>;
  truck: TruckInfo;
  selectedRoute: RouteDetails | null;
  recommendedDestination?: string;
  speed: number;
  onSelectDestination: (dest: string) => void;
  onFollowRoute: (dest: string) => void;
  onToggleFocus?: () => void;
  isFocused?: boolean;
}

export const CityCanvas: React.FC<CityCanvasProps> = ({
  city,
  bins,
  truck,
  selectedRoute,
  recommendedDestination,
  speed,
  onSelectDestination,
  onFollowRoute,
  onToggleFocus,
  isFocused,
}) => {
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('2d');
  const [showRoads, setShowRoads] = useState(true);

  if (!city) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-cyber-bg text-cyan-400 font-mono text-sm">
        Initializing Smart City Digital Twin...
      </div>
    );
  }

  // 2D Explorable Navigation Map view toggle
  if (viewMode === '2d') {
    return (
      <div className="w-full h-full relative">
        <CityCanvasFallback
          city={city}
          bins={bins}
          truck={truck}
          selectedRoute={selectedRoute}
          onSelectBin={onSelectDestination}
          onFollowRoute={onFollowRoute}
          onSwitchTo3D={() => setViewMode('3d')}
          onToggleFocus={onToggleFocus}
          isFocused={isFocused}
        />
      </div>
    );
  }

  return (
    <div className="w-full h-full relative overflow-hidden bg-cyber-bg select-none">
      {/* Top Floating Controls */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <button
          onClick={() => setShowRoads(!showRoads)}
          className="px-2.5 py-1.5 rounded-lg glass-panel text-slate-300 hover:text-white text-xs font-mono border border-slate-700/80 hover:border-cyan-500/50 transition flex items-center gap-1.5"
        >
          <Eye className="w-3.5 h-3.5 text-cyan-400" />
          {showRoads ? 'Hide Roads' : 'Show Roads'}
        </button>
        <button
          onClick={() => setViewMode('2d')}
          className="px-2.5 py-1.5 rounded-lg glass-panel text-slate-300 hover:text-white text-xs font-mono border border-slate-700/80 hover:border-cyan-500/50 transition flex items-center gap-1.5"
        >
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          Explorable 2D Map
        </button>
      </div>

      {/* Selected Route Info Panel */}
      <RouteInfoPanel
        route={selectedRoute}
        onFollowRoute={onFollowRoute}
      />

      {/* 3D Scene */}
      <Canvas
        camera={{ position: [14, 25, 25], fov: 46 }}
        shadows
        gl={{ antialias: true, alpha: false }}
        className="w-full h-full"
      >
        <color attach="background" args={['#060913']} />
        <fog attach="fog" args={['#060913', 38, 90]} />

        {/* Ambient & Scene Lights */}
        <ambientLight intensity={0.65} />
        <directionalLight
          position={[20, 30, 15]}
          intensity={1.3}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-20}
          shadow-camera-right={20}
          shadow-camera-top={20}
          shadow-camera-bottom={-20}
        />
        <pointLight position={[0, 6, 0]} intensity={1.8} color="#00F2FE" distance={25} />

        {/* Isometric Grid Floor */}
        <Grid
          args={[60, 60]}
          cellSize={1}
          cellThickness={0.6}
          cellColor="#0F172A"
          sectionSize={5}
          sectionThickness={1.2}
          sectionColor="#1E293B"
          fadeDistance={45}
          fadeStrength={1.5}
        />

        <Suspense fallback={null}>
          {/* Road Network */}
          {showRoads && <RoadNetwork3D edges={city.edges} />}

          {/* Active Highlighted Route Path */}
          {selectedRoute && selectedRoute.waypoints.length > 1 && (
            <RoutePath3D waypoints={selectedRoute.waypoints} color="#00F2FE" />
          )}

          {/* Buildings */}
          {city.nodes.map((node) => (
            <Building3D
              key={node.id}
              id={node.id}
              type={node.building_type}
              position={[node.x, 0, node.y]}
              color={node.color}
              size={node.size}
              label={node.label}
            />
          ))}

          {/* Waste Bins */}
          {city.nodes
            .filter((n) => n.id !== 'Depot' && bins[n.id])
            .map((node) => (
              <BinMarker3D
                key={node.id}
                bin={bins[node.id]}
                position={[node.x + 0.8, 0, node.y + 0.8]}
                isSelected={selectedRoute?.destination === node.id}
                isRecommended={recommendedDestination === node.id}
                onClick={() => onSelectDestination(node.id)}
              />
            ))}

          {/* Animated Garbage Collection Truck */}
          <GarbageTruck3D
            currentLocationKey={truck.current_location}
            waypoints={selectedRoute ? selectedRoute.waypoints : []}
            isMoving={false}
            speed={speed}
          />
        </Suspense>

        {/* Camera Orbit Controls */}
        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          maxPolarAngle={Math.PI / 2.1}
          minDistance={5}
          maxDistance={70}
          target={[0.5, 0, 0.5]}
        />
      </Canvas>
    </div>
  );
};
