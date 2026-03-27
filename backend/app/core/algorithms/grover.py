from __future__ import annotations

import math
from typing import Dict, List


def build_grover_circuit(n_qubits: int, marked_state: int) -> List[Dict]:
    size = 2**n_qubits
    marked = max(0, min(marked_state, size - 1))
    iterations = max(1, int(math.floor((math.pi / 4.0) * math.sqrt(size))))

    gates: List[Dict] = []
    for q in range(n_qubits):
        gates.append({"name": "H", "target": q})

    for _ in range(iterations):
        gates.append({"name": "ORACLE", "marked_state": marked})
        gates.append({"name": "DIFFUSION"})

    return gates
