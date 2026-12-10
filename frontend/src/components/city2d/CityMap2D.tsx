import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  CityNetwork,
  BinInfo,
  TruckInfo,
  RouteDetails,
} from '../../types/simulation';
import {
  DISTRICTS,
  AUXILIARY_BINS,
  OPEN_SPACES,
  LANDMARKS,
  WORLD_WIDTH,
  WORLD_HEIGHT,
  ORIGIN_WORLD_X,
  ORIGIN_WORLD_Y,
  SIM_SCALE,
  simToWorld,
  worldToSim,
  DistrictZone,
  AuxiliaryBin,
} from './city2dData';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Navigation,
  Compass,
  MapPin,
  Trash2,
  Clock,
  Fuel,
  Award,
  ShieldAlert,
  ArrowRight,
  Maximize2,
  Minimize2,
  Layers,
  ChevronDown,
  ChevronUp,
  X,
  Eye,
  Crosshair,
  Sparkles,
} from 'lucide-react';

interface CityMap2DProps {
  city: CityNetwork;
  bins: Record<string, BinInfo>;
  truck: TruckInfo;
  selectedRoute: RouteDetails | null;
  onSelectBin: (binId: string) => void;
  onFollowRoute?: (destination: string) => void;
  onSwitchTo3D?: () => void;
  onToggleFocus?: () => void;
  isFocused?: boolean;
}

export const CityMap2D: React.FC<CityMap2DProps> = ({
  city,
  bins,
  truck,
  selectedRoute,
  onSelectBin,
  onFollowRoute,
  onSwitchTo3D,
  onToggleFocus,
  isFocused = false,
}) => {
  // Container & Viewport refs
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 1000, height: 700 });

  // Camera Transformation: translation (x, y) and zoom scale
  const [transform, setTransform] = useState({
    x: 500 - ORIGIN_WORLD_X * 0.45,
    y: 350 - ORIGIN_WORLD_Y * 0.45,
    scale: 0.45,
  });

  // Dragging state
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const transformStartRef = useRef({ x: 0, y: 0 });

  // UI state
  const [activeDistrictId, setActiveDistrictId] = useState<string | null>(null);
  const [hoveredBin, setHoveredBin] = useState<{
    id: string;
    label: string;
    fill: number;
    tier: number;
    category: string;
    weight: number;
    wasteType: string;
    isPrimary: boolean;
  } | null>(null);
  const [isRouteCardMinimized, setIsRouteCardMinimized] = useState(false);
  const [showMinimap, setShowMinimap] = useState(true);
  const [showAuxBins, setShowAuxBins] = useState(true);
  const [showDistricts, setShowDistricts] = useState(true);
  const [mouseSimCoord, setMouseSimCoord] = useState<[number, number]>([0, 0]);

  // Animated Truck Position along route path
  const [truckAnimatedPos, setTruckAnimatedPos] = useState<[number, number]>(() => {
    const loc = truck.current_location;
    const node = city.nodes.find((n) => n.id === loc);
    return node ? simToWorld(node.x, node.y) : [ORIGIN_WORLD_X, ORIGIN_WORLD_Y];
  });
  const [truckHeadingDeg, setTruckHeadingDeg] = useState(0);

  // Resize Observer to adapt to container size
  useEffect(() => {
    if (!containerRef.current) return;
    const updateSize = () => {
      if (containerRef.current) {
        setViewportSize({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Center city initially once viewport is measured
  useEffect(() => {
    if (viewportSize.width > 0 && viewportSize.height > 0) {
      const calcScale = Math.min(
        viewportSize.width / (WORLD_WIDTH * 0.78),
        viewportSize.height / (WORLD_HEIGHT * 0.78),
        0.52
      );
      const initScale = Math.max(0.36, calcScale);
      setTransform({
        x: viewportSize.width / 2 - ORIGIN_WORLD_X * initScale,
        y: viewportSize.height / 2 - ORIGIN_WORLD_Y * initScale,
        scale: initScale,
      });
    }
  }, [viewportSize.width, viewportSize.height]);

  // Truck Animation along waypoints
  useEffect(() => {
    if (!selectedRoute || selectedRoute.waypoints.length <= 1) {
      // Truck at static node
      const node = city.nodes.find((n) => n.id === truck.current_location);
      if (node) {
        setTruckAnimatedPos(simToWorld(node.x, node.y));
      }
      return;
    }

    const worldWaypoints = selectedRoute.waypoints.map(([sx, sy]) => simToWorld(sx, sy));
    let startTime: number | null = null;
    let animId: number;
    const duration = 5000; // 5s transit animation loop for visualization

    const animate = (time: number) => {
      if (!startTime) startTime = time;
      const elapsed = time - startTime;
      const progress = (elapsed % duration) / duration; // 0..1 loop

      // Calculate total path length
      let totalDist = 0;
      const segDists: number[] = [];
      for (let i = 0; i < worldWaypoints.length - 1; i++) {
        const dx = worldWaypoints[i + 1][0] - worldWaypoints[i][0];
        const dy = worldWaypoints[i + 1][1] - worldWaypoints[i][1];
        const d = Math.sqrt(dx * dx + dy * dy);
        segDists.push(d);
        totalDist += d;
      }

      if (totalDist > 0) {
        const targetDist = progress * totalDist;
        let accum = 0;
        let curSegment = 0;

        for (let i = 0; i < segDists.length; i++) {
          if (accum + segDists[i] >= targetDist) {
            curSegment = i;
            break;
          }
          accum += segDists[i];
        }

        const segProgress = (targetDist - accum) / (segDists[curSegment] || 1);
        const p1 = worldWaypoints[curSegment];
        const p2 = worldWaypoints[curSegment + 1] || p1;

        const curX = p1[0] + (p2[0] - p1[0]) * segProgress;
        const curY = p1[1] + (p2[1] - p1[1]) * segProgress;
        setTruckAnimatedPos([curX, curY]);

        // Angle
        const angleRad = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
        setTruckHeadingDeg((angleRad * 180) / Math.PI);
      }

      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [selectedRoute, truck.current_location, city.nodes]);

  // -----------------------------------------------------------
  // Pan and Zoom Event Handlers
  // -----------------------------------------------------------
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const zoomFactor = 1 - e.deltaY * 0.0015;
      const minScale = 0.35;
      const maxScale = 2.6;

      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      setTransform((prev) => {
        const newScale = Math.min(Math.max(prev.scale * zoomFactor, minScale), maxScale);
        const scaleRatio = newScale / prev.scale;
        const newX = mouseX - (mouseX - prev.x) * scaleRatio;
        const newY = mouseY - (mouseY - prev.y) * scaleRatio;
        return { x: newX, y: newY, scale: newScale };
      });
    },
    []
  );

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Left click only
    if (e.button !== 0) return;
    isDraggingRef.current = true;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    transformStartRef.current = { x: transform.x, y: transform.y };
  }, [transform.x, transform.y]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      // Calculate world coordinates
      const worldX = (mouseX - transform.x) / transform.scale;
      const worldY = (mouseY - transform.y) / transform.scale;
      const [sx, sy] = worldToSim(worldX, worldY);
      setMouseSimCoord([Number(sx.toFixed(2)), Number(sy.toFixed(2))]);
    }

    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setTransform((prev) => ({
      ...prev,
      x: transformStartRef.current.x + dx,
      y: transformStartRef.current.y + dy,
    }));
  }, [transform.x, transform.y, transform.scale]);

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
  }, []);

  // Fly / Center to District or Coordinate
  const flyToWorldCoord = useCallback(
    (targetWorldX: number, targetWorldY: number, targetScale = 1.15) => {
      const targetX = viewportSize.width / 2 - targetWorldX * targetScale;
      const targetY = viewportSize.height / 2 - targetWorldY * targetScale;

      setTransform({
        x: targetX,
        y: targetY,
        scale: targetScale,
      });
    },
    [viewportSize.width, viewportSize.height]
  );

  const handleDistrictSelect = (district: DistrictZone) => {
    setActiveDistrictId(district.id);
    const [wx, wy] = simToWorld(district.centerSim[0], district.centerSim[1]);
    flyToWorldCoord(wx, wy, 1.1);
    if (district.primaryBinId !== 'Depot') {
      onSelectBin(district.primaryBinId);
    }
  };

  const handleResetView = () => {
    setActiveDistrictId(null);
    const calcScale = Math.min(
      viewportSize.width / (WORLD_WIDTH * 0.78),
      viewportSize.height / (WORLD_HEIGHT * 0.78),
      0.52
    );
    const fitScale = Math.max(0.36, calcScale);
    flyToWorldCoord(ORIGIN_WORLD_X, ORIGIN_WORLD_Y, fitScale);
  };

  const handleZoomIn = () => {
    setTransform((prev) => {
      const newScale = Math.min(prev.scale * 1.3, 2.6);
      const centerX = viewportSize.width / 2;
      const centerY = viewportSize.height / 2;
      return {
        scale: newScale,
        x: centerX - (centerX - prev.x) * (newScale / prev.scale),
        y: centerY - (centerY - prev.y) * (newScale / prev.scale),
      };
    });
  };

  const handleZoomOut = () => {
    setTransform((prev) => {
      const newScale = Math.max(prev.scale / 1.3, 0.35);
      const centerX = viewportSize.width / 2;
      const centerY = viewportSize.height / 2;
      return {
        scale: newScale,
        x: centerX - (centerX - prev.x) * (newScale / prev.scale),
        y: centerY - (centerY - prev.y) * (newScale / prev.scale),
      };
    });
  };

  // Zoom LOD description
  const zoomLabel = useMemo(() => {
    if (transform.scale < 0.6) return 'City Overview';
    if (transform.scale < 1.35) return 'District Level';
    return 'Street / Bin Detail';
  }, [transform.scale]);

  // Visible viewport bounding box in Minimap
  const minimapViewRect = useMemo(() => {
    const minW = 200;
    const minH = 150;
    const scaleX = minW / WORLD_WIDTH;
    const scaleY = minH / WORLD_HEIGHT;

    // Invert transform to find visible world coordinates
    const leftWorld = Math.max(0, -transform.x / transform.scale);
    const topWorld = Math.max(0, -transform.y / transform.scale);
    const rightWorld = Math.min(WORLD_WIDTH, (viewportSize.width - transform.x) / transform.scale);
    const bottomWorld = Math.min(WORLD_HEIGHT, (viewportSize.height - transform.y) / transform.scale);

    return {
      x: leftWorld * scaleX,
      y: topWorld * scaleY,
      width: Math.max(8, (rightWorld - leftWorld) * scaleX),
      height: Math.max(6, (bottomWorld - topWorld) * scaleY),
    };
  }, [transform, viewportSize]);

  const handleMinimapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const worldX = (clickX / 200) * WORLD_WIDTH;
    const worldY = (clickY / 150) * WORLD_HEIGHT;
    flyToWorldCoord(worldX, worldY, transform.scale);
  };

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative overflow-hidden bg-[#040711] select-none cursor-grab active:cursor-grabbing font-sans"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* ========================================================
          TOP HUD BAR: District Selectors & Map Mode
          ======================================================== */}
      <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between gap-3 pointer-events-none">
        {/* District Quick Jumps (Scrollable horizontal pills) */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-xl glass-panel border border-slate-700/80 shadow-glow backdrop-blur-md overflow-x-auto max-w-[calc(100vw-360px)] pointer-events-auto scrollbar-none">
          <button
            onClick={handleResetView}
            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition whitespace-nowrap ${
              !activeDistrictId
                ? 'bg-cyan-500 text-slate-950 shadow-glow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Whole City</span>
          </button>

          {DISTRICTS.map((d) => {
            const isSelected = activeDistrictId === d.id;
            return (
              <button
                key={d.id}
                onClick={() => handleDistrictSelect(d)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono transition flex items-center gap-1.5 whitespace-nowrap ${
                  isSelected
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/60 shadow-glow font-bold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full inline-block"
                  style={{ backgroundColor: d.color }}
                />
                <span>{d.name.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Top-Right Control Actions */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {onToggleFocus && (
            <button
              onClick={onToggleFocus}
              className="px-2.5 py-1.5 rounded-xl glass-panel text-slate-300 hover:text-white text-xs font-mono border border-slate-700 hover:border-cyan-500/50 shadow-glow transition flex items-center gap-1.5"
              title={isFocused ? 'Restore Panels' : 'Full Screen Map'}
            >
              {isFocused ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Restore</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Focus Map</span>
                </>
              )}
            </button>
          )}

          {onSwitchTo3D && (
            <button
              onClick={onSwitchTo3D}
              className="px-3 py-1.5 rounded-xl glass-panel text-cyan-400 hover:text-white text-xs font-mono border border-cyan-500/40 hover:border-cyan-400 shadow-glow transition flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>3D View</span>
            </button>
          )}

          <div className="px-2.5 py-1.5 rounded-xl glass-panel text-slate-300 border border-slate-800 text-[11px] font-mono flex items-center gap-1.5">
            <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              {mouseSimCoord[0] >= 0 ? `+${mouseSimCoord[0]}` : mouseSimCoord[0]}, {mouseSimCoord[1] >= 0 ? `+${mouseSimCoord[1]}` : mouseSimCoord[1]} km
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================
          FLOATING TOOLBAR: Zoom & Layer Visibility (Right)
          ======================================================== */}
      <div className="absolute top-16 right-3 z-30 flex flex-col gap-2 pointer-events-auto">
        <div className="flex flex-col rounded-xl glass-panel border border-slate-800 shadow-glow overflow-hidden">
          <button
            onClick={handleZoomIn}
            title="Zoom In"
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 transition border-b border-slate-800"
          >
            <ZoomIn className="w-4 h-4 text-cyan-400" />
          </button>
          <button
            onClick={handleZoomOut}
            title="Zoom Out"
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 transition border-b border-slate-800"
          >
            <ZoomOut className="w-4 h-4 text-cyan-400" />
          </button>
          <button
            onClick={handleResetView}
            title="Reset View"
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 transition"
          >
            <RotateCcw className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Layer Toggles */}
        <div className="flex flex-col rounded-xl glass-panel border border-slate-800 shadow-glow overflow-hidden text-xs">
          <button
            onClick={() => setShowDistricts(!showDistricts)}
            title="Toggle District Zones"
            className={`p-2 transition border-b border-slate-800 flex items-center justify-center ${
              showDistricts ? 'text-cyan-400 bg-cyan-500/10' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Layers className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowAuxBins(!showAuxBins)}
            title="Toggle Secondary Bins"
            className={`p-2 transition border-b border-slate-800 flex items-center justify-center ${
              showAuxBins ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowMinimap(!showMinimap)}
            title="Toggle Minimap"
            className={`p-2 transition flex items-center justify-center ${
              showMinimap ? 'text-cyan-400 bg-cyan-500/10' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <MapPin className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ========================================================
          INTERACTIVE MINIMAP (Bottom-Left)
          ======================================================== */}
      {showMinimap && (
        <div className="absolute bottom-3 left-3 z-30 glass-panel rounded-xl border border-slate-800 shadow-glow p-2 backdrop-blur-md pointer-events-auto">
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-800/80 text-[10px] font-mono">
            <span className="text-slate-400 uppercase tracking-widest font-semibold flex items-center gap-1">
              <Compass className="w-3 h-3 text-cyan-400" />
              Minimap
            </span>
            <span className="text-cyan-400 font-bold">{zoomLabel}</span>
          </div>

          <div className="relative w-[200px] h-[150px] bg-slate-950/80 rounded border border-slate-800/80 overflow-hidden cursor-crosshair">
            <svg
              width="200"
              height="150"
              viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
              onClick={handleMinimapClick}
              className="w-full h-full"
            >
              {/* Water Canal in Minimap */}
              <polyline
                points={OPEN_SPACES[0].pathSim
                  .map(([sx, sy]) => simToWorld(sx, sy).join(','))
                  .join(' ')}
                fill="none"
                stroke="#0284C7"
                strokeWidth="120"
                strokeLinecap="round"
                strokeOpacity="0.4"
              />

              {/* District Zone Blurs */}
              {DISTRICTS.map((d) => {
                const [cx, cy] = simToWorld(d.centerSim[0], d.centerSim[1]);
                return (
                  <circle
                    key={d.id}
                    cx={cx}
                    cy={cy}
                    r="240"
                    fill={d.color}
                    fillOpacity="0.15"
                  />
                );
              })}

              {/* Road network edges */}
              {city.edges.map((e, idx) => {
                const [p1, p2] = e.coords.map(([sx, sy]) => simToWorld(sx, sy));
                return (
                  <line
                    key={idx}
                    x1={p1[0]}
                    y1={p1[1]}
                    x2={p2[0]}
                    y2={p2[1]}
                    stroke="#334155"
                    strokeWidth="32"
                  />
                );
              })}

              {/* Primary Nodes */}
              {city.nodes.map((n) => {
                const [wx, wy] = simToWorld(n.x, n.y);
                const isDepot = n.id === 'Depot';
                return (
                  <circle
                    key={n.id}
                    cx={wx}
                    cy={wy}
                    r={isDepot ? 60 : 45}
                    fill={isDepot ? '#00F2FE' : '#F43F5E'}
                  />
                );
              })}

              {/* Truck on Minimap */}
              <circle
                cx={truckAnimatedPos[0]}
                cy={truckAnimatedPos[1]}
                r="70"
                fill="#38BDF8"
                stroke="#FFFFFF"
                strokeWidth="15"
              />
            </svg>

            {/* Viewport Boundary Rectangle */}
            <div
              className="absolute border border-cyan-400 bg-cyan-400/15 pointer-events-none rounded-sm transition-all duration-75 shadow-[0_0_8px_rgba(0,242,254,0.4)]"
              style={{
                left: `${minimapViewRect.x}px`,
                top: `${minimapViewRect.y}px`,
                width: `${minimapViewRect.width}px`,
                height: `${minimapViewRect.height}px`,
              }}
            />
          </div>
        </div>
      )}

      {/* ========================================================
          SELECTED ROUTE HUD CARD (Bottom-Right)
          ======================================================== */}
      {selectedRoute && (
        <div
          className={`absolute bottom-3 right-3 z-30 transition-all duration-200 pointer-events-auto ${
            isRouteCardMinimized
              ? 'glass-panel rounded-xl p-2 px-3 shadow-glow border border-cyan-500/40 backdrop-blur-md flex items-center gap-3'
              : 'w-80 max-w-[calc(100vw-2rem)] glass-panel rounded-xl p-3.5 shadow-glow border border-cyan-500/40 backdrop-blur-md'
          }`}
        >
          {isRouteCardMinimized ? (
            <>
              <div className="p-1 rounded bg-cyan-500/10 text-cyan-400">
                <Navigation className="w-3.5 h-3.5" />
              </div>
              <div className="text-xs font-bold text-white font-heading">
                {selectedRoute.destination.replace('_', ' ')}
              </div>
              <div className="text-xs font-mono text-slate-300">
                {selectedRoute.distance_km} km
              </div>
              {onFollowRoute && (
                <button
                  onClick={() => onFollowRoute(selectedRoute.destination)}
                  className="px-2.5 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1 shadow-glow transition"
                >
                  <span>Follow</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
              <button
                onClick={() => setIsRouteCardMinimized(false)}
                title="Expand Route Panel"
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2.5">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                    <Navigation className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[9px] tracking-widest text-cyan-400/80 font-mono uppercase font-semibold">
                      RL Route Target
                    </div>
                    <div className="text-sm font-bold text-white font-heading">
                      {selectedRoute.destination.replace('_', ' ')}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setIsRouteCardMinimized(true)}
                  title="Minimize Panel"
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-1.5 mb-2.5">
                <div className="p-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
                    <Navigation className="w-3 h-3 text-cyan-400" />
                    Distance
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-100">
                    {selectedRoute.distance_km} <span className="text-[9px] text-slate-400">km</span>
                  </div>
                </div>

                <div className="p-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
                    <Clock className="w-3 h-3 text-blue-400" />
                    Transit
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-100">
                    {selectedRoute.estimated_time_minutes} <span className="text-[9px] text-slate-400">min</span>
                  </div>
                </div>

                <div className="p-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
                    <Fuel className="w-3 h-3 text-amber-400" />
                    Est. Fuel
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-100">
                    {selectedRoute.estimated_fuel_liters} <span className="text-[9px] text-slate-400">L</span>
                  </div>
                </div>

                <div className="p-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
                    <Award className="w-3 h-3 text-emerald-400" />
                    Reward
                  </div>
                  <div className="text-xs font-mono font-bold text-emerald-400">
                    {selectedRoute.expected_reward >= 0 ? `+${selectedRoute.expected_reward}` : selectedRoute.expected_reward}
                  </div>
                </div>
              </div>

              {/* Waypoint Path sequence */}
              <div className="text-[10px] text-slate-400 mb-2.5 bg-slate-900/40 p-1.5 rounded border border-slate-800/60 font-mono">
                <span className="text-slate-500 uppercase tracking-wider text-[8px] block mb-0.5">
                  Road Path ({selectedRoute.path_nodes.length} nodes):
                </span>
                {selectedRoute.path_nodes.join(' → ')}
              </div>

              {/* Action Button */}
              {onFollowRoute && (
                <button
                  onClick={() => onFollowRoute(selectedRoute.destination)}
                  className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-glow transition active:scale-98"
                >
                  <span>Dispatch Truck Along Route</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* ========================================================
          HOVERED BIN TOOLTIP HUD
          ======================================================== */}
      {hoveredBin && (
        <div className="absolute top-16 left-3 z-30 w-64 glass-panel rounded-xl p-3 border border-slate-700/80 shadow-glow backdrop-blur-md pointer-events-none animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-800">
            <span className="text-xs font-bold text-white font-heading">
              {hoveredBin.label}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                hoveredBin.tier === 3
                  ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                  : hoveredBin.tier === 2
                  ? 'bg-orange-500/20 text-orange-400'
                  : hoveredBin.tier === 1
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-emerald-500/20 text-emerald-400'
              }`}
            >
              {hoveredBin.tier === 3 ? 'OVERFLOW' : hoveredBin.tier === 2 ? 'HIGH' : hoveredBin.tier === 1 ? 'MEDIUM' : 'LOW'}
            </span>
          </div>

          <div className="space-y-1.5 text-[11px] font-mono">
            <div className="flex justify-between text-slate-300">
              <span>Current Fill:</span>
              <span className="font-bold text-cyan-400">{hoveredBin.fill.toFixed(1)}%</span>
            </div>
            {/* Fill bar */}
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${Math.min(100, hoveredBin.fill)}%`,
                  backgroundColor:
                    hoveredBin.tier === 3
                      ? '#EF4444'
                      : hoveredBin.tier === 2
                      ? '#F97316'
                      : hoveredBin.tier === 1
                      ? '#F59E0B'
                      : '#10B981',
                }}
              />
            </div>
            <div className="flex justify-between text-slate-400 text-[10px]">
              <span>Category:</span>
              <span className="text-slate-200">{hoveredBin.category}</span>
            </div>
            <div className="flex justify-between text-slate-400 text-[10px]">
              <span>Priority Weight:</span>
              <span className="text-slate-200">p={hoveredBin.weight}</span>
            </div>
            <div className="flex justify-between text-slate-400 text-[10px]">
              <span>Waste Classification:</span>
              <span className="text-cyan-400">{hoveredBin.wasteType}</span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          LARGE VIRTUAL WORLD SVG CANVAS (World: 3400 x 2600 px)
          ======================================================== */}
      <svg
        width="100%"
        height="100%"
        className="w-full h-full block"
        style={{ touchAction: 'none' }}
      >
        <defs>
          {/* Cyberpunk Map Grid Pattern */}
          <pattern id="city-fine-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#0E1726" strokeWidth="0.8" />
          </pattern>
          <pattern id="city-major-grid" width="200" height="200" patternUnits="userSpaceOnUse">
            <rect width="200" height="200" fill="url(#city-fine-grid)" />
            <path d="M 200 0 L 0 0 0 200" fill="none" stroke="#1E293B" strokeWidth="1.2" strokeOpacity="0.7" />
          </pattern>

          {/* District Glow Filters */}
          <filter id="neon-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <filter id="route-laser" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Transformed Map Layer */}
        <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}>
          {/* 1. Base Map Grids */}
        <rect width={WORLD_WIDTH} height={WORLD_HEIGHT} fill="#060913" />
        <rect width={WORLD_WIDTH} height={WORLD_HEIGHT} fill="url(#city-major-grid)" opacity="0.85" />

        {/* Outer Metropolitan Boundary ring */}
        <rect
          x="120"
          y="100"
          width={WORLD_WIDTH - 240}
          height={WORLD_HEIGHT - 200}
          fill="none"
          stroke="#1E293B"
          strokeWidth="3"
          strokeDasharray="16 10"
          rx="32"
          opacity="0.6"
        />

        {/* 2. Intentional Open Spaces & Natural Waterways */}
        {/* Grand River Canal */}
        <polyline
          points={OPEN_SPACES[0].pathSim
            .map(([sx, sy]) => simToWorld(sx, sy).join(','))
            .join(' ')}
          fill="none"
          stroke="#0369A1"
          strokeWidth="110"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
        <polyline
          points={OPEN_SPACES[0].pathSim
            .map(([sx, sy]) => simToWorld(sx, sy).join(','))
            .join(' ')}
          fill="none"
          stroke="#0284C7"
          strokeWidth="70"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />
        <polyline
          points={OPEN_SPACES[0].pathSim
            .map(([sx, sy]) => simToWorld(sx, sy).join(','))
            .join(' ')}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="6"
          strokeDasharray="12 16"
          strokeOpacity="0.8"
        />

        {/* North Greenway Lake */}
        {(() => {
          const lakePts = OPEN_SPACES[1].pathSim.map(([sx, sy]) => simToWorld(sx, sy));
          return (
            <polygon
              points={lakePts.map((p) => p.join(',')).join(' ')}
              fill="#0369A1"
              fillOpacity="0.3"
              stroke="#0284C7"
              strokeWidth="3"
            />
          );
        })()}

        {/* Open Grounds & Natural Reserves (Polygons with subtle crosshatch) */}
        {OPEN_SPACES.slice(2).map((os) => {
          const pts = os.pathSim.map(([sx, sy]) => simToWorld(sx, sy));
          return (
            <g key={os.id}>
              <polygon
                points={pts.map((p) => p.join(',')).join(' ')}
                fill={os.type === 'reserve' ? '#14532D' : '#064E3B'}
                fillOpacity="0.14"
                stroke={os.type === 'reserve' ? '#16A34A' : '#10B981'}
                strokeWidth="1.5"
                strokeDasharray="8 6"
                strokeOpacity="0.4"
              />
              {os.labelCoordSim && (
                <text
                  x={simToWorld(os.labelCoordSim[0], os.labelCoordSim[1])[0]}
                  y={simToWorld(os.labelCoordSim[0], os.labelCoordSim[1])[1]}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="12"
                  fontFamily="Space Grotesk, sans-serif"
                  fontWeight="bold"
                  letterSpacing="2"
                  opacity="0.7"
                >
                  {os.name.toUpperCase()}
                </text>
              )}
            </g>
          );
        })}

        {/* 3. District Zone Boundaries & Backdrops */}
        {showDistricts &&
          DISTRICTS.map((d) => {
            const polyPoints = d.zonePolygonSim.map(([sx, sy]) => simToWorld(sx, sy));
            const [cx, cy] = simToWorld(d.centerSim[0], d.centerSim[1]);
            const isHovered = activeDistrictId === d.id;

            return (
              <g key={d.id} className="transition-opacity duration-300">
                {/* Zone Area Fill */}
                <polygon
                  points={polyPoints.map((p) => p.join(',')).join(' ')}
                  fill={d.color}
                  fillOpacity={isHovered ? 0.12 : 0.06}
                  stroke={d.color}
                  strokeWidth={isHovered ? 2.5 : 1.2}
                  strokeDasharray="10 6"
                  strokeOpacity={isHovered ? 0.8 : 0.35}
                />

                {/* District Zone Title Tag */}
                <g transform={`translate(${cx}, ${cy - 120})`}>
                  <rect
                    x="-90"
                    y="-16"
                    width="180"
                    height="24"
                    rx="6"
                    fill="#0F172A"
                    fillOpacity="0.85"
                    stroke={d.color}
                    strokeWidth="1"
                    strokeOpacity="0.5"
                  />
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fill={d.color}
                    fontSize="11"
                    fontFamily="Space Grotesk, sans-serif"
                    fontWeight="bold"
                    letterSpacing="1"
                  >
                    {d.name.toUpperCase()}
                  </text>
                </g>
              </g>
            );
          })}

        {/* 4. Connected Road Network (Dual-Layer: Roadbed + Lane Markings) */}
        {city.edges.map((e, idx) => {
          const [p1, p2] = e.coords.map(([sx, sy]) => simToWorld(sx, sy));
          return (
            <g key={idx}>
              {/* Outer Road Bed */}
              <line
                x1={p1[0]}
                y1={p1[1]}
                x2={p2[0]}
                y2={p2[1]}
                stroke="#0B1320"
                strokeWidth="24"
                strokeLinecap="round"
              />
              {/* Asphalt Layer */}
              <line
                x1={p1[0]}
                y1={p1[1]}
                x2={p2[0]}
                y2={p2[1]}
                stroke="#162338"
                strokeWidth="18"
                strokeLinecap="round"
              />
              {/* Glowing Shoulder lines */}
              <line
                x1={p1[0]}
                y1={p1[1]}
                x2={p2[0]}
                y2={p2[1]}
                stroke="#00F2FE"
                strokeWidth="1"
                strokeOpacity="0.3"
              />
              {/* Dashed Center Dividers */}
              <line
                x1={p1[0]}
                y1={p1[1]}
                x2={p2[0]}
                y2={p2[1]}
                stroke="#475569"
                strokeWidth="1.8"
                strokeDasharray="10 8"
              />
            </g>
          );
        })}

        {/* 5. Highlighted Active RL Route Trajectory */}
        {selectedRoute && selectedRoute.waypoints.length > 1 && (
          <g filter="url(#route-laser)">
            {/* Outer Cyan Halo Ribbon */}
            <polyline
              points={selectedRoute.waypoints
                .map(([sx, sy]) => simToWorld(sx, sy).join(','))
                .join(' ')}
              fill="none"
              stroke="#00F2FE"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.4"
            />
            {/* Core White Laser Path */}
            <polyline
              points={selectedRoute.waypoints
                .map(([sx, sy]) => simToWorld(sx, sy).join(','))
                .join(' ')}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Animated Flow Dashes */}
            <polyline
              points={selectedRoute.waypoints
                .map(([sx, sy]) => simToWorld(sx, sy).join(','))
                .join(' ')}
              fill="none"
              stroke="#00F2FE"
              strokeWidth="3"
              strokeDasharray="14 10"
              strokeLinecap="round"
              className="animate-pulse"
            />
          </g>
        )}

        {/* 6. Architectural Landmarks / Footprints */}
        {LANDMARKS.map((lm) => {
          const [wx, wy] = simToWorld(lm.simCoord[0], lm.simCoord[1]);
          const [w, h] = lm.size;
          return (
            <g key={lm.id} transform={`translate(${wx - w / 2}, ${wy - h / 2})`}>
              <rect
                width={w}
                height={h}
                rx="8"
                fill="#0F172A"
                fillOpacity="0.75"
                stroke="#334155"
                strokeWidth="1.5"
              />
              <rect
                x="4"
                y="4"
                width={w - 8}
                height={h - 8}
                rx="6"
                fill="none"
                stroke="#1E293B"
                strokeWidth="1"
              />
              <text
                x={w / 2}
                y={h + 16}
                textAnchor="middle"
                fill="#64748B"
                fontSize="10"
                fontFamily="Space Grotesk, sans-serif"
                fontWeight="500"
              >
                {lm.name}
              </text>
            </g>
          );
        })}

        {/* 7. Secondary Auxiliary Bins (District sub-points) */}
        {showAuxBins &&
          AUXILIARY_BINS.map((aux) => {
            const [wx, wy] = simToWorld(aux.simCoord[0], aux.simCoord[1]);
            const district = DISTRICTS.find((d) => d.id === aux.districtId);
            const primaryBin = district ? bins[district.primaryBinId] : null;
            const primaryFill = primaryBin?.current_fill ?? 25;
            const calculatedFill = Math.min(100, primaryFill * aux.relativeFillRatio);

            const statusColor =
              calculatedFill >= 95
                ? '#EF4444'
                : calculatedFill >= 70
                ? '#F97316'
                : calculatedFill >= 30
                ? '#F59E0B'
                : '#10B981';

            return (
              <g
                key={aux.id}
                transform={`translate(${wx}, ${wy})`}
                className="cursor-pointer group"
                onClick={() => {
                  if (district && district.primaryBinId !== 'Depot') {
                    onSelectBin(district.primaryBinId);
                  }
                }}
                onMouseEnter={() =>
                  setHoveredBin({
                    id: aux.id,
                    label: aux.label,
                    fill: calculatedFill,
                    tier: calculatedFill >= 95 ? 3 : calculatedFill >= 70 ? 2 : calculatedFill >= 30 ? 1 : 0,
                    category: district?.category ?? 'District',
                    weight: primaryBin?.priority_weight ?? 1.0,
                    wasteType: aux.wasteType,
                    isPrimary: false,
                  })
                }
                onMouseLeave={() => setHoveredBin(null)}
              >
                {/* Secondary Bin Ring */}
                <circle
                  r="14"
                  fill="#0B1320"
                  stroke={statusColor}
                  strokeWidth="2"
                  className="transition group-hover:scale-125"
                />
                <circle r="7" fill={statusColor} />

                {/* Sub-label visible at closer zoom */}
                {transform.scale > 0.9 && (
                  <text
                    y="24"
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {aux.label.split(' ')[0]} ({calculatedFill.toFixed(0)}%)
                  </text>
                )}
              </g>
            );
          })}

        {/* 8. Primary Municipal Bins & Central Depot Nodes */}
        {city.nodes.map((node) => {
          const [wx, wy] = simToWorld(node.x, node.y);
          const isDepot = node.id === 'Depot';
          const bin = bins[node.id];
          const isSelected = selectedRoute?.destination === node.id;
          const isTargeted = selectedRoute?.destination === node.id;

          let statusColor = '#00F2FE';
          if (!isDepot && bin) {
            statusColor =
              bin.is_overflow || bin.fill_tier === 3 || bin.current_fill >= 100
                ? '#EF4444'
                : bin.fill_tier === 2
                ? '#F97316'
                : bin.fill_tier === 1
                ? '#F59E0B'
                : '#10B981';
          }

          return (
            <g
              key={node.id}
              transform={`translate(${wx}, ${wy})`}
              className="cursor-pointer group"
              onClick={() => onSelectBin(node.id)}
              onMouseEnter={() => {
                if (bin) {
                  setHoveredBin({
                    id: bin.bin_id,
                    label: node.label,
                    fill: bin.current_fill,
                    tier: bin.fill_tier,
                    category: bin.priority_category,
                    weight: bin.priority_weight,
                    wasteType: 'Primary Municipal Stream',
                    isPrimary: true,
                  });
                }
              }}
              onMouseLeave={() => setHoveredBin(null)}
            >
              {/* Outer Pulsing Halo when selected or overflow */}
              {(isSelected || (!isDepot && bin?.is_overflow)) && (
                <circle
                  r={isDepot ? 42 : 36}
                  fill="none"
                  stroke={statusColor}
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                  className="animate-spin"
                  style={{ animationDuration: '6s' }}
                />
              )}

              {/* Base Platform Circle */}
              <circle
                r={isDepot ? 32 : 26}
                fill="#0F172A"
                stroke={statusColor}
                strokeWidth={isSelected ? 4 : 2.5}
                filter="url(#neon-glow)"
              />

              {/* Node Icon / Center Dot */}
              <circle
                r={isDepot ? 18 : 14}
                fill={statusColor}
                className="transition group-hover:scale-110"
              />

              {/* Node Main Title */}
              <text
                y={isDepot ? -42 : -34}
                textAnchor="middle"
                fill="#F8FAFC"
                fontSize={isDepot ? '14' : '12'}
                fontFamily="Space Grotesk, sans-serif"
                fontWeight="bold"
                className="filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
              >
                {node.id.replace('_', ' ')}
              </text>

              {/* Fill Percent Badge */}
              {!isDepot && bin && (
                <g transform="translate(0, 42)">
                  <rect
                    x="-24"
                    y="-12"
                    width="48"
                    height="18"
                    rx="4"
                    fill="#020617"
                    stroke={statusColor}
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="1"
                    textAnchor="middle"
                    fill={statusColor}
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="bold"
                  >
                    {bin.current_fill.toFixed(0)}%
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* 9. Animated Autonomous Truck Representation */}
        <g
          transform={`translate(${truckAnimatedPos[0]}, ${truckAnimatedPos[1]}) rotate(${truckHeadingDeg})`}
          className="pointer-events-none"
        >
          {/* Radar wave ping beneath truck */}
          <circle
            r="35"
            fill="none"
            stroke="#00F2FE"
            strokeWidth="1.5"
            className="animate-ping"
            opacity="0.3"
          />

          {/* Headlight Beams */}
          <polygon
            points="14,-8 60,-22 60,22 14,8"
            fill="#38BDF8"
            fillOpacity="0.15"
          />

          {/* Truck Chassis Body */}
          <rect
            x="-20"
            y="-12"
            width="40"
            height="24"
            rx="5"
            fill="#0F172A"
            stroke="#00F2FE"
            strokeWidth="2"
            filter="url(#neon-glow)"
          />

          {/* Truck Cabin */}
          <rect
            x="6"
            y="-10"
            width="12"
            height="20"
            rx="3"
            fill="#0284C7"
          />

          {/* Waste Compactor Bed */}
          <rect
            x="-18"
            y="-9"
            width="22"
            height="18"
            rx="2"
            fill="#1E293B"
            stroke="#00F2FE"
            strokeWidth="1"
          />

          {/* Flashing Amber Beacon */}
          <circle
            cx="0"
            cy="0"
            r="3.5"
            fill="#F59E0B"
            className="animate-pulse"
          />
        </g>
        </g>
      </svg>
    </div>
  );
};
