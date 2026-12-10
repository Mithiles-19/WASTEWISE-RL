"""Garbage truck domain model tracking spatial location, fuel, and service history."""
from typing import Dict, Any, List, Optional
from ..bins.bin import WasteBin


class GarbageTruck:
    """Represents a municipal waste collection truck.
    
    SIMPLIFYING ASSUMPTION:
    In accordance with the foundational project specifications, the truck is assumed
    to possess sufficient compaction and volumetric capacity to completely empty any
    selected waste bin upon arrival. Multi-dump depot capacity constraints and partial bin
    collections are abstracted to focus on stochastic routing and overflow prevention.
    """

    def __init__(
        self,
        truck_id: str = "Truck_01",
        initial_location: str = "Depot",
        operating_horizon_hours: float = 12.0,
        fuel_consumption_per_km: float = 0.35,  # Liters per kilometer
        collection_idle_fuel: float = 0.10,     # Liters consumed during hydraulic bin lifting
    ):
        self.truck_id = truck_id
        self.initial_location = initial_location
        self.operating_horizon_hours = float(operating_horizon_hours)
        self.fuel_consumption_per_km = float(fuel_consumption_per_km)
        self.collection_idle_fuel = float(collection_idle_fuel)

        self.current_location: str = initial_location
        self.remaining_working_hours: float = operating_horizon_hours
        self.total_distance_travelled: float = 0.0
        self.total_fuel_consumed: float = 0.0
        self.collection_history: List[Dict[str, Any]] = []

        self.reset(initial_location=initial_location)

    def reset(self, initial_location: Optional[str] = None) -> None:
        """Resets the truck location and counters to the start-of-day configuration."""
        if initial_location is not None:
            self.current_location = initial_location
        else:
            self.current_location = self.initial_location

        self.remaining_working_hours = self.operating_horizon_hours
        self.total_distance_travelled = 0.0
        self.total_fuel_consumed = 0.0
        self.collection_history = []

    def travel_to(self, destination: str, distance_km: float, transit_time_hours: float = 1.0) -> float:
        """Moves the truck to the target destination and tracks resource consumption.
        
        Args:
            destination: Node ID of the destination.
            distance_km: Shortest-path distance in kilometers.
            transit_time_hours: Duration of travel (hours).
            
        Returns:
            fuel_spent: Fuel consumed in liters during the transit.
        """
        fuel_spent = distance_km * self.fuel_consumption_per_km
        self.total_distance_travelled += distance_km
        self.total_fuel_consumed += fuel_spent
        self.current_location = destination
        self.remaining_working_hours = max(0.0, self.remaining_working_hours - transit_time_hours)
        return fuel_spent

    def collect(self, waste_bin: WasteBin, step_index: int) -> float:
        """Executes collection at the current bin, emptying it completely.
        
        Args:
            waste_bin: The WasteBin instance at the current location.
            step_index: Current simulation step hour.
            
        Returns:
            volume_collected: Volume of waste collected.
        """
        volume = waste_bin.empty()
        fuel_spent = self.collection_idle_fuel
        self.total_fuel_consumed += fuel_spent

        self.collection_history.append({
            "step": step_index,
            "bin_id": waste_bin.bin_id,
            "location": self.current_location,
            "waste_collected": round(volume, 2),
            "priority": waste_bin.priority_weight,
            "fuel_consumed": round(fuel_spent, 3),
        })

        return volume

    def to_dict(self) -> Dict[str, Any]:
        """Serializes truck state."""
        return {
            "truck_id": self.truck_id,
            "current_location": self.current_location,
            "remaining_working_hours": round(self.remaining_working_hours, 2),
            "total_distance_travelled_km": round(self.total_distance_travelled, 2),
            "total_fuel_consumed_liters": round(self.total_fuel_consumed, 2),
            "collections_performed": len(self.collection_history),
        }
