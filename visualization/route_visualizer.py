"""Spatial trajectory visualizer for garbage truck routes."""
from typing import List, Dict, Any, Optional
import os
import matplotlib.pyplot as plt
import networkx as nx

from simulation.city.city import City


class RouteVisualizer:
    """Overlays garbage truck movement sequences and directional paths onto the city graph."""

    @classmethod
    def plot_truck_route(
        cls,
        step_history: List[Dict[str, Any]],
        city: Optional[City] = None,
        save_path: Optional[str] = None,
        show: bool = False,
    ) -> plt.Figure:
        """Plots the route taken by the truck across the 12 steps."""
        if city is None:
            city = City()

        fig, ax = plt.subplots(figsize=(10, 8), dpi=150)
        G = city.city_graph.graph
        pos = city.coordinates

        # 1. Background Road Network
        nx.draw_networkx_edges(
            G,
            pos,
            ax=ax,
            width=1.8,
            edge_color="#BDC3C7",
            alpha=0.6,
            style="solid",
        )

        nx.draw_networkx_nodes(
            G,
            pos,
            ax=ax,
            node_color="#ECEFF1",
            node_size=1000,
            edgecolors="#78909C",
            linewidths=2,
        )

        nx.draw_networkx_labels(
            G,
            pos,
            ax=ax,
            font_size=8,
            font_weight="bold",
            font_color="#263238",
        )

        # 2. Draw Truck Trajectory Arrows
        locations = ["Depot"] + [entry["truck_location"] for entry in step_history]
        
        # Color map for step progression (cool to warm)
        cmap = plt.get_cmap("plasma")
        total_transitions = len(locations) - 1

        for i in range(total_transitions):
            u = locations[i]
            v = locations[i + 1]
            if u == v:
                continue

            x1, y1 = pos[u]
            x2, y2 = pos[v]

            color = cmap(i / max(1, total_transitions))

            # Add slight curvature jitter to avoid overlapping reciprocal arrows
            rad = 0.15 if (i % 2 == 0) else -0.15
            ax.annotate(
                "",
                xy=(x2, y2),
                xytext=(x1, y1),
                arrowprops=dict(
                    arrowstyle="-|>",
                    connectionstyle=f"arc3,rad={rad}",
                    color=color,
                    lw=2.5,
                    mutation_scale=16,
                ),
            )

            # Midpoint label for step number
            mid_x = (x1 + x2) / 2.0 + rad * (y2 - y1) * 0.2
            mid_y = (y1 + y2) / 2.0 - rad * (x2 - x1) * 0.2
            ax.text(
                mid_x,
                mid_y,
                f"Step {i+1}",
                fontsize=8,
                fontweight="bold",
                color=color,
                bbox=dict(boxstyle="round,pad=0.2", fc="white", ec=color, alpha=0.9),
                ha="center",
            )

        ax.set_title(
            f"WASTEWISE-RL: Garbage Truck Trajectory ({total_transitions} Transitions)",
            fontsize=13,
            fontweight="bold",
            pad=15,
        )
        ax.set_xlabel("East-West Coordinate (km)", fontsize=10)
        ax.set_ylabel("North-South Coordinate (km)", fontsize=10)
        ax.grid(True, linestyle="--", alpha=0.3)
        ax.set_axisbelow(True)

        plt.tight_layout()

        if save_path:
            os.makedirs(os.path.dirname(save_path), exist_ok=True)
            plt.savefig(save_path, bbox_inches="tight")

        if show:
            plt.show()

        return fig
