import React, { useMemo } from 'react';
import * as THREE from 'three';

interface RoutePathProps {
  waypoints: [number, number][]; // [[x, y], [x, y], ...]
  color?: string;
  isHistorical?: boolean;
}

export const RoutePath3D: React.FC<RoutePathProps> = ({
  waypoints,
  color = '#00F2FE',
  isHistorical = false,
}) => {
  const linePoints = useMemo(() => {
    if (!waypoints || waypoints.length < 2) return [];
    return waypoints.map(([x, y]) => new THREE.Vector3(x, 0.08, y));
  }, [waypoints]);

  const curve = useMemo(() => {
    if (linePoints.length < 2) return null;
    return new THREE.CatmullRomCurve3(linePoints, false, 'catmullrom', 0.1);
  }, [linePoints]);

  if (!curve) return null;

  return (
    <group>
      {/* 3D Glowing Road Route Ribbon */}
      <mesh>
        <tubeGeometry args={[curve, 64, isHistorical ? 0.04 : 0.07, 8, false]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isHistorical ? 0.3 : 0.9}
          roughness={0.2}
          transparent
          opacity={isHistorical ? 0.4 : 0.85}
        />
      </mesh>

      {/* Waypoint Nodes Markers */}
      {linePoints.map((pt, i) => (
        <mesh key={i} position={pt}>
          <cylinderGeometry args={[0.12, 0.12, 0.08, 12]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
};
