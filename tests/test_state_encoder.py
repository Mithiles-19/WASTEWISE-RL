"""Unit tests verifying bijectivity and bounds of the 73,728 discrete state space."""
import pytest
from simulation.environment.state_encoder import StateEncoder


def test_state_encoder_bounds():
    assert StateEncoder.TOTAL_STATES == 73728
    
    # Minimum valid state: ((0, 0, 0, 0, 0), 0, 0) -> 0
    idx_min = StateEncoder.encode((0, 0, 0, 0, 0), 0, 0)
    assert idx_min == 0
    
    # Maximum valid state: ((3, 3, 3, 3, 3), 5, 11) -> 73727
    idx_max = StateEncoder.encode((3, 3, 3, 3, 3), 5, 11)
    assert idx_max == 73727


def test_state_encoder_decoder_reversibility():
    test_cases = [
        ((0, 0, 0, 0, 0), 0, 0),
        ((3, 3, 3, 3, 3), 5, 11),
        ((1, 2, 0, 3, 1), 3, 7),
        ((2, 1, 3, 0, 2), 4, 10),
        ((0, 3, 1, 2, 0), 1, 4),
        ((3, 0, 2, 1, 3), 2, 1),
    ]
    
    for tiers, loc, step in test_cases:
        encoded = StateEncoder.encode(tiers, loc, step)
        dec_tiers, dec_loc, dec_step = StateEncoder.decode(encoded)
        assert dec_tiers == tiers
        assert dec_loc == loc
        assert dec_step == step


def test_exhaustive_subsampling_reversibility():
    """Tests 1,000 evenly spaced state indices across the entire 73,728 range."""
    step_size = 73728 // 1000
    for idx in range(0, 73728, step_size):
        tiers, loc, step = StateEncoder.decode(idx)
        re_encoded = StateEncoder.encode(tiers, loc, step)
        assert re_encoded == idx


def test_invalid_state_inputs():
    with pytest.raises(ValueError):
        StateEncoder.encode((0, 0, 0, 0, 4), 0, 0)  # tier 4 invalid

    with pytest.raises(ValueError):
        StateEncoder.encode((0, 0, 0, 0, 0), 6, 0)  # loc 6 invalid

    with pytest.raises(ValueError):
        StateEncoder.encode((0, 0, 0, 0, 0), 0, 12)  # time 12 invalid
        
    with pytest.raises(ValueError):
        StateEncoder.decode(-1)

    with pytest.raises(ValueError):
        StateEncoder.decode(73728)
