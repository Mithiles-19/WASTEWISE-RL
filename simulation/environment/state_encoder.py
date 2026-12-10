"""Bijective state encoder and decoder for the 73,728 discrete state space."""
from typing import Tuple, List


class StateEncoder:
    """Encodes and decodes the discrete state space for tabular Monte Carlo RL.
    
    State Tuple Components:
    - 5 Bin Fill Tiers: (b_A, b_B, b_C, b_D, b_E) each in {0, 1, 2, 3} (4^5 = 1,024 combinations)
      * 0: Low [0%, 30%)
      * 1: Medium [30%, 70%)
      * 2: High [70%, 100%)
      * 3: Overflow (>= 100% or overflowed)
    - Truck Location: l in {0, 1, 2, 3, 4, 5} (6 combinations: 0=Depot, 1=A, 2=B, 3=C, 4=D, 5=E)
    - Time Step: t in {0, 1, ..., 11} (12 combinations)
    
    Total State Space Cardinality:
    |S| = 4^5 * 6 * 12 = 1,024 * 72 = 73,728 states.
    """

    NUM_BIN_TIERS = 4
    NUM_BINS = 5
    NUM_LOCATIONS = 6
    NUM_TIME_STEPS = 12

    TOTAL_BIN_COMBINATIONS = 4 ** 5  # 1024
    TOTAL_STATES = TOTAL_BIN_COMBINATIONS * NUM_LOCATIONS * NUM_TIME_STEPS  # 73,728

    @classmethod
    def encode(cls, bin_tiers: Tuple[int, int, int, int, int], truck_loc: int, time_step: int) -> int:
        """Encodes state tuple into a unique integer index in [0, 73727].
        
        Args:
            bin_tiers: 5-tuple of integers each in [0..3].
            truck_loc: Integer in [0..5].
            time_step: Integer in [0..11].
            
        Returns:
            state_index: Bijective index in [0, 73727].
        """
        if len(bin_tiers) != cls.NUM_BINS:
            raise ValueError(f"Expected {cls.NUM_BINS} bin tiers, got {len(bin_tiers)}")

        bin_code = 0
        multiplier = 1
        for tier in bin_tiers:
            if not (0 <= tier < cls.NUM_BIN_TIERS):
                raise ValueError(f"Invalid bin tier {tier}, must be in [0..3]")
            bin_code += tier * multiplier
            multiplier *= cls.NUM_BIN_TIERS

        if not (0 <= truck_loc < cls.NUM_LOCATIONS):
            raise ValueError(f"Invalid truck location {truck_loc}, must be in [0..5]")

        if not (0 <= time_step < cls.NUM_TIME_STEPS):
            raise ValueError(f"Invalid time step {time_step}, must be in [0..11]")

        state_index = (
            bin_code * (cls.NUM_LOCATIONS * cls.NUM_TIME_STEPS)
            + truck_loc * cls.NUM_TIME_STEPS
            + time_step
        )
        return state_index

    @classmethod
    def decode(cls, state_index: int) -> Tuple[Tuple[int, int, int, int, int], int, int]:
        """Decodes integer index in [0, 73727] back to state tuple.
        
        Returns:
            ((b_A, b_B, b_C, b_D, b_E), truck_loc, time_step)
        """
        if not (0 <= state_index < cls.TOTAL_STATES):
            raise ValueError(f"State index {state_index} out of bounds [0..{cls.TOTAL_STATES - 1}]")

        time_step = state_index % cls.NUM_TIME_STEPS
        rem = state_index // cls.NUM_TIME_STEPS

        truck_loc = rem % cls.NUM_LOCATIONS
        bin_code = rem // cls.NUM_LOCATIONS

        tiers: List[int] = []
        for _ in range(cls.NUM_BINS):
            tiers.append(bin_code % cls.NUM_BIN_TIERS)
            bin_code //= cls.NUM_BIN_TIERS

        return (tuple(tiers), truck_loc, time_step)  # type: ignore
