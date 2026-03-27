from __future__ import annotations

import math
from typing import Dict, List

from app.core.algorithms.qft import build_qft_circuit


def build_shor_visual_circuit(n_qubits: int) -> List[Dict]:
    """
    Simplified Shor-inspired visualization:
    1) Superposition over counting register
    2) Periodic phase encoding
    3) Inverse QFT to expose periodicity
    """
    gates: List[Dict] = []
    period = max(2, n_qubits)

    for q in range(n_qubits):
        gates.append({"name": "H", "target": q})

    for q in range(n_qubits):
        theta = 2 * math.pi / (period * (q + 1))
        gates.append({"name": "P", "target": q, "theta": theta})

    gates.extend(build_qft_circuit(n_qubits=n_qubits, inverse=True))
    return gates
