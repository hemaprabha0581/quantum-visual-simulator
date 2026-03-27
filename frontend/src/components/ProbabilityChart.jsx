import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

function ProbabilityChart({ probabilities }) {
  return (
    <section className="glass neon-border rounded-xl p-4">
      <header className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wide text-cyan-200">Probability Histogram</h3>
        <span className="text-xs text-slate-300">Measurement distribution</span>
      </header>
      <div className="h-[250px] rounded-lg border border-slate-700/80 bg-slate-950/80 p-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={probabilities}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="state" stroke="#93c5fd" />
            <YAxis stroke="#93c5fd" domain={[0, 1]} />
            <Tooltip
              contentStyle={{ background: '#0f172a', border: '1px solid #334155' }}
              labelStyle={{ color: '#cbd5e1' }}
            />
            <Bar dataKey="value" fill="#22d3ee" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

export default ProbabilityChart
