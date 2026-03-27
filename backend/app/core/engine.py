from __future__ import annotations

from typing import Dict, Iterable, List

import numpy as np

from app.core.gates import gate_library, phase_gate
from app.core.noise import apply_decoherence
from app.core.state import bloch_coordinates_per_qubit, normalize_state, probabilities, zero_state


GATES = gate_library()


def _apply_single_qubit_gate(state: np.ndarray, gate: np.ndarray, target: int, n_qubits: int) -> np.ndarray:
    new_state = state.copy()
    step = 1 << target
    block = step << 1
    size = 2**n_qubits

    for base in range(0, size, block):
        for offset in range(step):
            i0 = base + offset
            i1 = i0 + step

            a0 = state[i0]
            a1 = state[i1]

            new_state[i0] = gate[0, 0] * a0 + gate[0, 1] * a1
            new_state[i1] = gate[1, 0] * a0 + gate[1, 1] * a1

    return new_state


def _apply_cnot(state: np.ndarray, control: int, target: int, n_qubits: int) -> np.ndarray:
    size = 2**n_qubits
    new_state = state.copy()

    for idx in range(size):
        control_on = (idx >> control) & 1
        if control_on:
            flipped = idx ^ (1 << target)
            if flipped > idx:
                new_state[idx], new_state[flipped] = new_state[flipped], new_state[idx]
    return new_state


def _apply_controlled_phase(
    state: np.ndarray, control: int, target: int, theta: float, n_qubits: int
) -> np.ndarray:
    size = 2**n_qubits
    new_state = state.copy()
    phase = np.exp(1j * theta)
    for idx in range(size):
        if ((idx >> control) & 1) and ((idx >> target) & 1):
            new_state[idx] *= phase
    return new_state


def _apply_swap(state: np.ndarray, q1: int, q2: int, n_qubits: int) -> np.ndarray:
    if q1 == q2:
        return state
    size = 2**n_qubits
    new_state = state.copy()

    for idx in range(size):
        b1 = (idx >> q1) & 1
        b2 = (idx >> q2) & 1
        if b1 != b2:
            swapped = idx ^ ((1 << q1) | (1 << q2))
            if swapped > idx:
                new_state[idx], new_state[swapped] = new_state[swapped], new_state[idx]
    return new_state


def _apply_oracle(state: np.ndarray, marked_state: int) -> np.ndarray:
    new_state = state.copy()
    if 0 <= marked_state < len(new_state):
        new_state[marked_state] *= -1
    return new_state


def _apply_diffusion(state: np.ndarray) -> np.ndarray:
    size = len(state)
    s = np.ones(size, dtype=np.complex128) / np.sqrt(size)
    projector = 2.0 * np.outer(s, np.conj(s))
    return projector @ state - state


def apply_gate(state: np.ndarray, gate: Dict, n_qubits: int) -> np.ndarray:
    name = gate["name"].upper()
    if name in GATES:
        return _apply_single_qubit_gate(state, GATES[name], int(gate["target"]), n_qubits)
    if name == "P":
        theta = float(gate.get("theta", 0.0))
        return _apply_single_qubit_gate(state, phase_gate(theta), int(gate["target"]), n_qubits)
    if name == "CNOT":
        return _apply_cnot(state, int(gate["control"]), int(gate["target"]), n_qubits)
    if name == "CP":
        return _apply_controlled_phase(
            state,
            control=int(gate["control"]),
            target=int(gate["target"]),
            theta=float(gate.get("theta", 0.0)),
            n_qubits=n_qubits,
        )
    if name == "SWAP":
        return _apply_swap(state, int(gate["q1"]), int(gate["q2"]), n_qubits)
    if name == "ORACLE":
        return _apply_oracle(state, int(gate["marked_state"]))
    if name == "DIFFUSION":
        return _apply_diffusion(state)

    raise ValueError(f"Unsupported gate: {name}")


def serialize_state(state: np.ndarray, n_qubits: int) -> Dict:
    probs = probabilities(state)
    labels = [format(i, f"0{n_qubits}b") for i in range(len(probs))]
    return {
        "state_vector": [{"re": float(v.real), "im": float(v.imag)} for v in state],
        "probabilities": [{"state": labels[i], "value": float(probs[i])} for i in range(len(probs))],
        "bloch_coordinates": bloch_coordinates_per_qubit(state, n_qubits),
    }


def simulate_circuit(
    n_qubits: int,
    gates: List[Dict],
    noise_enabled: bool = False,
    noise_strength: float = 0.0,
) -> Dict:
    state = zero_state(n_qubits)
    for gate in gates:
        state = apply_gate(state, gate, n_qubits)
        state = normalize_state(state)
        if noise_enabled:
            state = apply_decoherence(state, noise_strength)
    return serialize_state(state, n_qubits)


def simulate_stepwise(
    n_qubits: int,
    gates: List[Dict],
    noise_enabled: bool = False,
    noise_strength: float = 0.0,
) -> Iterable[Dict]:
    state = zero_state(n_qubits)
    yield {
        "step": 0,
        "gate": {"name": "INIT"},
        **serialize_state(state, n_qubits),
    }

    for idx, gate in enumerate(gates, start=1):
        state = apply_gate(state, gate, n_qubits)
        state = normalize_state(state)
        if noise_enabled:
            state = apply_decoherence(state, noise_strength)
        yield {
            "step": idx,
            "gate": gate,
            **serialize_state(state, n_qubits),
        }
