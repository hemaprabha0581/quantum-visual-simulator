import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
const WS_BASE_URL = import.meta.env.VITE_WS_BASE_URL || 'ws://127.0.0.1:8000'

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

export const simulationApi = {
  runSimulation: async (payload) => {
    const { data } = await client.post('/simulation/run', payload)
    return data
  },
  runGrover: async (payload) => {
    const { data } = await client.post('/algorithms/grover', payload)
    return data
  },
  runQft: async (payload) => {
    const { data } = await client.post('/algorithms/qft', payload)
    return data
  },
  runShor: async (payload) => {
    const { data } = await client.post('/algorithms/shor', payload)
    return data
  },
}

export function createSimulationSocket({ onStep, onComplete, onError, onClose }) {
  const socket = new WebSocket(`${WS_BASE_URL}/ws/simulation`)

  socket.onmessage = (event) => {
    try {
      const payload = JSON.parse(event.data)
      if (payload.type === 'step' && onStep) onStep(payload)
      if (payload.type === 'complete' && onComplete) onComplete(payload)
      if (payload.type === 'error' && onError) onError(payload)
    } catch (error) {
      if (onError) onError({ type: 'error', detail: String(error) })
    }
  }

  socket.onerror = () => {
    if (onError) onError({ type: 'error', detail: 'WebSocket connection error' })
  }

  socket.onclose = () => {
    if (onClose) onClose()
  }

  return socket
}
