import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, Check, GripVertical, RotateCcw } from 'lucide-react'
import { nf } from '../../app/format'
import { Plot } from '../../components/Plot'
import { mean } from '../../game/science'
import type { Base } from '../../game/science'
import type { DataChallenge, Json, MatchChallenge, OrderChallenge, PredictionChallenge, SequenceChallenge } from '../../game/types'
import { matchesAssignments, sameOrder, sameSelection } from '../../game/validation'
import { execute, executionMessages } from '../../workers/execute'
import type { CheckProps } from './shared'

export function SequenceEditor({ challenge, busy, onCheck }: CheckProps & { challenge: SequenceChallenge }) {
  const [values, setValues] = useState(() => [...challenge.initial])
  const [selected, setSelected] = useState(() => challenge.initial.indexOf('?'))
  const cells = [...challenge.initial]
  const total = values.filter((c) => c !== '?').length
  function choose(base: Base) {
    if (selected < 0 || busy) return
    const next = values.map((c, i) => i === selected ? base : c)
    setValues(next)
    const after = next.findIndex((c, index) => c === '?' && index > selected)
    const first = next.indexOf('?')
    setSelected(after !== -1 ? after : first >= 0 ? first : selected)
  }
  return <section className="workspace panel sequence-workspace" onKeyDown={(event) => {
    const base = event.key.toUpperCase() as Base
    if (!event.metaKey && !event.ctrlKey && challenge.bases.includes(base)) { event.preventDefault(); choose(base) }
  }}>
    <div className="workspace-title"><div><span className="small-label">ГЕНОМНИЙ СКАНЕР</span><h2>Редактор послідовності</h2></div><span className="tag">{total} / {cells.length} основ</span></div>
    <div className="sequence-readout">
      <div className="sequence-label">{challenge.sourceLabel}</div>
      <div className="bases-grid" style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}>
        {[...challenge.source].map((base, i) => <span key={i} className={`base base-${base} reference-base`}>{base}</span>)}
        {cells.map((_, i) => <span className="base-bond" key={'bond-' + i} aria-hidden="true" />)}
        {cells.map((c, i) => c === '?' ? <button className={`base base-${values[i]} base-editable ${i === selected ? 'base-current' : ''}`}
          key={'input-' + i} type="button" aria-label={`Позиція ${i + 1}: ${values[i] === '?' ? 'порожня' : values[i]}`}
          aria-pressed={i === selected} onClick={() => setSelected(i)}>{values[i] === '?' ? '·' : values[i]}</button>
          : <span key={'input-' + i} className={`base base-${c} base-fixed`}>{c}</span>)}
      </div>
      <div className="sequence-label sequence-output">{challenge.outputLabel}</div>
    </div>
    <div className="sequence-tools">
      <span className="small-label">ДОДАТИ ОСНОВУ</span>
      <div className="base-palette">{challenge.bases.map((base) => <button className={`base base-${base}`} type="button" key={base} onClick={() => choose(base)}>{base}</button>)}</div>
      <button className="icon-button" type="button" aria-label="Скинути послідовність" title="Скинути послідовність" onClick={() => { setValues([...challenge.initial]); setSelected(challenge.initial.indexOf('?')) }}><RotateCcw size={17} /></button>
    </div>
    <div className="composition" aria-label="Склад зібраної послідовності">
      {challenge.bases.map((base) => <span key={base} className={`base-chip base-${base}`}><strong>{base}</strong>{values.filter((v) => v === base).length}</span>)}
      <span>GC <strong>{nf.format(total ? 100 * values.filter((v) => v === 'G' || v === 'C').length / total : 0)}%</strong></span>
    </div>
    <div className="workspace-actions"><button className="button button-primary" disabled={busy || total !== values.length} onClick={() => void onCheck(values.join('') === challenge.expected)}>
      <Check size={18} /> Перевірити ланцюг</button></div>
  </section>
}

export function MatchingEditor({ challenge, busy, onCheck }: CheckProps & { challenge: MatchChallenge }) {
  const [assignments, setAssignments] = useState<Record<string, string>>({})
  const dragged = useRef<string | null>(null)
  function assign(slot: string, item: string) {
    if (item && !challenge.items.some((choice) => choice.id === item)) return
    setAssignments((old) => {
      const values = Object.fromEntries(Object.entries(old).filter(([key, value]) => key !== slot && value !== item))
      return item ? { ...values, [slot]: item } : values
    })
  }
  function drop(slot: string, event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    if (dragged.current) assign(slot, dragged.current)
    dragged.current = null
  }
  return <section className="workspace panel">
    <div className="workspace-title"><div><span className="small-label">РОЗПОДІЛ ЗАПИСІВ</span><h2>Зіставлення</h2></div><span className="tag">{Object.keys(assignments).length} / {challenge.slots.length}</span></div>
    <p className="workspace-description">Перетягни елемент у поле або вибери його зі списку.</p>
    <div className="drag-pool" aria-label="Доступні елементи">
      {challenge.items.map((item) => <span draggable className={`drag-chip ${Object.values(assignments).includes(item.id) ? 'placed' : ''}`} key={item.id}
        onDragStart={(event) => { dragged.current = item.id; event.dataTransfer.setData('text/plain', item.label); event.dataTransfer.effectAllowed = 'move' }}
        onDragEnd={() => { dragged.current = null }}><GripVertical size={15} />{item.label}</span>)}
    </div>
    <div className="form-stack assignment-list">{challenge.slots.map(({ id, label }) => <label key={id} className="assignment"
      onDragOver={(event) => event.preventDefault()} onDrop={(event) => drop(id, event)}>
      <span>{label}</span>
      <select value={assignments[id] ?? ''} onChange={(event) => assign(id, event.target.value)}>
        <option value="">Вибери елемент</option>
        {challenge.items.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}
      </select></label>)}</div>
    <div className="workspace-actions">
      <button className="button button-primary" disabled={busy || Object.keys(assignments).length !== challenge.slots.length}
        onClick={() => void onCheck(matchesAssignments(assignments, challenge.expected))}><Check size={18} />Перевірити пари</button>
      <button className="button button-quiet" onClick={() => setAssignments({})}>Скинути</button>
    </div>
  </section>
}

export function OrderEditor({ challenge, busy, onCheck }: CheckProps & { challenge: OrderChallenge }) {
  const [order, setOrder] = useState(challenge.steps)
  const dragged = useRef<string | null>(null)
  function move(from: number, to: number) {
    if (from < 0 || to < 0 || to >= order.length || from === to) return
    const next = [...order]
    const [entry] = next.splice(from, 1)
    next.splice(to, 0, entry)
    setOrder(next)
  }
  return <section className="workspace panel">
    <div className="workspace-title"><div><span className="small-label">ПОРЯДОК ВИКОНАННЯ</span><h2>Панель протоколу</h2></div></div>
    <p className="workspace-description">Перетягни рядки або скористайся кнопками переміщення.</p>
    <ol className="order-list">{order.map((step, index) => <li key={step.id} draggable onDragStart={(event) => {
      dragged.current = step.id
      event.dataTransfer.setData('text/plain', step.label)
      event.dataTransfer.effectAllowed = 'move'
    }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
      event.preventDefault()
      move(order.findIndex((entry) => entry.id === dragged.current), index)
      dragged.current = null
    }} onDragEnd={() => { dragged.current = null }}>
      <GripVertical size={18} className="drag-handle" /><span>{step.label}</span>
      <div className="order-controls">
        <button className="icon-button" type="button" aria-label={`Вище: ${step.label}`} onClick={() => move(index, index - 1)} disabled={index === 0}><ArrowUp size={17} /></button>
        <button className="icon-button" type="button" aria-label={`Нижче: ${step.label}`} onClick={() => move(index, index + 1)} disabled={index === order.length - 1}><ArrowDown size={17} /></button>
      </div>
    </li>)}</ol>
    <div className="workspace-actions"><button className="button button-primary" disabled={busy} onClick={() => void onCheck(sameOrder(order.map((step) => step.id), challenge.expected))}><Check size={18} />Перевірити порядок</button>
      <button className="button button-quiet" onClick={() => setOrder(challenge.steps)}>Скинути</button></div>
  </section>
}

function parseAnswer(raw: string, expected: Json) {
  const value = raw.trim()
  if (typeof expected === 'string') return value.startsWith('"') ? JSON.parse(value) as Json : value
  return JSON.parse(typeof expected === 'number' ? value.replace(',', '.') : value) as Json
}

export function PredictionEditor({ challenge, busy, onCheck }: CheckProps & { challenge: PredictionChallenge }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || running) return
    let answer: Json
    try { answer = parseAnswer(value, challenge.expected) } catch {
      setError('Введи значення JavaScript, наприклад 12, true, null або [1, 2].')
      return
    }
    const controller = new AbortController()
    abort.current = controller
    setRunning(true)
    setError('')
    const result = await execute(`function prediction() {\n${challenge.body}\n}`, 'prediction',
      [{ expected: challenge.expected, args: [] }, { expected: answer, args: [] }], controller.signal)
    if (controller.signal.aborted) return
    setRunning(false)
    if (!result.tests[0]?.passed) {
      setError(result.status === 'failed' ? 'Очікуваний вивід місії не збігається з результатом програми.' : executionMessages[result.status])
      return
    }
    await onCheck(result.status === 'passed')
  }
  return <section className="workspace panel">
    <div className="workspace-title"><div><span className="small-label">ЧИТАННЯ ПРОГРАМИ</span><h2>Прогноз виводу</h2></div><span className="tag">JavaScript</span></div>
    <pre className="code-example"><code>{challenge.body}</code></pre>
    <form className="form-stack" onSubmit={(event) => void submit(event)}>
      <label>Очікуваний вивід<input className="mono-input" value={value} onChange={(event) => setValue(event.target.value)} required maxLength={1500}
        autoComplete="off" placeholder="Введи результат виконання" /></label>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="workspace-actions"><button className="button button-primary" disabled={busy || running || !value.trim()}><Check size={18} />{running ? 'Виконання…' : 'Перевірити прогноз'}</button></div>
    </form>
  </section>
}

export function DatasetEditor({ challenge, busy, onCheck }: CheckProps & { challenge: DataChallenge }) {
  const [selected, setSelected] = useState<string[]>([])
  const values = challenge.rows.map((row) => row.value)
  const toggle = (id: string) => setSelected((existing) => existing.includes(id) ? existing.filter((entry) => entry !== id) : [...existing, id])
  const max = Math.ceil(Math.max(...values) / 5) * 5
  return <section className="workspace panel">
    <div className="workspace-title"><div><span className="small-label">ЖУРНАЛ ВИМІРЮВАНЬ</span><h2>Спостереження</h2></div><span className="tag">{selected.length} позначено</span></div>
    <div className="sim-metrics">
      {[['Середнє', mean(values)], ['Мінімум', Math.min(...values)], ['Максимум', Math.max(...values)]].map(([label, value]) =>
        <div key={String(label)}><span>{label}</span><strong>{nf.format(Number(value))} <small>{challenge.unit}</small></strong></div>)}
    </div>
    <Plot data={{ xLabel: 'Номер спостереження', yLabel: challenge.dataLabel + ', ' + challenge.unit,
      yMax: max, xMax: challenge.rows.length, series: [{ name: challenge.dataLabel, dots: true,
        points: challenge.rows.map(({ value, id }, i) => ({ x: i + 1, y: value, id, label: id + ': ' + nf.format(value) + ' ' + challenge.unit })) }],
    }} selected={selected} onSelect={toggle} />
    <table className="data-table"><caption>Записи серії</caption>
      <thead><tr><th scope="col">Позначка</th><th scope="col">Зразок</th><th scope="col">{challenge.dataLabel}, {challenge.unit}</th></tr></thead>
      <tbody>{challenge.rows.map((row) => <tr key={row.id} className={selected.includes(row.id) ? 'selected-row' : ''}>
        <td><input type="checkbox" aria-label={`Позначити зразок ${row.id}`} checked={selected.includes(row.id)} onChange={() => toggle(row.id)} /></td>
        <th scope="row">{row.id}</th><td>{nf.format(row.value)}</td>
      </tr>)}</tbody>
    </table>
    <div className="workspace-actions"><button className="button button-primary" disabled={busy} onClick={() => void onCheck(sameSelection(selected, challenge.expected))}><Check size={18} />Перевірити вибір</button>
      <button className="button button-quiet" onClick={() => setSelected([])}>Скинути вибір</button></div>
  </section>
}
