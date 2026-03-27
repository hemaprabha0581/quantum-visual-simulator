from __future__ import annotations

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.engine import simulate_circuit


router = APIRouter(prefix="/simulation", tags=["simulation"])


class GateModel(BaseModel):
    name: str
    target: Optional[int] = None
    control: Optional[int] = None
    theta: Optional[float] = None
    q1: Optional[int] = None
    q2: Optional[int] = None
    marked_state: Optional[int] = None


class SimulationRequest(BaseModel):
    n_qubits: int = Field(ge=1, le=8)
    gates: List[GateModel] = Field(default_factory=list)
    noise_enabled: bool = False
    noise_strength: float = Field(default=0.0, ge=0.0, le=1.0)


@router.post("/run")
def run_simulation(payload: SimulationRequest) -> Dict[str, Any]:
    try:
        return simulate_circuit(
            n_qubits=payload.n_qubits,
            gates=[g.model_dump(exclude_none=True) for g in payload.gates],
            noise_enabled=payload.noise_enabled,
            noise_strength=payload.noise_strength,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
