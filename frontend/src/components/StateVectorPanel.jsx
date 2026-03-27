function StateVectorPanel({ stateVector }) {
  return (
    <section className="glass neon-border rounded-xl p-4">
      <header className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wide text-cyan-200">State Vector</h3>
        <span className="text-xs text-slate-300">Complex amplitudes</span>
      </header>
      <div className="max-h-[250px] overflow-y-auto rounded-lg border border-slate-700/80 bg-slate-950/80 p-3">
        <div className="space-y-1 font-mono text-xs">
          {stateVector.map((amp, idx) => (
            <div key={`amp-${idx}`} className="flex justify-between text-slate-300">
              <span>
                |{idx.toString(2).padStart(Math.max(1, Math.log2(stateVector.length)), '0')}
                {'>'}
              </span>
              <span className="text-cyan-200">
                {amp.re.toFixed(4)} {amp.im >= 0 ? '+' : '-'} {Math.abs(amp.im).toFixed(4)}i
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default StateVectorPanel
