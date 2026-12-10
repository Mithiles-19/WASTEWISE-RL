# WASTEWISE-RL Frontend (React + TypeScript + Three.js)

This directory is prepared for **Phase 6** of the development roadmap.

### Technology Stack
- **Framework**: React 18 / Next.js
- **Language**: TypeScript
- **3D Graphics Engine**: Three.js / React Three Fiber (`@react-three/fiber`, `@react-three/drei`)
- **State Management & Communication**: Zustand, WebSocket client connecting to the FastAPI backend (`backend/main.py`)

### Architecture
- `src/components/city/`: 3D low-poly models of Depot, Bins A-E, roads, and landscape.
- `src/components/truck/`: Garbage truck 3D mesh animated along spline routes.
- `src/components/dashboard/`: Real-time telemetry widgets (fill tiers, overflow warnings, fuel consumption).
- `src/hooks/useSimulation.ts`: Custom hook driving discrete step progression and real-time playback.
