import { useState } from 'react'
import { motion } from 'framer-motion'

function EmptyCell({ q, t, onDropGate, isActive, onCellDragOver, onCellDragLeave }) {
  const handleDrop = (event) => {
    event.preventDefault()
    onDropGate(event, q, t)
    onCellDragLeave()
  }

  return (
    <button
      onClick={() => onDropGate(null, q, t)}
      onDragOver={(event) => onCellDragOver(event, q, t)}
      onDragLeave={onCellDragLeave}
      onDrop={handleDrop}
      className={`h-12 rounded-md border bg-slate-950/50 transition hover:bg-slate-900/90 ${
        isActive ? 'border-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.5)]' : 'border-slate-700/80 hover:border-cyan-400/60'
      }`}
      title={`Qubit ${q}, Step ${t}`}
    />
  )
}

function GateCell({ gate, onRemove, isActive, onDropGate, onCellDragOver, onCellDragLeave }) {
  const gateLabel = gate.name === 'CNOT' ? 'CX' : gate.name
  const handleDragStart = (event) => {
    event.dataTransfer.setData(
      'application/x-quantum-gate',
      JSON.stringify({
        source: 'circuit',
        name: gate.name,
        fromTarget: gate.target,
        fromStep: gate.step,
      })
    )
    event.dataTransfer.effectAllowed = 'move'
  }

  const handleDrop = (event) => {
    event.preventDefault()
    onDropGate(event, gate.target, gate.step)
    onCellDragLeave()
  }

  return (
    <motion.button
      layout
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.94 }}
      draggable
      onDragStart={handleDragStart}
      onDragOver={(event) => onCellDragOver(event, gate.target, gate.step)}
      onDragLeave={onCellDragLeave}
      onDrop={handleDrop}
      onClick={onRemove}
      className={`h-12 rounded-md border bg-cyan-400/15 font-semibold text-cyan-100 shadow-[0_0_12px_rgba(56,189,248,0.3)] ${
        isActive ? 'border-cyan-100' : 'border-cyan-300/60'
      }`}
      title="Drag to move or click to remove"
    >
      {gateLabel}
    </motion.button>
  )
}

function CircuitBuilder({ nQubits, steps, circuit, onDropGate, onRemoveGate }) {
  const timeAxis = Array.from({ length: steps }, (_, i) => i)
  const qubits = Array.from({ length: nQubits }, (_, i) => i)
  const [activeCell, setActiveCell] = useState(null)

  const onCellDragOver = (event, q, t) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setActiveCell(`${q}-${t}`)
  }

  const onCellDragLeave = () => {
    setActiveCell(null)
  }

  const isCellActive = (q, t) => activeCell === `${q}-${t}`

  return (
    <section className="glass neon-border rounded-xl p-4">
      <header className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wide text-cyan-200">Quantum Circuit Builder</h3>
        <span className="text-xs text-slate-300">IBM-style grid (drag gates to place/move)</span>
      </header>
      <div className="overflow-x-auto">
        <div className="min-w-[640px] space-y-2">
          <div className="grid grid-cols-[90px_repeat(16,minmax(0,1fr))] gap-2">
            <div />
            {timeAxis.map((step) => (
              <div key={`th-${step}`} className="text-center text-xs text-slate-400">
                t{step + 1}
              </div>
            ))}
          </div>

          {qubits.map((q) => (
            <div key={`row-${q}`} className="grid grid-cols-[90px_repeat(16,minmax(0,1fr))] items-center gap-2">
              <div className="text-xs font-medium text-slate-300">q[{q}]</div>
              {timeAxis.map((t) => {
                const gate = circuit.find((item) => item.target === q && item.step === t)
                return (
                  <div key={`${q}-${t}`} className="relative">
                    <div className="absolute top-1/2 left-0 right-0 -z-10 h-px bg-cyan-400/40 shadow-[0_0_12px_rgba(34,211,238,0.6)]" />
                    {gate ? (
                      <GateCell
                        gate={gate}
                        onRemove={() => onRemoveGate(q, t)}
                        isActive={isCellActive(q, t)}
                        onDropGate={onDropGate}
                        onCellDragOver={onCellDragOver}
                        onCellDragLeave={onCellDragLeave}
                      />
                    ) : (
                      <EmptyCell
                        q={q}
                        t={t}
                        onDropGate={onDropGate}
                        isActive={isCellActive(q, t)}
                        onCellDragOver={onCellDragOver}
                        onCellDragLeave={onCellDragLeave}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default CircuitBuilder
