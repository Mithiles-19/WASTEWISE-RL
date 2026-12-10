import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BinInfo } from '../../types/simulation';

interface BinMarkerProps {
  bin: BinInfo;
  position: [number, number, number];
  isSelected: boolean;
  isRecommended: boolean;
  onClick: () => void;
}

export const BinMarker3D: React.FC<BinMarkerProps> = ({
  bin,
  position,
  isSelected,
  isRecommended,
  onClick,
}) => {
  const beaconRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  // Status color based on fill tier
  const getStatusColor = () => {
    if (bin.is_overflow || bin.fill_tier === 3 || bin.current_fill >= 100) return '#EF4444'; // Red
    if (bin.fill_tier === 2 || bin.current_fill >= 70) return '#F97316';                      // Orange
    if (bin.fill_tier === 1 || bin.current_fill >= 30) return '#F59E0B';                      // Yellow
    return '#10B981';                                                                         // Green
  };

  const statusColor = getStatusColor();
  const fillRatio = Math.min(1.0, bin.current_fill / bin.capacity);

  // Pulsing animation for overflow / recommendations
  useFrame((_, delta) => {
    if (beaconRef.current && (bin.is_overflow || isRecommended)) {
      beaconRef.current.rotation.y += delta * 4;
    }
    if (ringRef.current) {
      const scale = 1.0 + 0.15 * Math.sin(Date.now() * 0.005);
      ringRef.current.scale.set(scale, scale, 1);
    }
  });

  return (
    <group position={position} onClick={(e) => { e.stopPropagation(); onClick(); }}>
      {/* Ground Projection Ring */}
      <mesh ref={ringRef} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.55, 32]} />
        <meshBasicMaterial
          color={isSelected ? '#00F2FE' : isRecommended ? '#38BDF8' : statusColor}
          transparent
          opacity={isSelected ? 0.9 : 0.6}
        />
      </mesh>

      {/* Bin Outer Housing (Metallic Dumpster) */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.35, 0.7, 16]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Translucent Glass Fill Window */}
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.33, 0.33, 0.5, 16]} />
        <meshPhysicalMaterial
          color="#94A3B8"
          transmission={0.8}
          opacity={0.3}
          transparent
          roughness={0.1}
          ior={1.4}
        />
      </mesh>

      {/* Dynamic Inner Fill Level Column */}
      {fillRatio > 0.01 && (
        <mesh position={[0, 0.1 + (fillRatio * 0.45) / 2, 0]}>
          <cylinderGeometry args={[0.3, 0.3, fillRatio * 0.45, 16]} />
          <meshStandardMaterial
            color={statusColor}
            emissive={statusColor}
            emissiveIntensity={0.6}
            roughness={0.2}
          />
        </mesh>
      )}

      {/* Top Lid */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.36, 0.08, 16]} />
        <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Status Warning Beacon (Pulsing when overflow or high) */}
      {(bin.is_overflow || bin.fill_tier >= 2 || isRecommended) && (
        <mesh ref={beaconRef} position={[0, 0.88, 0]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshBasicMaterial
            color={bin.is_overflow ? '#EF4444' : isRecommended ? '#00F2FE' : '#F97316'}
          />
        </mesh>
      )}

      {/* Selection Hologram Indicator */}
      {isSelected && (
        <mesh position={[0, 1.25, 0]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.18, 0.35, 4]} />
          <meshStandardMaterial color="#00F2FE" emissive="#00F2FE" emissiveIntensity={0.9} />
        </mesh>
      )}
    </group>
  );
};
