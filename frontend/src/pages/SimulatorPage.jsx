import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import AIInsights from '../components/AIInsights'
import AlgorithmTimeline from '../components/AlgorithmTimeline'
import BlochSphere from '../components/BlochSphere'
import CircuitBuilder from '../components/CircuitBuilder'
import ControlPanel from '../components/ControlPanel'
import GatePalette from '../components/GatePalette'
import ProbabilityChart from '../components/ProbabilityChart'
import StepScrubber from '../components/StepScrubber'
import StateVectorPanel from '../components/StateVectorPanel'
import { createSimulationSocket, simulationApi } from '../services/api'

const TOTAL_STEPS = 16
const WS_STEP_DELAY_MS = 350

const defaultResult = {
  state_vector: [{ re: 1, im: 0 }, { re: 0, im: 0 }],
  probabilities: [{ state: '0', value: 1 }, { state: '1', value: 0 }],
  bloch_coordinates: [{ x: 0, y: 0, z: 1 }],
}

function clampStateForQubits(data, nQubits) {
  if (!data?.state_vector || !data?.probabilities || !data?.bloch_coordinates) {
    return defaultResult
  }
  const expected = 2 ** nQubits
  if (data.state_vector.length !== expected) return defaultResult
  return data
}

function makeZeroResult(nQubits) {
  return {
    state_vector: Array.from({ length: 2 ** nQubits }, (_, i) => ({ re: i === 0 ? 1 : 0, im: 0 })),
    probabilities: Array.from({ length: 2 ** nQubits }, (_, i) => ({
      state: i.toString(2).padStart(nQubits, '0'),
      value: i === 0 ? 1 : 0,
    })),
    bloch_coordinates: Array.from({ length: nQubits }, () => ({ x: 0, y: 0, z: 1 })),
  }
}

function buildGroverCircuit(nQubits, markedState = 1) {
  const maxState = 2 ** nQubits - 1
  const marked = Math.max(0, Math.min(markedState, maxState))
  const iterations = Math.max(1, Math.floor((Math.PI / 4) * Math.sqrt(2 ** nQubits)))
  const gates = []
  for (let q = 0; q < nQubits; q += 1) gates.push({ name: 'H', target: q })
  for (let i = 0; i < iterations; i += 1) {
    gates.push({ name: 'ORACLE', marked_state: marked })
    gates.push({ name: 'DIFFUSION' })
  }
  return gates
}

function buildQftCircuit(nQubits, inverse = false) {
  const gates = []
  if (!inverse) {
    for (let j = 0; j < nQubits; j += 1) {
      gates.push({ name: 'H', target: j })
      for (let k = j + 1; k < nQubits; k += 1) {
        gates.push({ name: 'CP', control: k, target: j, theta: Math.PI / (2 ** (k - j)) })
      }
    }
  } else {
    for (let j = nQubits - 1; j >= 0; j -= 1) {
      for (let k = nQubits - 1; k > j; k -= 1) {
        gates.push({ name: 'CP', control: k, target: j, theta: -Math.PI / (2 ** (k - j)) })
      }
      gates.push({ name: 'H', target: j })
    }
  }
  for (let i = 0; i < Math.floor(nQubits / 2); i += 1) {
    gates.push({ name: 'SWAP', q1: i, q2: nQubits - i - 1 })
  }
  return gates
}

function buildShorVisualCircuit(nQubits) {
  const gates = []
  const period = Math.max(2, nQubits)
  for (let q = 0; q < nQubits; q += 1) gates.push({ name: 'H', target: q })
  for (let q = 0; q < nQubits; q += 1) {
    const theta = (2 * Math.PI) / (period * (q + 1))
    gates.push({ name: 'P', target: q, theta })
  }
  return [...gates, ...buildQftCircuit(nQubits, true)]
}

function SimulatorPage() {
  const [nQubits, setNQubits] = useState(2)
  const [selectedGate, setSelectedGate] = useState('H')
  const [circuit, setCircuit] = useState([])
  const [noiseEnabled, setNoiseEnabled] = useState(false)
  const [noiseStrength, setNoiseStrength] = useState(0.05)
  const [algorithm, setAlgorithm] = useState('custom')
  const [result, setResult] = useState(defaultResult)
  const [currentStep, setCurrentStep] = useState(0)
  const [lastGate, setLastGate] = useState(null)
  const [status, setStatus] = useState('Ready')
  const [scrubPreviewStep, setScrubPreviewStep] = useState(0)
  const wsRef = useRef(null)

  const mappedGates = useMemo(
    () =>
      [...circuit]
        .sort((a, b) => a.step - b.step)
        .map((item) => {
          if (item.name === 'CNOT') {
            const control = item.target > 0 ? item.target - 1 : 0
            return { name: 'CNOT', control, target: item.target }
          }
          if (item.name === 'P') {
            return { name: 'P', target: item.target, theta: Math.PI / 4 }
          }
          return { name: item.name, target: item.target }
        }),
    [circuit]
  )

  const algorithmGates = useMemo(() => {
    if (algorithm === 'grover') return buildGroverCircuit(nQubits, 1)
    if (algorithm === 'qft') return buildQftCircuit(nQubits, false)
    if (algorithm === 'shor') return buildShorVisualCircuit(nQubits)
    return []
  }, [algorithm, nQubits])

  const executionGates = algorithm === 'custom' ? mappedGates : algorithmGates
  const timelineGates = executionGates

  const closeStream = () => {
    if (wsRef.current && wsRef.current.readyState < 2) {
      wsRef.current.close()
    }
    wsRef.current = null
  }

  useEffect(() => {
    return () => {
      closeStream()
    }
  }, [])

  useEffect(() => {
    closeStream()
    setCurrentStep(0)
    setScrubPreviewStep(0)
    setLastGate(null)
    setResult(makeZeroResult(nQubits))
    setStatus('Qubit count changed; state reset.')
  }, [nQubits])

  useEffect(() => {
    setScrubPreviewStep(currentStep)
  }, [currentStep])

  const onDropGate = (event, target, step) => {
    let gateName = selectedGate
    let movedFrom = null

    if (event?.dataTransfer) {
      const payload = event.dataTransfer.getData('application/x-quantum-gate')
      if (payload) {
        try {
          const parsed = JSON.parse(payload)
          gateName = parsed.name || gateName
          if (parsed.source === 'circuit') {
            movedFrom = { target: parsed.fromTarget, step: parsed.fromStep }
          }
        } catch {
          // Ignore malformed drag payload and fallback to selected gate.
        }
      }
    }

    setCircuit((prev) => {
      const withoutDestination = prev.filter((g) => !(g.target === target && g.step === step))
      const withoutOrigin = movedFrom
        ? withoutDestination.filter((g) => !(g.target === movedFrom.target && g.step === movedFrom.step))
        : withoutDestination
      return [...withoutOrigin, { name: gateName, target, step }]
    })
    setSelectedGate(gateName)
  }

  const onRemoveGate = (target, step) => {
    setCircuit((prev) => prev.filter((g) => !(g.target === target && g.step === step)))
  }

  const runCustom = async () => {
    const payload = {
      n_qubits: nQubits,
      gates: executionGates,
      noise_enabled: noiseEnabled,
      noise_strength: noiseStrength,
    }
    const data = await simulationApi.runSimulation(payload)
    setResult(clampStateForQubits(data, nQubits))
    setCurrentStep(executionGates.length)
    setLastGate(executionGates[executionGates.length - 1] || { name: 'INIT' })
  }

  const runAlgorithm = async () => {
    const payload = {
      n_qubits: nQubits,
      noise_enabled: noiseEnabled,
      noise_strength: noiseStrength,
      marked_state: 1,
    }
    let data
    if (algorithm === 'grover') data = await simulationApi.runGrover(payload)
    else if (algorithm === 'qft') data = await simulationApi.runQft(payload)
    else data = await simulationApi.runShor(payload)

    setResult(clampStateForQubits(data, nQubits))
    setCurrentStep(data.gates?.length || 0)
    setLastGate((data.gates && data.gates[data.gates.length - 1]) || { name: 'INIT' })
    if (data.gates) {
      const normalized = data.gates
        .slice(0, TOTAL_STEPS)
        .map((gate, index) => ({ name: gate.name, target: gate.target ?? 0, step: index }))
      setCircuit(normalized)
    }
  }

  const handleRun = async () => {
    try {
      setStatus('Running simulation...')
      closeStream()
      if (algorithm === 'custom') await runCustom()
      else await runAlgorithm()
      setStatus('Simulation complete.')
    } catch (error) {
      setStatus(`Simulation failed: ${error?.message || 'Unknown error'}`)
    }
  }

  const handleStream = () => {
    closeStream()
    setStatus('Streaming simulation...')
    const socket = createSimulationSocket({
      onStep: (frame) => {
        setResult(
          clampStateForQubits(
            {
              state_vector: frame.state_vector,
              probabilities: frame.probabilities,
              bloch_coordinates: frame.bloch_coordinates,
            },
            nQubits
          )
        )
        setCurrentStep(frame.step || 0)
        setLastGate(frame.gate || null)
      },
      onComplete: () => {
        setStatus('Stream complete.')
      },
      onError: (error) => {
        setStatus(`Stream error: ${JSON.stringify(error.detail || error)}`)
      },
      onClose: () => {
        setStatus((prev) => (prev.includes('error') ? prev : 'Socket closed.'))
      },
    })
    wsRef.current = socket

    socket.onopen = () => {
      socket.send(
        JSON.stringify({
          n_qubits: nQubits,
          gates: executionGates,
          noise_enabled: noiseEnabled,
          noise_strength: noiseStrength,
          step_delay_ms: WS_STEP_DELAY_MS,
        })
      )
    }
  }

  const seekToStep = async (targetStep) => {
    const safeStep = Math.max(0, Math.min(targetStep, executionGates.length))
    closeStream()
    const gatesUntilStep = executionGates.slice(0, safeStep)
    try {
      setStatus(`Seeking to step ${safeStep}/${executionGates.length}...`)
      const data = await simulationApi.runSimulation({
        n_qubits: nQubits,
        gates: gatesUntilStep,
        noise_enabled: noiseEnabled,
        noise_strength: noiseStrength,
      })
      setResult(clampStateForQubits(data, nQubits))
      setCurrentStep(safeStep)
      setLastGate(gatesUntilStep[gatesUntilStep.length - 1] || { name: 'INIT' })
      setStatus(`At step ${safeStep}/${executionGates.length}.`)
    } catch (error) {
      setStatus(`Seek failed: ${error?.message || 'Unknown error'}`)
    }
  }

  const replayToStep = (targetStep) => {
    const safeStep = Math.max(0, Math.min(targetStep, executionGates.length))
    closeStream()
    setStatus(`Replaying to step ${safeStep}/${executionGates.length}...`)
    const socket = createSimulationSocket({
      onStep: (frame) => {
        setResult(
          clampStateForQubits(
            {
              state_vector: frame.state_vector,
              probabilities: frame.probabilities,
              bloch_coordinates: frame.bloch_coordinates,
            },
            nQubits
          )
        )
        setCurrentStep(frame.step || 0)
        setLastGate(frame.gate || null)
      },
      onComplete: () => {
        setStatus(`Replay complete at step ${safeStep}.`)
      },
      onError: (error) => {
        setStatus(`Replay error: ${JSON.stringify(error.detail || error)}`)
      },
    })
    wsRef.current = socket
    socket.onopen = () => {
      socket.send(
        JSON.stringify({
          n_qubits: nQubits,
          gates: executionGates.slice(0, safeStep),
          noise_enabled: noiseEnabled,
          noise_strength: noiseStrength,
          step_delay_ms: WS_STEP_DELAY_MS,
        })
      )
    }
  }

  const handlePause = () => {
    closeStream()
    setStatus('Paused.')
  }

  const handleReset = () => {
    closeStream()
    setCircuit([])
    setCurrentStep(0)
    setLastGate(null)
    setResult(makeZeroResult(nQubits))
    setStatus('Reset complete.')
  }

  const handleSaveCircuit = () => {
    const payload = {
      nQubits,
      circuit,
      algorithm,
      noiseEnabled,
      noiseStrength,
    }
    localStorage.setItem('quantum-simulator-circuit', JSON.stringify(payload))
    setStatus('Circuit saved locally.')
  }

  const handleLoadCircuit = () => {
    const raw = localStorage.getItem('quantum-simulator-circuit')
    if (!raw) {
      setStatus('No saved circuit found.')
      return
    }
    const saved = JSON.parse(raw)
    setNQubits(saved.nQubits || 2)
    setCircuit(saved.circuit || [])
    setAlgorithm(saved.algorithm || 'custom')
    setNoiseEnabled(Boolean(saved.noiseEnabled))
    setNoiseStrength(Number(saved.noiseStrength) || 0)
    setStatus('Circuit loaded.')
  }

  return (
    <div className="min-h-screen p-4 text-slate-100 md:p-6">
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4 rounded-xl border border-slate-700 bg-slate-950/70 p-4 panel-hover"
      >
        <h1 className="glow-text text-xl font-semibold text-cyan-100 md:text-2xl">Quantum Algorithm Visual Simulator</h1>
        <p className="mt-1 text-xs text-slate-300 md:text-sm">
          Build circuits, stream execution, and inspect Bloch/state/probability views in real time.
        </p>
        <p className="mt-2 text-xs text-emerald-300">{status}</p>
      </motion.header>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[280px_1fr_330px]">
        <div className="space-y-4">
          <ControlPanel
            nQubits={nQubits}
            setNQubits={setNQubits}
            noiseEnabled={noiseEnabled}
            setNoiseEnabled={setNoiseEnabled}
            noiseStrength={noiseStrength}
            setNoiseStrength={setNoiseStrength}
            onRun={handleRun}
            onStream={handleStream}
            onPause={handlePause}
            onReset={handleReset}
            onSave={handleSaveCircuit}
            onLoad={handleLoadCircuit}
            algorithm={algorithm}
            setAlgorithm={setAlgorithm}
          />
          <GatePalette onSelectGate={setSelectedGate} selectedGate={selectedGate} />
        </div>

        <main className="space-y-4">
          <CircuitBuilder
            nQubits={nQubits}
            steps={TOTAL_STEPS}
            circuit={circuit}
            onDropGate={onDropGate}
            onRemoveGate={onRemoveGate}
          />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <BlochSphere blochCoordinates={result.bloch_coordinates} />
            <StateVectorPanel stateVector={result.state_vector} />
          </div>
          <StepScrubber
            maxStep={executionGates.length}
            currentStep={scrubPreviewStep}
            onPreviewStep={setScrubPreviewStep}
            onCommitStep={seekToStep}
            onReplayStep={replayToStep}
          />
          <AlgorithmTimeline mode={algorithm} gates={timelineGates} currentStep={currentStep} />
          <ProbabilityChart probabilities={result.probabilities} />
        </main>

        <AIInsights
          stateVector={result.state_vector}
          probabilities={result.probabilities}
          lastGate={lastGate}
          step={currentStep}
          mode={algorithm}
          totalSteps={executionGates.length}
        />
      </div>
    </div>
  )
}

export default SimulatorPage
