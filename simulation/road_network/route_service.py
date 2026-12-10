"""Route calculation and pathfinding service for the synthetic city road network."""
from typing import Dict, Any, List, Optional
from simulation.city.city import City
from simulation.environment.waste_env import WasteWiseEnv


class RouteService:
    """Calculates route paths, road segments, travel metrics, and expected collection benefits."""

    SPEED_KMH = 30.0

    def __init__(self, city: Optional[City] = None):
        self.city = city or City()

    def get_route_details(
        self,
        origin: str,
        destination: str,
        env: Optional[WasteWiseEnv] = None,
    ) -> Dict[str, Any]:
        """Calculates road network path, distance, transit time, fuel, and expected benefit."""
        if origin == destination:
            path = [origin]
            distance_km = 0.0
        else:
            path = self.city.get_shortest_path(origin, destination)
            distance_km = self.city.get_distance(origin, destination)

        # Transit time at 30 km/h
        travel_time_hours = distance_km / self.SPEED_KMH
        travel_time_minutes = travel_time_hours * 60.0

        # Estimated fuel (0.35 L/km + 0.10 L collection if destination is a bin)
        fuel_consumption = distance_km * 0.35
        if destination != "Depot":
            fuel_consumption += 0.10

        # Waypoint coordinates for 3D path line rendering
        waypoints = [self.city.coordinates[node] for node in path]

        # Contextual metrics from environment if available
        bin_info = None
        expected_collection = 0.0
        current_fill = 0.0
        overflow_risk = "None"
        priority_cat = "Depot"
        priority_weight = 1.0

        if env is not None and destination in env.bins:
            b = env.bins[destination]
            current_fill = b.current_fill
            expected_collection = b.current_fill
            priority_cat = b.priority_category
            priority_weight = b.priority_weight
            if b.get_fill_tier() == 3 or b.is_overflow:
                overflow_risk = "CRITICAL / OVERFLOW"
            elif b.get_fill_tier() == 2:
                overflow_risk = "HIGH (Potential Overflow)"
            elif b.get_fill_tier() == 1:
                overflow_risk = "MEDIUM"
            else:
                overflow_risk = "LOW"

            bin_info = b.to_dict()

        # Expected reward calculation approximation
        # R = - 0.5 * distance - (15.0 if fill < 30 else 0) + 0.4 * (priority * collection)
        is_unnecessary = current_fill < 30.0 and destination != "Depot"
        expected_reward = (
            - 0.5 * distance_km
            - (15.0 if is_unnecessary else 0.0)
            + (0.4 * priority_weight * expected_collection if destination != "Depot" else 0.0)
        )

        return {
            "origin": origin,
            "destination": destination,
            "path_nodes": path,
            "waypoints": waypoints,
            "num_segments": max(0, len(path) - 1),
            "distance_km": round(distance_km, 2),
            "estimated_time_minutes": round(travel_time_minutes, 1),
            "estimated_fuel_liters": round(fuel_consumption, 2),
            "current_fill": round(current_fill, 1),
            "expected_collection": round(expected_collection, 1),
            "priority_category": priority_cat,
            "priority_weight": priority_weight,
            "overflow_risk": overflow_risk,
            "expected_reward": round(expected_reward, 2),
            "is_unnecessary": is_unnecessary,
            "bin_info": bin_info,
        }
