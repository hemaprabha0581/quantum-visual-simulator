from __future__ import annotations

from typing import Any, Dict

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.algorithms.grover import build_grover_circuit
from app.core.algorithms.qft import build_qft_circuit
from app.core.algorithms.shor import build_shor_visual_circuit
from app.core.engine import simulate_circuit


router = APIRouter(prefix="/algorithms", tags=["algorithms"])


class AlgorithmRequest(BaseModel):
    n_qubits: int = Field(ge=1, le=8)
    noise_enabled: bool = False
    noise_strength: float = Field(default=0.0, ge=0.0, le=1.0)
    marked_state: int = 0


@router.post("/grover")
def run_grover(payload: AlgorithmRequest) -> Dict[str, Any]:
    try:
        gates = build_grover_circuit(payload.n_qubits, payload.marked_state)
        result = simulate_circuit(payload.n_qubits, gates, payload.noise_enabled, payload.noise_strength)
        return {"algorithm": "grover", "gates": gates, **result}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/qft")
def run_qft(payload: AlgorithmRequest) -> Dict[str, Any]:
    try:
        gates = build_qft_circuit(payload.n_qubits, inverse=False)
        result = simulate_circuit(payload.n_qubits, gates, payload.noise_enabled, payload.noise_strength)
        return {"algorithm": "qft", "gates": gates, **result}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/shor")
def run_shor(payload: AlgorithmRequest) -> Dict[str, Any]:
    try:
        gates = build_shor_visual_circuit(payload.n_qubits)
        result = simulate_circuit(payload.n_qubits, gates, payload.noise_enabled, payload.noise_strength)
        return {"algorithm": "shor_simplified", "gates": gates, **result}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
