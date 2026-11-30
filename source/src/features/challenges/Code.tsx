import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, CircleAlert, Code2, Play, RotateCcw, Terminal } from 'lucide-react'
import type { CodeChallenge } from '../../game/types'
import { execute, executionMessages, type Execution } from '../../workers/execute'
import type { CheckProps } from './shared'

const MonacoPane = lazy(() => import('./MonacoPane'))

class EditorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export function CodeEditor({ challenge, busy, onCheck, onRun }: CheckProps & { challenge: CodeChallenge; onRun: () => Promise<void> }) {
  const [source, setSource] = useState(challenge.starter)
  const [mobile, setMobile] = useState(() => matchMedia('(max-width: 640px)').matches)
  const [simple, setSimple] = useState(false)
  const [result, setResult] = useState<Execution | null>(null)
  const [running, setRunning] = useState(false)
  const active = useRef<AbortController | null>(null)
  const shortcut = useRef<() => void>(() => {})
  useEffect(() => {
    const screen = matchMedia('(max-width: 640px)')
    const sync = () => setMobile(screen.matches)
    const key = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); shortcut.current() }
    }
    screen.addEventListener('change', sync)
    window.addEventListener('keydown', key, true)
    return () => {
      screen.removeEventListener('change', sync)
      window.removeEventListener('keydown', key, true)
      active.current?.abort()
    }
  }, [])
  async function run(check: boolean) {
    if (active.current || busy) return
    const controller = new AbortController()
    active.current = controller
    setRunning(true)
    setResult(null)
    try {
      const reply = await execute(source, challenge.name, check ? challenge.tests : challenge.tests.slice(0, 1), controller.signal)
      if (controller.signal.aborted) return
      setResult(reply)
      if (check && reply.status !== 'unavailable') await onCheck(reply.status === 'passed', true)
      if (!check && reply.status === 'passed') await onRun()
    } finally {
      active.current = null
      if (!controller.signal.aborted) setRunning(false)
    }
  }
  useEffect(() => { shortcut.current = () => void run(false) })
  const plain = <textarea className="fallback-editor" aria-label="Код JavaScript" spellCheck={false} autoCapitalize="off" autoComplete="off"
    value={source} maxLength={20000} disabled={running} onChange={(event) => setSource(event.target.value)} />
  return <section className="workspace panel code-workspace">
    <div className="workspace-title"><div><span className="small-label">РОБОЧА СТАНЦІЯ</span><h2>{challenge.kind === 'debug' ? 'Налагодження коду' : 'Редактор коду'}</h2></div><span className="tag">JavaScript</span></div>
    <div className="editor-signature"><Code2 size={16} /><span>Очікувана функція</span><code>{challenge.signature}</code></div>
    <div className="editor-shell">
      <div className="editor-tab"><span><Code2 size={15} /> {challenge.name}.js</span>
        {!mobile && <button id="simple-editor-toggle" type="button" className="inline-button" onClick={() => setSimple(!simple)}
          title="Escape у редакторі переносить фокус сюди">{simple ? 'Monaco' : 'Простий редактор'}</button>}
      </div>
      {mobile || simple ? plain : <EditorBoundary fallback={plain}><Suspense fallback={<div className="editor-placeholder">Завантаження редактора…</div>}>
        <MonacoPane value={source} onChange={(v) => setSource(v.slice(0, 20000))} readOnly={running} />
      </Suspense></EditorBoundary>}
    </div>
    <div className="workspace-actions">
      <button className="button button-primary" type="button" disabled={running || busy} onClick={() => void run(true)}><Check size={17} />Перевірити розв’язок</button>
      <button className="button button-secondary" type="button" title="Ctrl / ⌘ + Enter" disabled={running || busy} onClick={() => void run(false)}><Play size={16} />Запустити код</button>
      <button className="button button-quiet" type="button" disabled={running} onClick={() => { setSource(challenge.starter); setResult(null) }}><RotateCcw size={16} />Скинути код</button>
    </div>
    <section className="terminal" aria-live="polite" aria-label="Вивід консолі">
      <div className="terminal-title"><Terminal size={17} /><h3>Консоль і тести</h3></div>
      {running ? <p>Виконання коду…</p> : result ? <>
        <p className={result.status === 'passed' ? 'terminal-ok' : 'terminal-error'}>
          {result.status === 'passed' ? <Check size={17} /> : <CircleAlert size={17} />}{executionMessages[result.status]}</p>
        {result.details && <details><summary>Технічні подробиці</summary><code>{result.details}</code></details>}
        {result.logs.length > 0 && <ul className="console-lines">{result.logs.map((line, i) => <li key={i} className={`log-${line.level}`}>{line.text}</li>)}</ul>}
        {result.tests.length > 0 && <ul className="test-list">{result.tests.map((test, i) => <li key={i} className={test.passed ? 'test-pass' : 'test-fail'}>
          <span>{test.passed ? '✓' : '×'}</span><span>{test.label ?? 'Випадок ' + (i + 1)}</span>
          <code>Отримано {test.actual}{test.passed ? '' : ` · очікували ${test.expected}`}</code></li>)}</ul>}
      </> : <p>Запусти код, щоб перевірити один приклад. Для завершення місії перевір розв’язок на всіх випадках.</p>}
    </section>
  </section>
}
