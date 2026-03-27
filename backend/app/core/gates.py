from __future__ import annotations

import math
from typing import Dict

import numpy as np


def _complex_matrix(values: list[list[complex]]) -> np.ndarray:
    return np.array(values, dtype=np.complex128)


def gate_library() -> Dict[str, np.ndarray]:
    i = 1j
    sqrt2 = math.sqrt(2)

    return {
        "I": _complex_matrix([[1, 0], [0, 1]]),
        "H": (1 / sqrt2) * _complex_matrix([[1, 1], [1, -1]]),
        "X": _complex_matrix([[0, 1], [1, 0]]),
        "Y": _complex_matrix([[0, -i], [i, 0]]),
        "Z": _complex_matrix([[1, 0], [0, -1]]),
        "S": _complex_matrix([[1, 0], [0, i]]),
        "T": _complex_matrix([[1, 0], [0, np.exp(i * math.pi / 4)]]),
    }


def phase_gate(theta: float) -> np.ndarray:
    return _complex_matrix([[1, 0], [0, np.exp(1j * theta)]])
