"""Unit tests for garbage truck kinematics, fuel consumption, and collection."""
import pytest
from simulation.truck.truck import GarbageTruck
from simulation.bins.bin import WasteBin


def test_truck_initial_state():
    t = GarbageTruck("Truck_01", initial_location="Depot", operating_horizon_hours=12.0)
    assert t.current_location == "Depot"
    assert t.remaining_working_hours == 12.0
    assert t.total_distance_travelled == 0.0
    assert t.total_fuel_consumed == 0.0
    assert len(t.collection_history) == 0


def test_truck_travel_and_fuel():
    t = GarbageTruck(fuel_consumption_per_km=0.40)
    fuel = t.travel_to("Bin_A", distance_km=10.0, transit_time_hours=1.0)
    
    assert t.current_location == "Bin_A"
    assert t.total_distance_travelled == 10.0
    assert pytest.approx(t.total_fuel_consumed, 0.001) == 4.0
    assert pytest.approx(fuel, 0.001) == 4.0
    assert t.remaining_working_hours == 11.0


def test_truck_collection():
    t = GarbageTruck(collection_idle_fuel=0.15)
    b = WasteBin("Bin_B", "Bin_B", "Commercial", capacity=100.0, initial_fill=75.0)
    
    collected = t.collect(b, step_index=2)
    assert collected == 75.0
    assert b.current_fill == 0.0
    assert pytest.approx(t.total_fuel_consumed, 0.001) == 0.15
    assert len(t.collection_history) == 1
    assert t.collection_history[0]["waste_collected"] == 75.0


def test_truck_reset():
    t = GarbageTruck()
    t.travel_to("Bin_C", distance_km=15.0, transit_time_hours=1.0)
    b = WasteBin("Bin_C", "Bin_C", "Healthcare", initial_fill=50.0)
    t.collect(b, step_index=1)
    
    t.reset(initial_location="Depot")
    assert t.current_location == "Depot"
    assert t.remaining_working_hours == 12.0
    assert t.total_distance_travelled == 0.0
    assert t.total_fuel_consumed == 0.0
    assert len(t.collection_history) == 0
