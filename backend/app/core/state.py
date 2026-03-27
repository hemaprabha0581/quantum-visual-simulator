from __future__ import annotations

from typing import Dict, List

import numpy as np


def zero_state(n_qubits: int) -> np.ndarray:
    size = 2**n_qubits
    state = np.zeros(size, dtype=np.complex128)
    state[0] = 1.0 + 0j
    return state


def normalize_state(state: np.ndarray) -> np.ndarray:
    norm = np.linalg.norm(state)
    if norm == 0:
        return state
    return state / norm


def probabilities(state: np.ndarray) -> List[float]:
    return np.abs(state) ** 2


def state_vector_json(state: np.ndarray) -> List[Dict[str, float]]:
    return [{"re": float(v.real), "im": float(v.imag)} for v in state]


def bloch_coordinates_per_qubit(state: np.ndarray, n_qubits: int) -> List[Dict[str, float]]:
    """
    Returns Bloch coordinates [{x, y, z}, ...] for each qubit by using
    expectation values of Pauli operators on a pure global state.
    """
    coords: List[Dict[str, float]] = []

    for q in range(n_qubits):
        x = 0.0
        y = 0.0
        z = 0.0

        step = 1 << q
        block = step << 1
        size = len(state)

        for base in range(0, size, block):
            for offset in range(step):
                i0 = base + offset
                i1 = i0 + step

                a0 = state[i0]
                a1 = state[i1]

                x += 2.0 * float(np.real(np.conj(a0) * a1))
                y += 2.0 * float(np.imag(np.conj(a0) * a1))
                z += float(np.abs(a0) ** 2 - np.abs(a1) ** 2)

        coords.append({"x": x, "y": y, "z": z})

    return coords
