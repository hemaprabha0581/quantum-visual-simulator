import { motion } from 'framer-motion'

const gateDefs = [
  { name: 'H', color: 'from-cyan-400 to-blue-500', label: 'Hadamard' },
  { name: 'X', color: 'from-fuchsia-400 to-pink-500', label: 'Pauli-X' },
  { name: 'Y', color: 'from-amber-400 to-orange-500', label: 'Pauli-Y' },
  { name: 'Z', color: 'from-violet-400 to-purple-500', label: 'Pauli-Z' },
  { name: 'S', color: 'from-lime-400 to-emerald-500', label: 'Phase-S' },
  { name: 'T', color: 'from-sky-400 to-indigo-500', label: 'Phase-T' },
  { name: 'P', color: 'from-rose-400 to-red-500', label: 'Phase(theta)' },
  { name: 'CNOT', color: 'from-blue-400 to-violet-500', label: 'Controlled-NOT' },
]

function GatePalette({ onSelectGate, selectedGate }) {
  const onDragStart = (event, gateName) => {
    event.dataTransfer.setData(
      'application/x-quantum-gate',
      JSON.stringify({ source: 'palette', name: gateName })
    )
    event.dataTransfer.effectAllowed = 'copy'
    onSelectGate(gateName)
  }

  return (
    <section className="glass neon-border rounded-xl p-4">
      <h3 className="mb-3 text-sm font-semibold tracking-wide text-cyan-200">Gate Palette</h3>
      <div className="grid grid-cols-2 gap-2">
        {gateDefs.map((gate) => {
          const active = selectedGate === gate.name
          return (
            <motion.button
              key={gate.name}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelectGate(gate.name)}
              draggable
              onDragStart={(event) => onDragStart(event, gate.name)}
              className={`rounded-lg border px-3 py-2 text-left transition ${
                active
                  ? 'border-cyan-200 bg-cyan-500/20'
                  : 'border-slate-700 bg-slate-900/80 hover:border-cyan-400/60'
              }`}
            >
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br ${gate.color} text-sm font-bold text-slate-950`}
              >
                {gate.name === 'CNOT' ? 'CX' : gate.name}
              </span>
              <p className="mt-1 text-xs text-slate-300">{gate.label}</p>
            </motion.button>
          )
        })}
      </div>
    </section>
  )
}

export default GatePalette
