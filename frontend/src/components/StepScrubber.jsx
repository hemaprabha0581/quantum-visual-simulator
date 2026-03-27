import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

function StepScrubber({ maxStep, currentStep, onPreviewStep, onCommitStep, onReplayStep }) {
  const [localStep, setLocalStep] = useState(currentStep)

  useEffect(() => {
    setLocalStep(currentStep)
  }, [currentStep])

  const clamped = Math.min(Math.max(localStep, 0), maxStep)

  return (
    <section className="glass neon-border panel-hover rounded-xl p-4">
      <header className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wide text-cyan-200">Step Scrubber</h3>
        <span className="text-xs text-slate-300">
          Step {clamped}/{maxStep}
        </span>
      </header>

      <input
        type="range"
        min={0}
        max={maxStep}
        value={clamped}
        onChange={(e) => {
          const next = Number(e.target.value)
          setLocalStep(next)
          onPreviewStep(next)
        }}
        onMouseUp={() => onCommitStep(clamped)}
        onTouchEnd={() => onCommitStep(clamped)}
        className="w-full accent-cyan-400"
      />

      <div className="mt-3 grid grid-cols-3 gap-2">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => onCommitStep(Math.max(clamped - 1, 0))}
          className="rounded-md border border-slate-600 bg-slate-800/80 px-2 py-1 text-xs text-slate-100"
        >
          Prev
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => onCommitStep(Math.min(clamped + 1, maxStep))}
          className="rounded-md border border-slate-600 bg-slate-800/80 px-2 py-1 text-xs text-slate-100"
        >
          Next
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => onReplayStep(clamped)}
          className="rounded-md border border-cyan-300/60 bg-cyan-500/20 px-2 py-1 text-xs text-cyan-100"
        >
          Replay
        </motion.button>
      </div>
    </section>
  )
}

export default StepScrubber
