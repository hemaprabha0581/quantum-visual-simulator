function amplitudeSummary(stateVector, maxItems = 4) {
  return stateVector
    .map((amp, i) => ({
      idx: i,
      mag: Math.sqrt(amp.re * amp.re + amp.im * amp.im),
    }))
    .sort((a, b) => b.mag - a.mag)
    .slice(0, maxItems)
}

function gateNarrative(lastGate, mode) {
  const name = lastGate?.name
  if (!name) return 'Initialize qubits in |0> state.'
  if (mode === 'grover' && name === 'H') return 'Grover setup: preparing a uniform search superposition.'
  if (mode === 'qft' && name === 'CP') return 'QFT phase accumulation: controlled phase rotation applied.'
  if (mode === 'shor' && name === 'P') return 'Shor visual period encoding: relative phase carries periodicity.'
  if (name === 'H') return 'Hadamard creates superposition, spreading amplitude.'
  if (name === 'X') return 'Pauli-X flips computational basis states.'
  if (name === 'Y') return 'Pauli-Y rotates with phase shift around Y-axis.'
  if (name === 'Z') return 'Pauli-Z applies phase inversion on |1>.'
  if (name === 'CNOT') return 'CNOT entangles control and target qubits.'
  if (name === 'P') return 'Phase gate shifts relative phase by theta.'
  if (name === 'ORACLE') return 'Oracle marks the target candidate by phase inversion.'
  if (name === 'DIFFUSION') return 'Diffusion amplifies marked-state probability.'
  return `Applied ${name} gate.`
}

function AIInsights({ stateVector, probabilities, lastGate, step, mode, totalSteps }) {
  const topStates = amplitudeSummary(stateVector)
  const likely = [...probabilities].sort((a, b) => b.value - a.value)[0]

  return (
    <aside className="glass neon-border h-full rounded-xl p-4">
      <h3 className="mb-3 text-sm font-semibold tracking-wide text-cyan-200">AI Insights</h3>
      <div className="space-y-4 text-sm text-slate-200">
        <div className="rounded-lg border border-slate-700 bg-slate-900/70 p-3">
          <p className="text-xs uppercase tracking-wide text-slate-400">Algorithm Mode</p>
          <p className="mt-1 font-medium text-cyan-100">{mode}</p>
          <p className="mt-2 text-xs text-slate-300">
            Step {step}{totalSteps ? `/${totalSteps}` : ''}: {gateNarrative(lastGate, mode)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-700 bg-slate-900/70 p-3">
          <p className="text-xs uppercase tracking-wide text-slate-400">State Interpretation</p>
          <p className="mt-1 text-xs text-slate-300">
            Highest measurement likelihood: <span className="font-semibold text-emerald-300">{likely?.state ?? '000'}</span>{' '}
            ({((likely?.value ?? 0) * 100).toFixed(2)}%)
          </p>
          <div className="mt-2 space-y-1">
            {topStates.map((item) => (
              <p key={item.idx} className="text-xs text-slate-300">
                |{item.idx.toString(2).padStart(Math.max(1, Math.log2(stateVector.length)), '0')}
                {'>'} amplitude magnitude:
                {' '}<span className="text-cyan-200">{item.mag.toFixed(4)}</span>
              </p>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-700 bg-slate-900/70 p-3">
          <p className="text-xs uppercase tracking-wide text-slate-400">Prediction</p>
          <p className="mt-1 text-xs text-slate-300">
            If measured now, the simulator predicts state <span className="font-semibold text-amber-300">{likely?.state ?? '000'}</span>
            {' '}as the dominant output.
          </p>
        </div>
      </div>
    </aside>
  )
}

export default AIInsights
