"""Visualization for bin fill level dynamics and overflow events over time."""
from typing import List, Dict, Any, Optional
import os
import matplotlib.pyplot as plt
import numpy as np


class BinVisualizer:
    """Plots timeseries curves of bin fill levels with capacity and tier thresholds."""

    BIN_STYLES = {
        "Bin_A": {"color": "#27AE60", "label": "Bin A (Residential)", "marker": "o"},
        "Bin_B": {"color": "#E67E22", "label": "Bin B (Shopping)", "marker": "s"},
        "Bin_C": {"color": "#E74C3C", "label": "Bin C (Hospital)", "marker": "^"},
        "Bin_D": {"color": "#2980B9", "label": "Bin D (School)", "marker": "D"},
        "Bin_E": {"color": "#8E44AD", "label": "Bin E (Park)", "marker": "v"},
    }

    @classmethod
    def plot_fill_levels(
        cls,
        step_history: List[Dict[str, Any]],
        capacity: float = 100.0,
        save_path: Optional[str] = None,
        show: bool = False,
    ) -> plt.Figure:
        """Plots hourly fill levels for all 5 bins across simulation steps."""
        fig, ax = plt.subplots(figsize=(11, 6), dpi=150)

        steps = [entry["step"] for entry in step_history]
        bin_keys = list(cls.BIN_STYLES.keys())

        # Extract timeseries for each bin
        for b_id in bin_keys:
            fills = [entry["bin_fills"][b_id] for entry in step_history]
            style = cls.BIN_STYLES[b_id]
            ax.plot(
                steps,
                fills,
                color=style["color"],
                label=style["label"],
                marker=style["marker"],
                linewidth=2.2,
                markersize=6,
            )

        # Capacity Line
        ax.axhline(
            y=capacity,
            color="#C0392B",
            linestyle="--",
            linewidth=2.0,
            label="Maximum Physical Capacity (100 units)",
        )

        # Tier Threshold Backgrounds
        ax.axhspan(0, 30, color="#2ECC71", alpha=0.08, label="Low Tier [0%, 30%)")
        ax.axhspan(30, 70, color="#F39C12", alpha=0.08, label="Medium Tier [30%, 70%)")
        ax.axhspan(70, 100, color="#E67E22", alpha=0.08, label="High Tier [70%, 100%)")
        ax.axhspan(100, 115, color="#E74C3C", alpha=0.15, label="Active Overflow Tier")

        # Mark collection events
        for entry in step_history:
            truck_loc = entry["truck_location"]
            if truck_loc in bin_keys and entry["waste_collected"] > 0:
                ax.annotate(
                    f"Emptied\n({entry['waste_collected']:.0f})",
                    xy=(entry["step"], 5.0),
                    xytext=(entry["step"], 15.0),
                    arrowprops=dict(facecolor="#2980B9", shrink=0.05, width=1.5, headwidth=6),
                    fontsize=7.5,
                    ha="center",
                    bbox=dict(boxstyle="round,pad=0.2", fc="#EBF5FB", ec="#2980B9", alpha=0.9),
                )

        ax.set_title(
            "WASTEWISE-RL: Stochastic Bin Fill Level Dynamics & Collections",
            fontsize=13,
            fontweight="bold",
            pad=15,
        )
        ax.set_xlabel("Simulation Operating Hour (Step)", fontsize=10)
        ax.set_ylabel("Waste Volume Stored (Units)", fontsize=10)
        ax.set_xlim(-0.5, max(steps) + 0.5)
        ax.set_ylim(0, 115)
        ax.set_xticks(steps)
        ax.grid(True, linestyle="--", alpha=0.4)
        ax.legend(loc="upper left", bbox_to_anchor=(1.02, 1), fontsize=8.5)

        plt.tight_layout()

        if save_path:
            os.makedirs(os.path.dirname(save_path), exist_ok=True)
            plt.savefig(save_path, bbox_inches="tight")

        if show:
            plt.show()

        return fig
