from __future__ import annotations

import numpy as np


def apply_decoherence(state: np.ndarray, noise_strength: float) -> np.ndarray:
    """
    Simplified decoherence model:
    Mix the pure state with a uniform superposition and renormalize.
    """
    if noise_strength <= 0:
        return state

    p = min(max(noise_strength, 0.0), 1.0)
    size = len(state)
    uniform = np.ones(size, dtype=np.complex128) / np.sqrt(size)
    noisy_state = (1.0 - p) * state + p * uniform
    norm = np.linalg.norm(noisy_state)
    return noisy_state if norm == 0 else noisy_state / norm
