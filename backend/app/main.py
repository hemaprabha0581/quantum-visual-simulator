from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.algorithms import router as algorithms_router
from app.api.routes.simulation import router as simulation_router
from app.api.routes.websocket import router as websocket_router


app = FastAPI(
    title="Quantum Algorithm Visual Simulator API",
    version="1.0.0",
    description="Backend API for real-time quantum circuit simulation and visualization.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(simulation_router)
app.include_router(algorithms_router)
app.include_router(websocket_router)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
