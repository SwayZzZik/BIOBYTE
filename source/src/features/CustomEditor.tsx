import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Copy, Download, Edit3, Play, Plus, Save, Trash2, Upload, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { downloadJson, readJsonFile } from '../app/format'
import { Dialog, difficulties, EmptyState, MissionSymbol, PageHeading } from '../components/ui'
import { matching } from '../game/content-builders'
import { awardAchievements } from '../game/progress'
import { challengeLabels, type CustomMission, type Difficulty } from '../game/types'
import { customMissionSchema, parseCustomFile, type Profile } from '../persistence/schema'
import { notify, reportError, updateProfile, useProfile } from '../persistence/store'
import { MissionWorkspace } from './Mission'

type Kind = CustomMission['challenge']['kind']
type CaseDraft = { args: string; expected: string; label: string }
type PairDraft = { item: string; slot: string }
type Draft = {
  title: string; kind: Kind; difficulty: Difficulty; instruction: string; theory: string; context: string
  objective: string; hintA: string; hintB: string; debrief: string; functionName: string; signature: string
  starter: string; cases: CaseDraft[]; body: string; answer: string; pairs: PairDraft[]
}
const kinds: Kind[] = ['code', 'debug', 'prediction', 'match']

function draftFrom(mission?: CustomMission): Draft {
  const settings: Draft = {
    title: mission?.title ?? '', kind: mission?.challenge.kind ?? 'code', difficulty: mission?.difficulty ?? 1,
    context: mission?.context ?? '', objective: mission?.objective ?? '', instruction: mission?.instruction ?? '',
    theory: mission?.theory ?? '', hintA: mission?.hints[0] ?? '', hintB: mission?.hints[1] ?? '', debrief: mission?.debrief ?? '',
    functionName: 'solve', signature: 'solve(input)', starter: 'function solve(input) {\n  // Запиши тут рішення.\n}\n',
    cases: [{ args: '[2]', expected: '4', label: '' }, { args: '[5]', expected: '10', label: '' }],
    body: 'const values = [1, 3]\nreturn values[0] + values[1]', answer: '4',
    pairs: [{ slot: '', item: '' }, { slot: '', item: '' }],
  }
  const ch = mission?.challenge
  if (!ch) return settings
  if (ch.kind === 'code' || ch.kind === 'debug') {
    Object.assign(settings, { functionName: ch.name, signature: ch.signature, starter: ch.starter, cases: ch.tests.map((t) => ({
      args: JSON.stringify(t.args), expected: JSON.stringify(t.expected), label: t.label ?? '',
    })) })
  } else if (ch.kind === 'prediction') {
    settings.body = ch.body
    settings.answer = JSON.stringify(ch.expected)
  } else if (ch.kind === 'match') {
    settings.pairs = ch.slots.map((s) => ({ slot: s.label, item: ch.items.find((i) => i.id === ch.expected[s.id])?.label ?? '' }))
  }
  return settings
}

function parseJson(source: string, description: string): unknown {
  try { return JSON.parse(source) } catch { throw new Error(description + ' має бути у форматі JSON.') }
}

function validateDraft(draft: Draft, id: string) {
  let challenge
  if (draft.kind === 'match') {
    if (draft.pairs.some((pair) => !pair.item.trim() || !pair.slot.trim())) throw new Error('Заповни обидва поля кожної пари.')
    if (new Set(draft.pairs.map((p) => p.item.trim())).size !== draft.pairs.length) throw new Error('Назви елементів у парах мають відрізнятися.')
    challenge = matching(draft.pairs.map((p) => [p.item.trim(), p.slot.trim()]))
  } else if (draft.kind === 'prediction') {
    challenge = { kind: draft.kind, body: draft.body, expected: parseJson(draft.answer, 'Очікуваний вивід') }
  } else {
    challenge = {
      kind: draft.kind, name: draft.functionName.trim(), signature: draft.signature.trim(), starter: draft.starter,
      tests: draft.cases.map((t, index) => {
        const args = parseJson(t.args, `Вхід тесту ${index + 1}`)
        if (!Array.isArray(args)) throw new Error(`Вхід тесту ${index + 1} має бути масивом аргументів.`)
        return { args, expected: parseJson(t.expected, `Результат тесту ${index + 1}`), label: t.label.trim() || undefined }
      }),
    }
  }
  const parsed = customMissionSchema.safeParse({
    id, title: draft.title, difficulty: draft.difficulty, challenge,
    context: draft.context.trim() || 'Локальний протокол оператора.',
    objective: draft.objective.trim() || draft.title,
    instruction: draft.instruction, theory: draft.theory,
    hints: [draft.hintA, draft.hintB], debrief: draft.debrief.trim() || 'Протокол перевірено.',
  })
  if (!parsed.success) throw new Error('Перевір назву, інструкцію, навчальний матеріал, дві підказки й налаштування завдання.')
  return parsed.data
}

async function addMission(p: Profile, mission: CustomMission) {
  await updateProfile(p.id, (current) => {
    const existing = current.custom.some((m) => m.id === mission.id)
    if (!existing && current.custom.length >= 60) throw new Error('У профілі вже є 60 власних місій.')
    return awardAchievements({ ...current, custom: existing ? current.custom.map((m) => m.id === mission.id ? mission : m) : [...current.custom, mission] })
  })
}

function AuthorForm({ mission, profile, onExit }: { mission?: CustomMission; profile: Profile; onExit: () => void }) {
  const [draft, setDraft] = useState(() => draftFrom(mission))
  const [id] = useState(() => mission?.id ?? 'custom:' + crypto.randomUUID())
  const [preview, setPreview] = useState<CustomMission | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((old) => ({ ...old, [key]: value }))
  }
  async function build(save: boolean) {
    setError('')
    try {
      const built = validateDraft(draft, id)
      if (!save) { setPreview(built); return }
      setBusy(true)
      await addMission(profile, built)
      if (profile.settings.notifications) notify(profile.earned.author ? 'Місію збережено.' : 'Місію збережено. Відкрито відзнаку «Власний протокол».')
      onExit()
    } catch (failure) {
      setError(failure instanceof Error && /[А-Яа-яІіЇїЄє]/.test(failure.message) ? failure.message : 'Не вдалося зберегти місію.')
    } finally { setBusy(false) }
  }
  if (preview) return <div className="page-enter">
    <button type="button" className="button button-secondary preview-back" onClick={() => setPreview(null)}>‹ Повернутися до форми</button><MissionWorkspace key={id} mission={preview} preview />
  </div>
  const code = draft.kind === 'code' || draft.kind === 'debug'
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (!busy) void build(true) }
  return <div className="page-enter">
    <button type="button" className="back-button" onClick={onExit}>‹ Бібліотека місій</button>
    <PageHeading eyebrow="КОНСТРУКТОР ПРОТОКОЛІВ" title={mission ? 'Редагування місії' : 'Нова місія'} description="Налаштуй завдання, перевір його в бою й збережи в бібліотеці." />
    <form className="author-form" onSubmit={submit}>
      <section className="panel settings-panel form-stack">
        <h2>Опис місії</h2>
        <label>Назва місії<input value={draft.title} onChange={(e) => change('title', e.target.value)} maxLength={90} required /></label>
        <div className="field-pair">
          <label>Тип місії<select value={draft.kind} onChange={(e) => change('kind', e.target.value as Kind)}>{kinds.map((kind) => <option key={kind} value={kind}>{challengeLabels[kind]}</option>)}</select></label>
          <label>Складність<select value={draft.difficulty} onChange={(e) => change('difficulty', Number(e.target.value) as Difficulty)}>{([1, 2, 3] as const).map((difficulty) => <option key={difficulty} value={difficulty}>{difficulties[difficulty]}</option>)}</select></label>
        </div>
        <label>Контекст <small>необов’язково</small><textarea rows={2} maxLength={4000} value={draft.context} onChange={(e) => change('context', e.target.value)} /></label>
        <label>Навчальна мета <small>необов’язково</small><input maxLength={4000} value={draft.objective} onChange={(e) => change('objective', e.target.value)} /></label>
        <label>Інструкція<textarea rows={3} value={draft.instruction} maxLength={4000} required onChange={(e) => change('instruction', e.target.value)} /></label>
        <label>Навчальний матеріал<textarea rows={3} value={draft.theory} maxLength={4000} required onChange={(e) => change('theory', e.target.value)} /></label>
        <label>Підказка 1<input value={draft.hintA} maxLength={4000} required onChange={(e) => change('hintA', e.target.value)} /></label>
        <label>Підказка 2<input value={draft.hintB} maxLength={4000} required onChange={(e) => change('hintB', e.target.value)} /></label>
        <label>Пояснення після завершення <small>необов’язково</small><textarea rows={2} value={draft.debrief} maxLength={4000} onChange={(e) => change('debrief', e.target.value)} /></label>
      </section>
      <section className="panel settings-panel form-stack">
        <h2>Перевірка завдання</h2>
        {code && <>
          <div className="field-pair">
            <label>Назва функції<input className="mono-input" required maxLength={64} value={draft.functionName} onChange={(e) => change('functionName', e.target.value)} /></label>
            <label>Сигнатура<input className="mono-input" required maxLength={150} value={draft.signature} onChange={(e) => change('signature', e.target.value)} /></label>
          </div>
          <label>Початковий JavaScript<textarea className="mono-input" spellCheck={false} rows={7} required maxLength={20000} value={draft.starter} onChange={(e) => change('starter', e.target.value)} /></label>
          <div className="form-subheading"><h3>Тестові випадки</h3><p>Для функції з одним масивом як аргументом введи, наприклад, <code>[[1, 2]]</code>.</p></div>
          {draft.cases.map((test, i) => <fieldset className="test-form" key={i}><legend>Тест {i + 1}</legend>
            <div className="field-pair">
              <label>Аргументи, JSON<input className="mono-input" value={test.args} required onChange={(e) => change('cases', draft.cases.map((item, j) => j === i ? { ...item, args: e.target.value } : item))} /></label>
              <label>Результат, JSON<input className="mono-input" value={test.expected} required onChange={(e) => change('cases', draft.cases.map((item, j) => j === i ? { ...item, expected: e.target.value } : item))} /></label>
            </div>
            <label>Назва тесту <small>необов’язково</small><input value={test.label} maxLength={100} onChange={(e) => change('cases', draft.cases.map((item, j) => j === i ? { ...item, label: e.target.value } : item))} /></label>
            {draft.cases.length > 2 && <button className="button button-quiet" type="button" onClick={() => change('cases', draft.cases.filter((_, j) => j !== i))}><X size={16} />Вилучити тест</button>}
          </fieldset>)}
          <button type="button" className="button button-secondary" disabled={draft.cases.length >= 20} onClick={() => change('cases', [...draft.cases, { args: '[]', expected: '', label: '' }])}><Plus size={16} />Додати тест</button>
        </>}
        {draft.kind === 'prediction' && <>
          <label>Фрагмент JavaScript<textarea className="mono-input" rows={8} required maxLength={4000} value={draft.body} onChange={(e) => change('body', e.target.value)} /></label>
          <p>Заверши фрагмент командою <code>return</code> і вкажи результат. Під час гри фрагмент виконується для перевірки прогнозу.</p>
          <label>Очікуваний вивід, JSON<input className="mono-input" required value={draft.answer} onChange={(e) => change('answer', e.target.value)} /></label>
        </>}
        {draft.kind === 'match' && <>
          <p>Задай правильні пари. Гра перемішає список елементів.</p>
          {draft.pairs.map((pair, i) => <fieldset className="test-form" key={i}><legend>Пара {i + 1}</legend>
            <div className="field-pair"><label>Позиція<input required value={pair.slot} maxLength={100} onChange={(e) => change('pairs', draft.pairs.map((item, index) => i === index ? { ...item, slot: e.target.value } : item))} /></label>
              <label>Елемент<input required value={pair.item} maxLength={100} onChange={(e) => change('pairs', draft.pairs.map((item, index) => i === index ? { ...item, item: e.target.value } : item))} /></label></div>
            {draft.pairs.length > 2 && <button className="button button-quiet" type="button" onClick={() => change('pairs', draft.pairs.filter((_, j) => j !== i))}><X size={16} />Вилучити пару</button>}
          </fieldset>)}
          <button type="button" className="button button-secondary" disabled={draft.pairs.length >= 12} onClick={() => change('pairs', [...draft.pairs, { slot: '', item: '' }])}><Plus size={16} />Додати пару</button>
        </>}
      </section>
      <div className="author-actions">
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="button-row"><button className="button button-primary" type="submit" disabled={busy}><Save size={17} />Зберегти місію</button>
          <button className="button button-secondary" type="button" disabled={busy} onClick={() => void build(false)}><Play size={17} />Попередній перегляд</button></div>
      </div>
    </form>
  </div>
}

export function CustomEditorPage() {
  const profile = useProfile()
  const [editing, setEditing] = useState<'new' | CustomMission | null>(null)
  const [deleting, setDeleting] = useState<CustomMission | null>(null)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  async function importMission(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file || !profile) return
    setBusy(true)
    try {
      const mission = parseCustomFile(await readJsonFile(file))
      await addMission(profile, { ...mission, id: 'custom:' + crypto.randomUUID() })
      notify('Власну місію імпортовано.')
    } catch (error) { reportError(error) } finally { setBusy(false) }
  }
  if (!profile) return <div className="page-enter"><PageHeading eyebrow="КОНСТРУКТОР ПРОТОКОЛІВ" title="Редактор місій" />
    <div className="panel"><EmptyState icon="pen" title="Створи профіль для власних місій"><Link className="text-link" to="/profile">До профілю оператора</Link></EmptyState></div></div>
  if (editing) return <AuthorForm key={profile.id + (editing === 'new' ? 'new' : editing.id)} mission={editing === 'new' ? undefined : editing} profile={profile} onExit={() => setEditing(null)} />
  return <div className="page-enter">
    <PageHeading eyebrow="КОНСТРУКТОР ПРОТОКОЛІВ" title="Редактор місій" description="Створюй, перевіряй і зберігай навчальні завдання для свого профілю."
      aside={<div className="button-row"><button className="button button-primary" onClick={() => setEditing('new')}><Plus size={17} />Нова місія</button>
        <button className="button button-secondary" disabled={busy} onClick={() => input.current?.click()}><Upload size={17} />Імпортувати місію</button>
        <input ref={input} type="file" className="sr-only" tabIndex={-1} aria-label="Файл місії" accept=".json,application/json" onChange={(event) => void importMission(event)} /></div>} />
    <section className="panel settings-panel">
      <div className="section-heading"><div><h2>Власні місії</h2><p>Ці завдання доступні у твоїй локальній бібліотеці.</p></div><span className="tag">{profile.custom.length} / 60</span></div>
      {profile.custom.length ? <div className="custom-list">{profile.custom.map((mission) => <article key={mission.id} className="custom-row">
        <MissionSymbol kind={mission.challenge.kind} />
        <div className="custom-row-title"><h3>{mission.title}</h3><p>{challengeLabels[mission.challenge.kind]} · {difficulties[mission.difficulty]}</p></div>
        <div className="custom-actions">
          <Link className="button button-secondary" to={'/editor/play/' + mission.id}><Play size={16} />Грати</Link>
          <button className="icon-button" title="Редагувати" aria-label={`Редагувати: ${mission.title}`} onClick={() => setEditing(mission)}><Edit3 size={17} /></button>
          <button className="icon-button" title="Дублювати" aria-label={`Дублювати: ${mission.title}`} onClick={() => {
            void addMission(profile, { ...mission, id: 'custom:' + crypto.randomUUID(), title: mission.title.slice(0, 82) + ' (копія)' })
              .then(() => notify('Копію місії збережено.')).catch(reportError)
          }}><Copy size={17} /></button>
          <button className="icon-button" title="Експортувати" aria-label={`Експортувати: ${mission.title}`}
            onClick={() => downloadJson('biobyte-mission.json', { kind: 'biobyte-mission', version: 1, mission })}><Download size={17} /></button>
          <button className="icon-button danger-icon" title="Видалити" aria-label={`Видалити: ${mission.title}`} onClick={() => setDeleting(mission)}><Trash2 size={17} /></button>
        </div>
      </article>)}</div> : <EmptyState icon="pen" title="Бібліотека ще порожня">Створи першу місію або імпортуй готову копію у форматі BIOBYTE.</EmptyState>}
    </section>
    {deleting && <Dialog title="Видалити місію?" onClose={() => setDeleting(null)}><p>Місію «{deleting.title}» буде вилучено з бібліотеки.</p>
      <div className="button-row"><button className="button button-danger" disabled={busy} onClick={() => {
        setBusy(true)
        void updateProfile(profile.id, (current) => ({ ...current, custom: current.custom.filter((m) => m.id !== deleting.id) }))
          .then(() => setDeleting(null)).catch(reportError).finally(() => setBusy(false))
      }}>Видалити місію</button><button className="button button-secondary" onClick={() => setDeleting(null)}>Скасувати</button></div></Dialog>}
  </div>
}
