import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface GarbageTruckProps {
  currentLocationKey: string;
  waypoints: [number, number][]; // Road waypoints to destination
  isMoving: boolean;
  speed: number;
  onArrival?: () => void;
}

export const GarbageTruck3D: React.FC<GarbageTruckProps> = ({
  currentLocationKey,
  waypoints,
  isMoving,
  speed,
  onArrival,
}) => {
  const truckRef = useRef<THREE.Group>(null);
  const containerRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  // Position state: 3D vector [x, y, z]
  const currentPos = useRef(new THREE.Vector3(0, 0.15, 0));
  const targetIndex = useRef(0);
  const [isCollecting, setIsCollecting] = useState(false);

  // Update waypoints on destination change
  useEffect(() => {
    if (waypoints && waypoints.length > 0) {
      targetIndex.current = 0;
    }
  }, [waypoints]);

  useFrame((_, delta) => {
    if (!truckRef.current) return;

    // Beacon rotation
    if (beaconRef.current) {
      beaconRef.current.rotation.y += delta * 6;
    }

    // Waypoint movement interpolation
    if (waypoints && waypoints.length > 0 && targetIndex.current < waypoints.length) {
      const targetPoint = waypoints[targetIndex.current];
      const targetVec = new THREE.Vector3(targetPoint[0], 0.15, targetPoint[1]);

      const dist = currentPos.current.distanceTo(targetVec);
      const moveStep = delta * (3.5 * speed);

      if (dist < 0.15) {
        // Reached current waypoint
        currentPos.current.copy(targetVec);
        targetIndex.current += 1;

        if (targetIndex.current >= waypoints.length) {
          // Reached final destination! Trigger compaction animation
          setIsCollecting(true);
          setTimeout(() => {
            setIsCollecting(false);
            if (onArrival) onArrival();
          }, 1200);
        }
      } else {
        // Move toward waypoint
        const dir = new THREE.Vector3().subVectors(targetVec, currentPos.current).normalize();
        currentPos.current.add(dir.multiplyScalar(Math.min(moveStep, dist)));

        // Rotate smoothly toward travel direction
        const angle = Math.atan2(dir.x, dir.z);
        truckRef.current.rotation.y = THREE.MathUtils.lerp(
          truckRef.current.rotation.y,
          angle,
          delta * 8
        );
      }
    }

    truckRef.current.position.copy(currentPos.current);

    // Compactor lifting animation during collection
    if (containerRef.current) {
      const targetTilt = isCollecting ? -0.35 : 0.0;
      containerRef.current.rotation.x = THREE.MathUtils.lerp(
        containerRef.current.rotation.x,
        targetTilt,
        delta * 6
      );
    }
  });

  return (
    <group ref={truckRef}>
      {/* Truck Chassis / Base */}
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[0.7, 0.15, 1.8]} />
        <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.4} />
      </mesh>

      {/* Front Cab */}
      <mesh position={[0, 0.45, 0.55]} castShadow>
        <boxGeometry args={[0.68, 0.45, 0.65]} />
        <meshStandardMaterial color="#0284C7" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Windshield */}
      <mesh position={[0, 0.52, 0.88]}>
        <boxGeometry args={[0.62, 0.22, 0.05]} />
        <meshPhysicalMaterial
          color="#38BDF8"
          transmission={0.7}
          roughness={0.1}
          metalness={0.2}
          transparent
          opacity={0.8}
        />
      </mesh>

      {/* Headlights */}
      {[-0.25, 0.25].map((x, i) => (
        <mesh key={i} position={[x, 0.35, 0.9]}>
          <boxGeometry args={[0.1, 0.08, 0.03]} />
          <meshBasicMaterial color="#FEF08A" />
        </mesh>
      ))}

      {/* Rear Compactor Container (Animated tilt on collection) */}
      <group ref={containerRef} position={[0, 0.3, -0.1]}>
        <mesh position={[0, 0.35, -0.35]} castShadow>
          <boxGeometry args={[0.76, 0.7, 1.1]} />
          <meshStandardMaterial color="#0369A1" metalness={0.5} roughness={0.3} />
        </mesh>
        {/* Compactor rear hopper */}
        <mesh position={[0, 0.25, -0.92]} castShadow>
          <boxGeometry args={[0.72, 0.5, 0.15]} />
          <meshStandardMaterial color="#0F172A" roughness={0.8} />
        </mesh>
        {/* Safety hazard chevrons */}
        <mesh position={[0, 0.4, -0.99]}>
          <planeGeometry args={[0.6, 0.15]} />
          <meshStandardMaterial color="#EAB308" roughness={0.4} />
        </mesh>
      </group>

      {/* Wheels (6 Heavy Duty Rubber Tires) */}
      {[
        [-0.38, 0.12, 0.55],
        [0.38, 0.12, 0.55],
        [-0.38, 0.12, -0.2],
        [0.38, 0.12, -0.2],
        [-0.38, 0.12, -0.65],
        [0.38, 0.12, -0.65],
      ].map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.16, 0.16, 0.12, 16]} />
            <meshStandardMaterial color="#0F172A" roughness={0.9} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.08, 0.08, 0.13, 12]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Flashing Amber Hazard Beacon */}
      <mesh ref={beaconRef} position={[0, 0.72, 0.55]}>
        <cylinderGeometry args={[0.07, 0.07, 0.1, 12]} />
        <meshBasicMaterial color={isCollecting ? '#10B981' : '#F59E0B'} />
      </mesh>
    </group>
  );
};
