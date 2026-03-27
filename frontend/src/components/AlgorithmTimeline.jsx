function formatGateLabel(gate) {
  if (!gate) return 'INIT'
  if (gate.name === 'CP') return `CP(${(gate.theta ?? 0).toFixed(2)}) c${gate.control}->t${gate.target}`
  if (gate.name === 'CNOT') return `CNOT c${gate.control}->t${gate.target}`
  if (gate.name === 'SWAP') return `SWAP q${gate.q1}<->q${gate.q2}`
  if (gate.name === 'P') return `P(${(gate.theta ?? 0).toFixed(2)}) q${gate.target}`
  if (typeof gate.target === 'number') return `${gate.name} q${gate.target}`
  return gate.name
}

function describeAlgorithmStep(mode, gate, index, totalSteps) {
  if (!gate) return 'Initialize quantum register in |0...0>.'
  if (mode === 'grover') {
    if (gate.name === 'H') return 'Create equal superposition over all candidates.'
    if (gate.name === 'ORACLE') return 'Mark the searched item with a phase flip.'
    if (gate.name === 'DIFFUSION') return 'Reflect amplitudes around mean to amplify target.'
  }
  if (mode === 'qft') {
    if (gate.name === 'H') return 'Spread basis state into phase-sensitive superposition.'
    if (gate.name === 'CP') return 'Encode relative phase correlation between qubits.'
    if (gate.name === 'SWAP') return 'Reverse qubit order to finish canonical QFT output.'
  }
  if (mode === 'shor') {
    if (gate.name === 'H') return 'Prepare counting register superposition.'
    if (gate.name === 'P') return 'Imprint periodic phase from modular structure.'
    if (gate.name === 'CP' || gate.name === 'SWAP') return 'Inverse-QFT stage reveals period information.'
  }
  if (gate.name === 'INIT') return 'Initial state prepared.'
  return `Execute gate ${formatGateLabel(gate)} (${index + 1}/${totalSteps}).`
}

function AlgorithmTimeline({ mode, gates, currentStep }) {
  const isAlgorithmMode = mode !== 'custom'
  const activeGateIndex = Math.max(0, currentStep - 1)

  return (
    <section className="glass neon-border panel-hover rounded-xl p-4">
      <header className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wide text-cyan-200">Algorithm Step Execution</h3>
        <span className="text-xs text-slate-300">
          {isAlgorithmMode ? `${mode.toUpperCase()} timeline` : 'Custom circuit timeline'}
        </span>
      </header>
      <div className="max-h-[230px] space-y-2 overflow-y-auto rounded-lg border border-slate-700/80 bg-slate-950/80 p-3">
        {gates.length === 0 ? (
          <p className="text-xs text-slate-400">Add gates or choose an algorithm to see step execution.</p>
        ) : (
          gates.map((gate, idx) => {
            const isActive = idx === activeGateIndex
            const isDone = idx < activeGateIndex
            return (
              <div
                key={`algo-step-${idx}-${gate.name}`}
                className={`rounded-md border p-2 transition ${
                  isActive
                    ? 'border-cyan-300 bg-cyan-500/15'
                    : isDone
                      ? 'border-emerald-400/40 bg-emerald-500/10'
                      : 'border-slate-700 bg-slate-900/80'
                }`}
              >
                <p className="text-xs font-semibold text-slate-100">
                  Step {idx + 1}: {formatGateLabel(gate)}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  {describeAlgorithmStep(mode, gate, idx, gates.length)}
                </p>
              </div>
            )
          })
        )}
      </div>
    </section>
  )
}

export default AlgorithmTimeline
