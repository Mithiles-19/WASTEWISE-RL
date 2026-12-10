import React from 'react';
import * as THREE from 'three';
import { EdgeMeta } from '../../types/simulation';

interface RoadNetworkProps {
  edges: EdgeMeta[];
}

export const RoadNetwork3D: React.FC<RoadNetworkProps> = ({ edges }) => {
  return (
    <group>
      {edges.map((edge, idx) => {
        const [[x1, y1], [x2, y2]] = edge.coords;
        const p1 = new THREE.Vector3(x1, 0.02, y1);
        const p2 = new THREE.Vector3(x2, 0.02, y2);

        const dist = p1.distanceTo(p2);
        const midPoint = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
        const angle = Math.atan2(p2.x - p1.x, p2.z - p1.z);

        const roadWidth = 0.6;

        return (
          <group key={`${edge.source}-${edge.target}-${idx}`} position={midPoint} rotation={[0, angle, 0]}>
            {/* Asphalt Road Surface */}
            <mesh position={[0, 0, 0]} receiveShadow>
              <boxGeometry args={[roadWidth, 0.04, dist]} />
              <meshStandardMaterial color="#1E293B" roughness={0.8} metalness={0.2} />
            </mesh>

            {/* Glowing Road Edge Curbs */}
            {[-roadWidth / 2, roadWidth / 2].map((x, ci) => (
              <mesh key={ci} position={[x, 0.025, 0]}>
                <boxGeometry args={[0.04, 0.05, dist]} />
                <meshStandardMaterial
                  color="#334155"
                  emissive="#00F2FE"
                  emissiveIntensity={0.2}
                  roughness={0.5}
                />
              </mesh>
            ))}

            {/* Dashed Center Lane Line */}
            <mesh position={[0, 0.026, 0]}>
              <planeGeometry args={[0.06, dist * 0.9]} />
              <meshBasicMaterial color="#E2E8F0" transparent opacity={0.6} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
