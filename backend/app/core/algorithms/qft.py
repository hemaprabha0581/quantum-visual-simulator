from __future__ import annotations

import math
from typing import Dict, List


def build_qft_circuit(n_qubits: int, inverse: bool = False) -> List[Dict]:
    gates: List[Dict] = []

    if not inverse:
        for j in range(n_qubits):
            gates.append({"name": "H", "target": j})
            for k in range(j + 1, n_qubits):
                theta = math.pi / (2 ** (k - j))
                gates.append({"name": "CP", "control": k, "target": j, "theta": theta})
    else:
        for j in reversed(range(n_qubits)):
            for k in reversed(range(j + 1, n_qubits)):
                theta = -math.pi / (2 ** (k - j))
                gates.append({"name": "CP", "control": k, "target": j, "theta": theta})
            gates.append({"name": "H", "target": j})

    for i in range(n_qubits // 2):
        gates.append({"name": "SWAP", "q1": i, "q2": n_qubits - i - 1})

    return gates
