"""Profile definitions and parameters for synthetic waste generation."""
from dataclasses import dataclass
from typing import Dict


@dataclass(frozen=True)
class BinProfile:
    """Configurable profile parameters for a specific waste bin."""
    bin_id: str
    location_key: str
    name: str
    priority_category: str
    priority_weight: float
    base_mean: float
    base_std: float
    description: str


# Canonical profiles for the 5 synthetic waste bins
BIN_PROFILES: Dict[str, BinProfile] = {
    "Bin_A": BinProfile(
        bin_id="Bin_A",
        location_key="Bin_A",
        name="Residential District",
        priority_category="Residential",
        priority_weight=1.0,
        base_mean=6.0,
        base_std=1.5,
        description="Moderate waste generation with morning and evening domestic surges.",
    ),
    "Bin_B": BinProfile(
        bin_id="Bin_B",
        location_key="Bin_B",
        name="Shopping District",
        priority_category="Commercial",
        priority_weight=1.2,
        base_mean=14.0,
        base_std=3.0,
        description="High commercial waste generation peaking midday and evening.",
    ),
    "Bin_C": BinProfile(
        bin_id="Bin_C",
        location_key="Bin_C",
        name="Hospital Area",
        priority_category="Healthcare",
        priority_weight=2.5,
        base_mean=11.0,
        base_std=2.0,
        description="Relatively high waste generation and critical collection priority due to sanitary standards.",
    ),
    "Bin_D": BinProfile(
        bin_id="Bin_D",
        location_key="Bin_D",
        name="School Campus",
        priority_category="Educational",
        priority_weight=1.5,
        base_mean=9.0,
        base_std=2.0,
        description="Weekday-dependent generation; active during daytime school hours, near-zero on weekends.",
    ),
    "Bin_E": BinProfile(
        bin_id="Bin_E",
        location_key="Bin_E",
        name="Public Park",
        priority_category="Recreational",
        priority_weight=1.1,
        base_mean=7.0,
        base_std=3.5,
        description="Variable waste generation sensitive to weekends, weather, and festival events.",
    ),
    "Bin_F": BinProfile(
        bin_id="Bin_F",
        location_key="Bin_F",
        name="Industrial Harbor",
        priority_category="Industrial",
        priority_weight=1.3,
        base_mean=15.0,
        base_std=3.5,
        description="Heavy freight and manufacturing logistics with high volume waste throughput.",
    ),
    "Bin_G": BinProfile(
        bin_id="Bin_G",
        location_key="Bin_G",
        name="Financial District",
        priority_category="Commercial",
        priority_weight=1.4,
        base_mean=13.0,
        base_std=2.5,
        description="Corporate high-rises with dense weekday business generation.",
    ),
    "Bin_H": BinProfile(
        bin_id="Bin_H",
        location_key="Bin_H",
        name="Tech Innovation Hub",
        priority_category="Educational",
        priority_weight=1.2,
        base_mean=8.5,
        base_std=2.0,
        description="Research laboratories and university incubators with active project cycles.",
    ),
}
