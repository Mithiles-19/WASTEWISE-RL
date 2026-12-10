import React from 'react';
import * as THREE from 'three';

interface BuildingProps {
  id: string;
  type: string;
  position: [number, number, number];
  color: string;
  size: [number, number, number];
  label: string;
}

export const Building3D: React.FC<BuildingProps> = ({ id, type, position, color, size }) => {
  const [w, h, d] = size;

  if (id === 'Depot') {
    // Industrial Logistics Warehouse with garage bays
    return (
      <group position={position}>
        {/* Main warehouse hall */}
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.4} />
        </mesh>
        {/* Slanted corrugated roof */}
        <mesh position={[0, h + 0.3, 0]} rotation={[0, 0, 0]}>
          <coneGeometry args={[w * 0.75, 0.6, 4]} />
          <meshStandardMaterial color="#0F172A" roughness={0.4} />
        </mesh>
        {/* Roll-up garage door 1 */}
        <mesh position={[-0.5, 0.5, d / 2 + 0.02]}>
          <planeGeometry args={[0.8, 1.0]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
        {/* Roll-up garage door 2 */}
        <mesh position={[0.5, 0.5, d / 2 + 0.02]}>
          <planeGeometry args={[0.8, 1.0]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
        {/* Antenna / communication tower */}
        <mesh position={[w / 2 - 0.2, h + 0.7, -d / 2 + 0.2]}>
          <cylinderGeometry args={[0.03, 0.05, 1.4, 8]} />
          <meshStandardMaterial color="#00F2FE" emissive="#00F2FE" emissiveIntensity={0.6} />
        </mesh>
      </group>
    );
  }

  if (type === 'healthcare' || id === 'Bin_C') {
    // Hospital with medical cross & rooftop helipad
    return (
      <group position={position}>
        {/* Central main tower */}
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.7, h, d * 0.7]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} metalness={0.2} />
        </mesh>
        {/* West wing */}
        <mesh position={[-w * 0.4, (h * 0.7) / 2, 0]} castShadow>
          <boxGeometry args={[w * 0.4, h * 0.7, d * 0.6]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.4} />
        </mesh>
        {/* East wing */}
        <mesh position={[w * 0.4, (h * 0.7) / 2, 0]} castShadow>
          <boxGeometry args={[w * 0.4, h * 0.7, d * 0.6]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.4} />
        </mesh>
        {/* Red Medical Cross on facade */}
        <group position={[0, h * 0.7, d * 0.35 + 0.02]}>
          <mesh>
            <boxGeometry args={[0.2, 0.6, 0.02]} />
            <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.8} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.6, 0.2, 0.02]} />
            <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.8} />
          </mesh>
        </group>
        {/* Rooftop Helipad */}
        <mesh position={[0, h + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.6, 16]} />
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </mesh>
        <mesh position={[0, h + 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.45, 0.5, 16]} />
          <meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={0.6} />
        </mesh>
      </group>
    );
  }

  if (type === 'commercial' || id === 'Bin_B') {
    // Shopping District Commercial Complex
    return (
      <group position={position}>
        {/* Base mall complex */}
        <mesh position={[0, h * 0.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h * 0.8, d]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} metalness={0.5} />
        </mesh>
        {/* Glass atrium canopy */}
        <mesh position={[0, h * 0.8 + 0.2, 0]} rotation={[0, Math.PI / 4, 0]}>
          <octahedronGeometry args={[w * 0.45, 0]} />
          <meshStandardMaterial
            color="#00F2FE"
            emissive="#00F2FE"
            emissiveIntensity={0.3}
            transparent
            opacity={0.7}
            roughness={0.1}
          />
        </mesh>
        {/* Neon commercial sign */}
        <mesh position={[0, h * 0.6, d / 2 + 0.02]}>
          <boxGeometry args={[w * 0.8, 0.3, 0.05]} />
          <meshStandardMaterial color="#F97316" emissive="#F97316" emissiveIntensity={0.8} />
        </mesh>
      </group>
    );
  }

  if (type === 'educational' || id === 'Bin_D') {
    // School Campus with Academic Hall & Clock Tower
    return (
      <group position={position}>
        {/* Academic Hall */}
        <mesh position={[0, h * 0.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h * 0.8, d * 0.7]} />
          <meshStandardMaterial color="#78350F" roughness={0.7} />
        </mesh>
        {/* Clock tower */}
        <mesh position={[-w * 0.35, h * 0.8, 0]} castShadow>
          <boxGeometry args={[0.5, h * 0.8, 0.5]} />
          <meshStandardMaterial color="#92400E" roughness={0.6} />
        </mesh>
        {/* Tower roof */}
        <mesh position={[-w * 0.35, h * 1.3, 0]}>
          <coneGeometry args={[0.4, 0.6, 4]} />
          <meshStandardMaterial color="#1E3A8A" />
        </mesh>
        {/* Athletic track / sports pitch */}
        <mesh position={[0, 0.02, d * 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w * 0.9, d * 0.5]} />
          <meshStandardMaterial color="#15803D" roughness={0.9} />
        </mesh>
      </group>
    );
  }

  if (type === 'recreational' || id === 'Bin_E') {
    // Public Park with Green Terrain, Lake & Procedural Trees
    return (
      <group position={position}>
        {/* Park green elevation */}
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <cylinderGeometry args={[w * 0.6, w * 0.65, 0.16, 24]} />
          <meshStandardMaterial color="#166534" roughness={0.8} />
        </mesh>
        {/* Small decorative pond */}
        <mesh position={[0.2, 0.17, 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.4, 16]} />
          <meshStandardMaterial
            color="#0284C7"
            emissive="#0284C7"
            emissiveIntensity={0.2}
            roughness={0.1}
          />
        </mesh>
        {/* Low-poly procedural trees */}
        {[
          [-0.5, -0.4],
          [-0.6, 0.3],
          [0.6, -0.3],
          [0.5, 0.5],
          [-0.1, 0.6],
        ].map(([tx, tz], i) => (
          <group key={i} position={[tx, 0.16, tz]}>
            {/* Trunk */}
            <mesh position={[0, 0.25, 0]}>
              <cylinderGeometry args={[0.05, 0.07, 0.5, 6]} />
              <meshStandardMaterial color="#5C3D2E" roughness={0.9} />
            </mesh>
            {/* Foliage */}
            <mesh position={[0, 0.65, 0]} castShadow>
              <dodecahedronGeometry args={[0.3, 0]} />
              <meshStandardMaterial color="#22C55E" roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (type === 'industrial' || id === 'Bin_F') {
    // Industrial Harbor & Manufacturing Hub with shipping containers and smokestacks
    return (
      <group position={position}>
        {/* Main industrial hall */}
        <mesh position={[0, h * 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.8, h * 0.9, d * 0.6]} />
          <meshStandardMaterial color="#475569" roughness={0.7} metalness={0.3} />
        </mesh>
        {/* Twin factory smokestacks */}
        <mesh position={[-w * 0.28, h * 0.9 + 0.5, -d * 0.15]} castShadow>
          <cylinderGeometry args={[0.15, 0.2, 1.2, 12]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
        <mesh position={[-w * 0.1, h * 0.9 + 0.6, -d * 0.15]} castShadow>
          <cylinderGeometry args={[0.15, 0.2, 1.4, 12]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
        {/* Industrial orange warning stripes / crane arm */}
        <mesh position={[w * 0.25, h * 0.9 + 0.3, 0]} rotation={[0, 0, -Math.PI / 6]}>
          <boxGeometry args={[0.15, 1.2, 0.15]} />
          <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.5} />
        </mesh>
        {/* Shipping cargo containers stacked on dock */}
        <mesh position={[w * 0.25, 0.25, d * 0.35]} castShadow>
          <boxGeometry args={[0.8, 0.5, 0.45]} />
          <meshStandardMaterial color="#EA580C" roughness={0.6} />
        </mesh>
        <mesh position={[w * 0.22, 0.7, d * 0.35]} castShadow>
          <boxGeometry args={[0.75, 0.45, 0.45]} />
          <meshStandardMaterial color="#0284C7" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  if (type === 'financial' || id === 'Bin_G') {
    // Financial District Glass Tower with illuminated spire
    return (
      <group position={position}>
        {/* Primary Glass Skyscraper Tower */}
        <mesh position={[0, h * 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.65, h, d * 0.65]} />
          <meshStandardMaterial
            color="#0E7490"
            roughness={0.15}
            metalness={0.85}
            envMapIntensity={1.2}
          />
        </mesh>
        {/* Secondary setbacks tower */}
        <mesh position={[0, h * 0.85, 0]} castShadow>
          <boxGeometry args={[w * 0.45, h * 0.3, d * 0.45]} />
          <meshStandardMaterial color="#0891B2" roughness={0.2} metalness={0.9} />
        </mesh>
        {/* Illuminated Neon Spire */}
        <mesh position={[0, h + 0.8, 0]}>
          <cylinderGeometry args={[0.02, 0.08, 1.6, 8]} />
          <meshStandardMaterial color="#00F2FE" emissive="#00F2FE" emissiveIntensity={1.0} />
        </mesh>
        {/* Architectural Crown beacon */}
        <mesh position={[0, h + 0.02, 0]}>
          <ringGeometry args={[0.2, 0.35, 8]} />
          <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.8} />
        </mesh>
      </group>
    );
  }

  if (type === 'tech' || id === 'Bin_H') {
    // Tech Innovation Hub with geodesic dome and research pods
    return (
      <group position={position}>
        {/* Central Innovation Research Dome */}
        <mesh position={[0, h * 0.35, 0]} castShadow receiveShadow>
          <sphereGeometry args={[w * 0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial
            color="#8B5CF6"
            emissive="#8B5CF6"
            emissiveIntensity={0.4}
            roughness={0.2}
            metalness={0.7}
          />
        </mesh>
        {/* Hexagonal Base Lab Structure */}
        <mesh position={[0, (h * 0.3) / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[w * 0.55, w * 0.6, h * 0.3, 6]} />
          <meshStandardMaterial color="#1E1B4B" roughness={0.4} metalness={0.6} />
        </mesh>
        {/* Futuristic Communications Radar Dish */}
        <mesh position={[w * 0.3, h * 0.4 + 0.3, -d * 0.2]} rotation={[Math.PI / 4, 0, 0]}>
          <coneGeometry args={[0.25, 0.15, 12, 1, true]} />
          <meshStandardMaterial color="#C4B5FD" emissive="#A78BFA" emissiveIntensity={0.6} />
        </mesh>
      </group>
    );
  }

  // Default: Residential Modern Towers (Bin_A)
  return (
    <group position={position}>
      {/* Tower A */}
      <mesh position={[-0.35, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.5, h, d * 0.7]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.3} />
      </mesh>
      {/* Tower B */}
      <mesh position={[0.4, (h * 0.75) / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.45, h * 0.75, d * 0.6]} />
        <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.3} />
      </mesh>
      {/* Illuminated apartment windows */}
      {[-0.35, 0.4].map((tx, ti) =>
        [0.4, 0.8, 1.2].map((ty, yi) => (
          <mesh key={`${ti}-${yi}`} position={[tx, ty, d * 0.35 + 0.02]}>
            <planeGeometry args={[0.25, 0.15]} />
            <meshStandardMaterial color="#FEF08A" emissive="#FEF08A" emissiveIntensity={0.6} />
          </mesh>
        ))
      )}
    </group>
  );
};
