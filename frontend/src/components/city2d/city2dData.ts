/**
 * city2dData.ts
 * Rich synthetic city geography, districts, landmarks, open spaces, and auxiliary bins
 * synchronized with WASTEWISE-RL coordinate space [-10..11, -10..11].
 */

export interface DistrictZone {
  id: string;
  name: string;
  category: string;
  color: string;
  centerSim: [number, number]; // [simX, simY]
  primaryBinId: string;
  description: string;
  zonePolygonSim: [number, number][]; // Polygon vertices in sim coords
  openSpaceLabel?: string;
}

export interface AuxiliaryBin {
  id: string;
  districtId: string;
  label: string;
  simCoord: [number, number];
  relativeFillRatio: number; // Scaled fill factor relative to primary bin
  wasteType: 'General' | 'Recyclable' | 'Organic' | 'Hazardous';
}

export interface Landmark {
  id: string;
  name: string;
  districtId: string;
  simCoord: [number, number];
  type: 'terminal' | 'hospital' | 'university' | 'park' | 'harbor' | 'plaza' | 'hub' | 'depot';
  size: [number, number]; // width, height in world px
}

export interface OpenSpaceZone {
  id: string;
  name: string;
  type: 'park' | 'water' | 'open_ground' | 'reserve';
  pathSim: [number, number][];
  labelCoordSim?: [number, number];
}

// Coordinate mapping constants
export const WORLD_WIDTH = 3400;
export const WORLD_HEIGHT = 2600;
export const ORIGIN_WORLD_X = 1700;
export const ORIGIN_WORLD_Y = 1300;
export const SIM_SCALE = 115.0; // 1 km in sim = 115 px in world space

export function simToWorld(x: number, y: number): [number, number] {
  return [
    ORIGIN_WORLD_X + x * SIM_SCALE,
    ORIGIN_WORLD_Y - y * SIM_SCALE, // Invert Y for screen coords
  ];
}

export function worldToSim(wx: number, wy: number): [number, number] {
  return [
    (wx - ORIGIN_WORLD_X) / SIM_SCALE,
    -(wy - ORIGIN_WORLD_Y) / SIM_SCALE,
  ];
}

// -------------------------------------------------------------
// City Districts
// -------------------------------------------------------------
export const DISTRICTS: DistrictZone[] = [
  {
    id: 'depot',
    name: 'Logistics Depot & Processing Zone',
    category: 'Logistics',
    color: '#00F2FE',
    centerSim: [0.0, 0.0],
    primaryBinId: 'Depot',
    description: 'Central fleet operations, sorting facility, bio-reactor & maintenance hub.',
    zonePolygonSim: [
      [-2.2, -1.8],
      [2.2, -1.8],
      [2.4, 1.8],
      [-2.0, 2.0],
    ],
  },
  {
    id: 'residential',
    name: 'Maple Heights District',
    category: 'Residential',
    color: '#10B981',
    centerSim: [4.5, 5.0],
    primaryBinId: 'Bin_A',
    description: 'Suburban townhouses, high-density residential blocks & community avenues.',
    zonePolygonSim: [
      [2.8, 3.2],
      [6.4, 3.4],
      [6.6, 6.8],
      [3.0, 6.6],
    ],
  },
  {
    id: 'commercial',
    name: 'Grand Galleria Shopping District',
    category: 'Commercial',
    color: '#F97316',
    centerSim: [7.5, -3.5],
    primaryBinId: 'Bin_B',
    description: 'Premier retail mall, department stores, promenade & restaurant terraces.',
    zonePolygonSim: [
      [5.8, -5.5],
      [9.2, -5.2],
      [9.4, -1.8],
      [6.0, -2.0],
    ],
  },
  {
    id: 'healthcare',
    name: 'St. Jude Healthcare Zone',
    category: 'Healthcare',
    color: '#EF4444',
    centerSim: [-4.5, -6.5],
    primaryBinId: 'Bin_C',
    description: 'Critical hospital center, emergency bays, surgical wings & medical research.',
    zonePolygonSim: [
      [-6.5, -8.2],
      [-2.8, -8.0],
      [-2.6, -4.8],
      [-6.2, -5.0],
    ],
  },
  {
    id: 'educational',
    name: 'Central Academy & Campus',
    category: 'Educational',
    color: '#3B82F6',
    centerSim: [-6.0, 4.0],
    primaryBinId: 'Bin_D',
    description: 'Higher education complex, academic lecture halls, library & sports facilities.',
    zonePolygonSim: [
      [-8.0, 2.2],
      [-4.2, 2.4],
      [-4.0, 5.8],
      [-7.8, 5.6],
    ],
  },
  {
    id: 'recreational',
    name: 'Riverside Greenway & Park',
    category: 'Recreational',
    color: '#14B8A6',
    centerSim: [1.0, 8.5],
    primaryBinId: 'Bin_E',
    description: 'Expansive public ecological parkland, lake promenade & amphitheater.',
    zonePolygonSim: [
      [-1.2, 7.0],
      [3.2, 7.2],
      [3.0, 10.2],
      [-1.0, 10.0],
    ],
  },
  {
    id: 'industrial',
    name: 'South Port Industrial Harbor',
    category: 'Industrial',
    color: '#F59E0B',
    centerSim: [9.0, -8.0],
    primaryBinId: 'Bin_F',
    description: 'Maritime freight terminal, shipping containers, fabrication & cargo yards.',
    zonePolygonSim: [
      [7.2, -10.0],
      [11.0, -9.8],
      [11.2, -6.2],
      [7.4, -6.4],
    ],
  },
  {
    id: 'financial',
    name: 'Apex Financial & Trade Center',
    category: 'Commercial',
    color: '#06B6D4',
    centerSim: [9.5, 3.0],
    primaryBinId: 'Bin_G',
    description: 'Modern glass corporate towers, bank headquarters & international trade towers.',
    zonePolygonSim: [
      [7.8, 1.2],
      [11.2, 1.4],
      [11.4, 4.8],
      [8.0, 4.6],
    ],
  },
  {
    id: 'tech',
    name: 'Quantum Innovation Hub',
    category: 'Educational',
    color: '#A855F7',
    centerSim: [-8.5, 7.5],
    primaryBinId: 'Bin_H',
    description: 'Advanced robotics incubators, clean rooms, data center & communications array.',
    zonePolygonSim: [
      [-10.4, 5.8],
      [-6.8, 6.0],
      [-6.6, 9.4],
      [-10.2, 9.2],
    ],
  },
];

// -------------------------------------------------------------
// Auxiliary Bins (Synchronized with District primary bins)
// -------------------------------------------------------------
export const AUXILIARY_BINS: AuxiliaryBin[] = [
  // Residential (Bin A)
  {
    id: 'Bin_A_North',
    districtId: 'residential',
    label: 'Bin A-2 (North Townhouses)',
    simCoord: [4.0, 6.2],
    relativeFillRatio: 0.92,
    wasteType: 'General',
  },
  {
    id: 'Bin_A_East',
    districtId: 'residential',
    label: 'Bin A-3 (Greenway Courtyard)',
    simCoord: [5.6, 4.2],
    relativeFillRatio: 0.85,
    wasteType: 'Recyclable',
  },
  // Commercial Galleria (Bin B)
  {
    id: 'Bin_B_Plaza',
    districtId: 'commercial',
    label: 'Bin B-2 (Central Plaza)',
    simCoord: [8.5, -2.5],
    relativeFillRatio: 0.96,
    wasteType: 'General',
  },
  {
    id: 'Bin_B_Market',
    districtId: 'commercial',
    label: 'Bin B-3 (Food Market Hall)',
    simCoord: [6.8, -4.5],
    relativeFillRatio: 1.05,
    wasteType: 'Organic',
  },
  // Hospital (Bin C)
  {
    id: 'Bin_C_Emergency',
    districtId: 'healthcare',
    label: 'Bin C-2 (Trauma & ER Bay)',
    simCoord: [-3.6, -7.4],
    relativeFillRatio: 1.12,
    wasteType: 'Hazardous',
  },
  {
    id: 'Bin_C_Clinics',
    districtId: 'healthcare',
    label: 'Bin C-3 (Outpatient Clinic)',
    simCoord: [-5.4, -5.6],
    relativeFillRatio: 0.88,
    wasteType: 'General',
  },
  // Educational (Bin D)
  {
    id: 'Bin_D_Campus',
    districtId: 'educational',
    label: 'Bin D-2 (Science Complex)',
    simCoord: [-7.0, 3.2],
    relativeFillRatio: 0.94,
    wasteType: 'Recyclable',
  },
  {
    id: 'Bin_D_Stadium',
    districtId: 'educational',
    label: 'Bin D-3 (Athletic Pavilion)',
    simCoord: [-5.0, 4.8],
    relativeFillRatio: 0.80,
    wasteType: 'General',
  },
  // Park (Bin E)
  {
    id: 'Bin_E_Lake',
    districtId: 'recreational',
    label: 'Bin E-2 (Lakefront Pier)',
    simCoord: [2.2, 9.2],
    relativeFillRatio: 0.90,
    wasteType: 'General',
  },
  {
    id: 'Bin_E_Trail',
    districtId: 'recreational',
    label: 'Bin E-3 (Greenway Trailhead)',
    simCoord: [-0.2, 7.8],
    relativeFillRatio: 0.75,
    wasteType: 'Organic',
  },
  // Industrial (Bin F)
  {
    id: 'Bin_F_Wharf',
    districtId: 'industrial',
    label: 'Bin F-2 (Container Wharf 4)',
    simCoord: [10.2, -7.2],
    relativeFillRatio: 1.08,
    wasteType: 'Hazardous',
  },
  {
    id: 'Bin_F_Hangar',
    districtId: 'industrial',
    label: 'Bin F-3 (Freight Yard East)',
    simCoord: [8.0, -9.0],
    relativeFillRatio: 0.86,
    wasteType: 'Recyclable',
  },
  // Financial (Bin G)
  {
    id: 'Bin_G_Exchange',
    districtId: 'financial',
    label: 'Bin G-2 (Stock Exchange Mall)',
    simCoord: [10.5, 3.8],
    relativeFillRatio: 1.02,
    wasteType: 'Recyclable',
  },
  {
    id: 'Bin_G_Tower',
    districtId: 'financial',
    label: 'Bin G-3 (Metro Atrium)',
    simCoord: [8.8, 2.2],
    relativeFillRatio: 0.89,
    wasteType: 'General',
  },
  // Tech Hub (Bin H)
  {
    id: 'Bin_H_Lab',
    districtId: 'tech',
    label: 'Bin H-2 (Robotics Lab H)',
    simCoord: [-9.5, 8.2],
    relativeFillRatio: 0.95,
    wasteType: 'Recyclable',
  },
  {
    id: 'Bin_H_Pod',
    districtId: 'tech',
    label: 'Bin H-3 (Clean Energy Dome)',
    simCoord: [-7.5, 6.8],
    relativeFillRatio: 0.82,
    wasteType: 'General',
  },
];

// -------------------------------------------------------------
// Intentional Open Spaces & Waterways (Buffer Grounds)
// -------------------------------------------------------------
export const OPEN_SPACES: OpenSpaceZone[] = [
  // Cyber River / Canal cutting through the city
  {
    id: 'river_canal',
    name: 'Neo-Metropolitan Grand Canal',
    type: 'water',
    pathSim: [
      [-12.0, 1.0],
      [-7.5, -0.5],
      [-3.0, -1.0],
      [1.0, -2.5],
      [4.5, -7.0],
      [6.5, -11.0],
    ],
    labelCoordSim: [-1.0, -1.8],
  },
  // North Lake in Park
  {
    id: 'greenway_lake',
    name: 'Greenway Ecological Basin',
    type: 'water',
    pathSim: [
      [0.2, 8.0],
      [1.8, 8.2],
      [2.2, 9.6],
      [0.8, 9.8],
      [-0.4, 8.8],
    ],
    labelCoordSim: [1.0, 9.0],
  },
  // South-West Open Ground & Solar Reserve
  {
    id: 'solar_reserve',
    name: 'Undeveloped Solar & Eco Reserve',
    type: 'reserve',
    pathSim: [
      [-10.0, -1.0],
      [-5.5, -1.2],
      [-5.2, -4.0],
      [-9.8, -3.8],
    ],
    labelCoordSim: [-7.5, -2.5],
  },
  // Central East Open Meadow
  {
    id: 'east_open_ground',
    name: 'East Buffer Park & Meadow',
    type: 'open_ground',
    pathSim: [
      [3.5, 0.2],
      [6.8, 0.4],
      [6.6, 2.4],
      [3.2, 2.2],
    ],
    labelCoordSim: [5.0, 1.3],
  },
  // South Open Wetland
  {
    id: 'south_marsh',
    name: 'Coastal Wetland Ecological Zone',
    type: 'reserve',
    pathSim: [
      [0.0, -7.5],
      [3.8, -7.8],
      [3.5, -10.5],
      [-0.2, -10.2],
    ],
    labelCoordSim: [1.8, -9.0],
  },
];

// -------------------------------------------------------------
// Landmarks & Architectural Footprints (Non-crowded)
// -------------------------------------------------------------
export const LANDMARKS: Landmark[] = [
  {
    id: 'lm_depot',
    name: 'Fleet Dispatch & Sorting Hub',
    districtId: 'depot',
    simCoord: [0.0, 0.0],
    type: 'depot',
    size: [120, 90],
  },
  {
    id: 'lm_hospital',
    name: 'Metropolitan General Hospital',
    districtId: 'healthcare',
    simCoord: [-4.5, -6.5],
    type: 'hospital',
    size: [140, 100],
  },
  {
    id: 'lm_university',
    name: 'Central Polytechnic Campus',
    districtId: 'educational',
    simCoord: [-6.0, 4.0],
    type: 'university',
    size: [130, 90],
  },
  {
    id: 'lm_galleria',
    name: 'Grand Galleria Shopping Mall',
    districtId: 'commercial',
    simCoord: [7.5, -3.5],
    type: 'plaza',
    size: [130, 110],
  },
  {
    id: 'lm_park',
    name: 'Greenway Conservatory Pavilion',
    districtId: 'recreational',
    simCoord: [1.0, 8.5],
    type: 'park',
    size: [110, 80],
  },
  {
    id: 'lm_harbor',
    name: 'South Port Maritime Terminal',
    districtId: 'industrial',
    simCoord: [9.0, -8.0],
    type: 'harbor',
    size: [150, 90],
  },
  {
    id: 'lm_tower',
    name: 'Apex Financial Spire (68 fl)',
    districtId: 'financial',
    simCoord: [9.5, 3.0],
    type: 'plaza',
    size: [100, 120],
  },
  {
    id: 'lm_quantum',
    name: 'Quantum Cybernetics Lab',
    districtId: 'tech',
    simCoord: [-8.5, 7.5],
    type: 'hub',
    size: [120, 100],
  },
  {
    id: 'lm_residence',
    name: 'Maple Heights Residential Towers',
    districtId: 'residential',
    simCoord: [4.5, 5.0],
    type: 'plaza',
    size: [110, 85],
  },
];
