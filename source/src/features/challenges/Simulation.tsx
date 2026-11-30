import { useEffect, useState } from 'react'
import { Check, Pause, Play, RotateCcw, Target } from 'lucide-react'
import { nf } from '../../app/format'
import { Plot } from '../../components/Plot'
import { initialParameters, simulations, type Series } from '../../game/simulations'
import type { SimulationChallenge } from '../../game/types'
import type { CheckProps } from './shared'

export function SimulationEditor({ challenge, busy, onCheck }: CheckProps & { challenge: SimulationChallenge }) {
  const sim = simulations[challenge.model]
  const [values, setValues] = useState(() => initialParameters(sim))
  const [saved, setSaved] = useState<Series | null>(null)
  const [step, setStep] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const view = sim.view(values)
  const curve = view.plot?.series.find((s) => !s.dashed && !s.pointsOnly)
  const maxTime = view.plot?.xMax ?? 0
  const active = playing && step !== maxTime
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => {
      setStep((current) => Math.min((current ?? 0) + 1, maxTime))
    }, 240)
    return () => clearInterval(timer)
  }, [active, maxTime])
  const plot = view.plot && {
    ...view.plot,
    series: [...view.plot.series, ...(saved ? [saved] : [])],
    marker: step === null ? view.plot.marker : curve?.points[step] ?? view.plot.marker,
  }
  function valueFor(id: string, value: number) { setValues((old) => ({ ...old, [id]: value })) }
  return <section className="workspace panel simulation-workspace">
    <div className="workspace-title"><div><span className="small-label">НАУКОВИЙ ПУЛЬТ</span><h2>{sim.title}</h2></div></div>
    <div className="experiment-target"><Target size={18} /><span>{sim.rule}</span></div>
    <div className="sim-metrics">{view.metrics.map((entry) => <div key={entry.label}><span>{entry.label}</span>
      <strong>{nf.format(entry.value)} <small>{entry.unit}</small></strong></div>)}</div>
    {plot && <Plot data={plot} />}
    {(curve || plot?.playback) && <div className="simulation-options">
      {plot?.playback && <><button className="button button-quiet" onClick={() => {
        if (active) setPlaying(false)
        else { if (step === null || step === maxTime) setStep(0); setPlaying(true) }
      }}>{active ? <Pause size={16} /> : <Play size={16} />}{active ? 'Пауза' : 'Відтворити модель'}</button>
        {step !== null && <span className="tag">Крок {step} / {maxTime}</span>}</>}
      {curve && <button className="button button-quiet" onClick={() => setSaved(saved ? null : { ...curve, name: 'Збережена крива', color: '#9783ff', dashed: true })}>
        {saved ? 'Прибрати порівняння' : 'Зберегти криву для порівняння'}</button>}
    </div>}
    <div className="sim-sliders">
      {sim.controls.map(({ id, label, unit, min, max, step }) => <label key={id}>
        <span>{label}<output>{nf.format(values[id])} {unit}</output></span>
        <input type="range" aria-label={label} min={min} max={max} step={step} value={values[id]} onChange={(event) => valueFor(id, Number(event.target.value))} />
        <span className="range-ends"><small>{nf.format(min)}</small><small>{nf.format(max)} {unit}</small></span>
      </label>)}
    </div>
    <div className="workspace-actions">
      <button className="button button-primary" disabled={busy} onClick={() => void onCheck(sim.passes(values))}><Check size={18} />Перевірити експеримент</button>
      <button className="button button-quiet" onClick={() => { setValues(initialParameters(sim)); setSaved(null); setPlaying(false); setStep(null) }}><RotateCcw size={16} />Скинути</button>
    </div>
  </section>
}
