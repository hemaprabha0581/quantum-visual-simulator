from __future__ import annotations

import asyncio
from typing import List

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field, ValidationError

from app.core.engine import simulate_stepwise


router = APIRouter(tags=["websocket"])


class GateModel(BaseModel):
    name: str
    target: int | None = None
    control: int | None = None
    theta: float | None = None
    q1: int | None = None
    q2: int | None = None
    marked_state: int | None = None


class StreamRequest(BaseModel):
    n_qubits: int = Field(ge=1, le=8)
    gates: List[GateModel] = Field(default_factory=list)
    noise_enabled: bool = False
    noise_strength: float = Field(default=0.0, ge=0.0, le=1.0)
    step_delay_ms: int = Field(default=250, ge=0, le=5000)


@router.websocket("/ws/simulation")
async def simulation_stream(websocket: WebSocket) -> None:
    await websocket.accept()
    try:
        while True:
            raw = await websocket.receive_json()
            try:
                req = StreamRequest.model_validate(raw)
            except ValidationError as exc:
                await websocket.send_json({"type": "error", "detail": exc.errors()})
                continue

            for frame in simulate_stepwise(
                n_qubits=req.n_qubits,
                gates=[g.model_dump(exclude_none=True) for g in req.gates],
                noise_enabled=req.noise_enabled,
                noise_strength=req.noise_strength,
            ):
                await websocket.send_json({"type": "step", **frame})
                if req.step_delay_ms > 0:
                    await asyncio.sleep(req.step_delay_ms / 1000.0)

            await websocket.send_json({"type": "complete"})
    except WebSocketDisconnect:
        return
