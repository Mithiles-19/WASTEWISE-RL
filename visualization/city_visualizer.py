"""City graph topology visualization using Matplotlib and NetworkX."""
from typing import Optional
import os
import matplotlib.pyplot as plt
import networkx as nx

from simulation.city.city import City


class CityVisualizer:
    """Renders synthetic urban topology with road segments, distance weights, and zone types."""

    ZONE_COLORS = {
        "Depot": "#2C3E50",       # Dark Navy Slate
        "Bin_A": "#27AE60",       # Emerald Green (Residential)
        "Bin_B": "#E67E22",       # Carrot Orange (Shopping)
        "Bin_C": "#E74C3C",       # Crimson Red (Hospital)
        "Bin_D": "#2980B9",       # Belize Hole Blue (School)
        "Bin_E": "#8E44AD",       # Wisteria Purple (Park)
    }

    @classmethod
    def plot_city_graph(
        cls,
        city: Optional[City] = None,
        save_path: Optional[str] = None,
        show: bool = False,
    ) -> plt.Figure:
        """Plots the city graph with nodes, coordinates, and road lengths."""
        if city is None:
            city = City()

        fig, ax = plt.subplots(figsize=(10, 8), dpi=150)
        G = city.city_graph.graph
        pos = city.coordinates

        # Draw road network edges with distance weights
        nx.draw_networkx_edges(
            G,
            pos,
            ax=ax,
            width=2.5,
            edge_color="#7F8C8D",
            alpha=0.7,
            style="solid",
        )

        edge_labels = {(u, v): f"{d['weight']} km" for u, v, d in G.edges(data=True)}
        nx.draw_networkx_edge_labels(
            G,
            pos,
            edge_labels=edge_labels,
            ax=ax,
            font_size=9,
            font_family="sans-serif",
            bbox=dict(boxstyle="round,pad=0.2", fc="white", ec="#BDC3C7", alpha=0.9),
        )

        # Draw nodes with distinct zone colors
        node_colors = [cls.ZONE_COLORS.get(n, "#95A5A6") for n in G.nodes()]
        node_sizes = [1400 if n == "Depot" else 1100 for n in G.nodes()]

        nx.draw_networkx_nodes(
            G,
            pos,
            ax=ax,
            node_color=node_colors,
            node_size=node_sizes,
            edgecolors="#FFFFFF",
            linewidths=2.5,
        )

        # Labels
        labels = {
            "Depot": "DEPOT\n(Logistics Hub)",
            "Bin_A": "BIN A\n(Residential)",
            "Bin_B": "BIN B\n(Shopping)",
            "Bin_C": "BIN C\n(Hospital)",
            "Bin_D": "BIN D\n(School)",
            "Bin_E": "BIN E\n(Park)",
        }
        nx.draw_networkx_labels(
            G,
            pos,
            labels=labels,
            ax=ax,
            font_size=8,
            font_weight="bold",
            font_color="white",
        )

        ax.set_title(
            "WASTEWISE-RL: Synthetic City Road Network Topology",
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
