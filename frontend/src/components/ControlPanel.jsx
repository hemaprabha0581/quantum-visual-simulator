import { motion } from 'framer-motion'

const Button = ({ children, onClick, disabled, styleType = 'primary' }) => {
  const classes =
    styleType === 'primary'
      ? 'border-cyan-300/60 bg-cyan-500/20 hover:bg-cyan-500/30'
      : styleType === 'danger'
        ? 'border-rose-300/60 bg-rose-500/20 hover:bg-rose-500/30'
        : 'border-slate-600 bg-slate-800/80 hover:bg-slate-700/90'
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      disabled={disabled}
      className={`w-full rounded-lg border px-3 py-2 text-sm font-medium text-slate-100 transition disabled:cursor-not-allowed disabled:opacity-50 ${classes}`}
    >
      {children}
    </motion.button>
  )
}

function ControlPanel({
  nQubits,
  setNQubits,
  noiseEnabled,
  setNoiseEnabled,
  noiseStrength,
  setNoiseStrength,
  onRun,
  onStream,
  onPause,
  onReset,
  onSave,
  onLoad,
  algorithm,
  setAlgorithm,
}) {
  return (
    <section className="glass neon-border panel-hover rounded-xl p-4">
      <h3 className="mb-3 text-sm font-semibold tracking-wide text-cyan-200">Controls</h3>
      <div className="space-y-3">
        <label className="block text-xs text-slate-300">
          Qubits ({nQubits})
          <input
            type="range"
            min={1}
            max={6}
            value={nQubits}
            onChange={(e) => setNQubits(Number(e.target.value))}
            className="mt-1 w-full accent-cyan-400"
          />
        </label>

        <label className="block text-xs text-slate-300">
          Algorithm
          <select
            value={algorithm}
            onChange={(e) => setAlgorithm(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-600 bg-slate-900 p-2 text-xs"
          >
            <option value="custom">Custom Circuit</option>
            <option value="grover">Grover</option>
            <option value="qft">QFT</option>
            <option value="shor">Shor (Simplified)</option>
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={noiseEnabled}
            onChange={(e) => setNoiseEnabled(e.target.checked)}
            className="accent-cyan-400"
          />
          Enable Noise
        </label>

        <label className="block text-xs text-slate-300">
          Noise Strength ({noiseStrength.toFixed(2)})
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={noiseStrength}
            onChange={(e) => setNoiseStrength(Number(e.target.value))}
            className="mt-1 w-full accent-fuchsia-400"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <Button onClick={onRun}>Run</Button>
          <Button onClick={onStream} styleType="secondary">Animate</Button>
          <Button onClick={onPause} styleType="secondary">Pause</Button>
          <Button onClick={onReset} styleType="danger">Reset</Button>
          <Button onClick={onSave} styleType="secondary">Save Circuit</Button>
          <Button onClick={onLoad} styleType="secondary">Load Circuit</Button>
        </div>
      </div>
    </section>
  )
}

export default ControlPanel
