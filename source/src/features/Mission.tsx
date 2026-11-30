import { useEffect, useRef, useState } from 'react'
import { BookOpen, Check, ChevronRight, CircleAlert, CircleCheck, Lightbulb, RotateCcw, ShieldCheck, Sparkles, Target, Trophy, Zap } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { playSound } from '../app/audio'
import { useDay } from '../app/hooks'
import { missionIndex } from '../app/format'
import { difficulties, EmptyState, GameIcon, MissionSymbol, PageHeading, Stars } from '../components/ui'
import { chapterById, chapters, dailyMission, dayKey, firstMission, missionById } from '../game/campaign'
import { achievements, blankProgress, dailyXP, nextMission, recordAttempt, recordBossStep, recordCodeRun, recordHint, unlock } from '../game/progress'
import { challengeLabels, type Challenge, type PlayableMission } from '../game/types'
import { notify, reportError, updateProfile, useProfile } from '../persistence/store'
import { LockedMission } from './Laboratory'
import { Onboarding } from './Onboarding'
import { CodeEditor } from './challenges/Code'
import { DatasetEditor, MatchingEditor, OrderEditor, PredictionEditor, SequenceEditor } from './challenges/Logic'
import { SimulationEditor } from './challenges/Simulation'
import type { CheckProps } from './challenges/shared'

type Result = Omit<ReturnType<typeof recordAttempt>, 'profile'>
type ChallengePaneProps = CheckProps & { challenge: Challenge; onRun: () => Promise<void> }

function ChallengePane({ challenge, ...props }: ChallengePaneProps) {
  switch (challenge.kind) {
    case 'code':
    case 'debug': return <CodeEditor challenge={challenge} {...props} />
    case 'sequence': return <SequenceEditor challenge={challenge} {...props} />
    case 'match': return <MatchingEditor challenge={challenge} {...props} />
    case 'order': return <OrderEditor challenge={challenge} {...props} />
    case 'dataset': return <DatasetEditor challenge={challenge} {...props} />
    case 'prediction': return <PredictionEditor challenge={challenge} {...props} />
    case 'simulation': return <SimulationEditor challenge={challenge} {...props} />
  }
}

function MissionResult({ mission, result, onReplay, preview }: { mission: PlayableMission; result: Result; onReplay: () => void; preview: boolean }) {
  const p = useProfile()
  const official = 'chapter' in mission
  const boss = mission.challenge.kind === 'boss'
  const chapter = official ? chapterById[mission.chapter] : undefined
  const next = nextMission(p)
  const ending = mission.id === 'd-6'
  const tutorial = mission.id === firstMission && result.first
  const unlocked = result.newlyEarned.flatMap((id) => achievements.find((item) => item.id === id) ?? [])
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return <section className={`panel mission-result ${boss ? 'boss-result' : ''}`}>
    <div className="result-emblem"><span />{boss ? <ShieldCheck size={43} /> : <Trophy size={37} />}</div>
    <div className="hero-label"><span className="status-dot" />{preview ? 'ПЕРЕВІРКА ПРОТОКОЛУ' : boss ? 'СЕКТОР ВІДНОВЛЕНО' : 'ОПЕРАЦІЮ ЗАВЕРШЕНО'}</div>
    <h1 tabIndex={-1} ref={heading}>{preview ? 'Попередній перегляд завершено' : mission.title}</h1>
    <div className="result-reward"><Stars count={result.stars} />{result.xp > 0 && <span className="tag tag-amber"><Zap size={15} /> +{result.xp} XP</span>}</div>
    <p>{mission.debrief}</p>
    {boss && chapter && <p className="story-result">{chapter.closing}</p>}
    {unlocked.length > 0 && <ul className="result-achievements">{unlocked.map((a) => <li key={a.id}><GameIcon name={a.icon} size={17} />{a.title}</li>)}</ul>}
    <div className="button-row result-actions">
      {preview ? <button className="button button-primary" onClick={onReplay}><RotateCcw size={17} />Пройти знову</button> : <>
        {ending ? <Link className="button button-primary" to="/ending">Фінальний запис <ChevronRight size={17} /></Link>
          : tutorial ? <Link className="button button-primary" to="/">До командного центру</Link>
          : mission.id.startsWith('daily:') ? <Link className="button button-primary" to="/daily">До щоденних місій</Link>
          : official && next ? <Link className="button button-primary" to={'/mission/' + next.id}>Наступна місія <ChevronRight size={16} /></Link>
          : <Link className="button button-primary" to={official ? '/map' : '/editor'}>{official ? 'Карта секторів' : 'До редактора'}</Link>}
        {tutorial && next && <Link className="button button-secondary" to={'/mission/' + next.id}>Наступна місія</Link>}
        <button className="button button-quiet" onClick={onReplay}><RotateCcw size={17} />Зіграти знову</button>
      </>}
    </div>
  </section>
}

const failedMessage: Record<Challenge['kind'], string> = {
  sequence: 'Ланцюг ще не збігається з опорною ниткою. Перевір пари в кожній позиції.',
  match: 'Деякі елементи стоять не на своїх місцях. Звір призначення кожної позиції.',
  order: 'Дії в такому порядку не відновлять протокол. Подумай, від яких кроків залежать наступні.',
  dataset: 'Вибір не відповідає критерію. Звір значення з обома межами.',
  prediction: 'Прогноз не збігся з виводом програми. Пройди рядки коду послідовно.',
  simulation: 'Параметри ще не дають потрібного результату. Порівняй показники з ціллю.',
  code: 'Не всі тести пройшли. Деталі в консолі допоможуть знайти відмінність.',
  debug: 'Тести виявили розбіжність. Зістав очікувані та отримані значення.',
}

export function MissionWorkspace({ mission, preview = false }: { mission: PlayableMission; preview?: boolean }) {
  const p = useProfile()
  const [result, setResult] = useState<Result | null>(null)
  const [localStep, setLocalStep] = useState(0)
  const [restart, setRestart] = useState(0)
  const [hintState, setHintState] = useState({ stage: 0, count: 0 })
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'pass'; message: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const previewFailures = useRef(0)
  const previewHints = useRef(0)
  const official = 'chapter' in mission
  const chapter = official ? chapterById[mission.chapter] : undefined
  const record = p?.records[mission.id] ?? blankProgress
  const boss = mission.challenge.kind === 'boss' ? mission.challenge : null
  const step = Math.min(preview ? localStep : record.bossStep, (boss?.stages.length ?? 1) - 1)
  const stage = boss?.stages[step]
  const challenge = stage?.challenge ?? (mission.challenge as Challenge)
  const hintList = stage?.hints ?? mission.hints
  const hints = hintState.stage === step ? hintState.count : 0
  const owner = p?.id

  useEffect(() => {
    if (official && owner && !preview) {
      void updateProfile(owner, (profile) => profile.lastMission === mission.id ? profile : { ...profile, lastMission: mission.id }).catch(reportError)
    }
  }, [mission.id, official, owner, preview])

  async function openHint() {
    if (hints >= hintList.length || pending.current) return
    pending.current = true
    setBusy(true)
    try {
      if (preview) previewHints.current++
      else if (owner) await updateProfile(owner, (profile) => recordHint(profile, mission.id))
      setHintState({ stage: step, count: hints + 1 })
    } catch (error) { reportError(error) } finally { pending.current = false; setBusy(false) }
  }

  async function onRun() {
    if (!preview && owner) {
      try {
        const saved = await updateProfile(owner, (profile) => recordCodeRun(profile))
        if (!p?.firstCodeAt && saved.profiles.find((profile) => profile.id === owner)?.firstCodeAt && p?.settings.notifications) {
          notify('Досягнення «Код працює» відкрито')
        }
      } catch (error) { reportError(error) }
    }
  }

  async function check(passed: boolean, usedCode = false) {
    if (pending.current || (!owner && !preview)) return
    pending.current = true
    setBusy(true)
    setFeedback(null)
    const advancing = Boolean(passed && boss && step < boss.stages.length - 1)
    try {
      let earned: Result | undefined
      if (preview) {
        if (advancing) setLocalStep(step + 1)
        else if (passed) earned = { first: true, stars: 1 + Number(!previewFailures.current) + Number(!previewHints.current), xp: 0, newlyEarned: [] }
        else previewFailures.current++
      } else if (owner) {
        await updateProfile(owner, (profile) => {
          if (mission.id.startsWith('daily:') && mission.id !== 'daily:' + dayKey()) throw new Error('Дата змінилася. Відкрий нову щоденну перевірку.')
          if (official && !unlock(profile, mission.id)) throw new Error('Ця операція ще недоступна для профілю.')
          if (boss && (profile.records[mission.id]?.bossStep ?? 0) !== step) throw new Error('Етап уже змінився в іншій вкладці.')
          if (advancing) {
            const updated = recordBossStep(profile, mission.id, step)
            return usedCode ? recordCodeRun(updated) : updated
          }
          const { profile: changed, ...reward } = recordAttempt(profile, mission, passed, usedCode)
          if (passed) earned = reward
          return changed
        })
      }
      if (advancing && stage) setFeedback({ kind: 'pass', message: stage.feedback })
      else if (earned) {
        setResult(earned)
        playSound(Boolean(p?.settings.sound), Boolean(boss))
        if (earned.newlyEarned.length && p?.settings.notifications) {
          const first = achievements.find((a) => a.id === earned?.newlyEarned[0])
          if (first) notify('Досягнення «' + first.title + '» відкрито')
        }
      } else if (!passed) setFeedback({ kind: 'error', message: failedMessage[challenge.kind] })
    } catch (error) { reportError(error) } finally { pending.current = false; setBusy(false) }
  }

  if (result) return <MissionResult mission={mission} result={result} preview={preview} onReplay={() => {
    setResult(null); setRestart(restart + 1); setFeedback(null); setHintState({ stage: 0, count: 0 }); setLocalStep(0)
    previewFailures.current = 0; previewHints.current = 0
  }} />
  const daily = mission.id.startsWith('daily:')
  return <div className="mission-page page-enter">
    {!preview && <Link className="back-link" to={chapter ? '/sector/' + chapter.id : daily ? '/daily' : '/editor'}>
      ‹ {chapter?.title ?? (daily ? 'Щоденні місії' : 'Редактор місій')}</Link>}
    <PageHeading eyebrow={preview ? 'ПОПЕРЕДНІЙ ПЕРЕГЛЯД' : chapter ? `РОЗДІЛ ${missionIndex(chapters.indexOf(chapter) + 1)} · МІСІЯ ${missionIndex(chapter.missions.findIndex((m) => m.id === mission.id) + 1)}`
      : daily ? 'ЩОДЕННА ПЕРЕВІРКА' : 'ВЛАСНА МІСІЯ'} title={mission.title} description={mission.objective}
      aside={<div className="mission-heading-badges"><span className="tag">{challengeLabels[mission.challenge.kind]}</span>{(official || daily) && <span className="tag tag-amber"><Zap size={14} /> {daily ? '+' + dailyXP : boss ? '175+' : '100+'} XP</span>}</div>} />
    {boss && <ol className="boss-steps" aria-label="Етапи операції">{boss.stages.map((entry, i) => <li key={entry.title}
      className={i < step ? 'done' : i === step ? 'current' : ''} aria-current={i === step ? 'step' : undefined}>
      <span>{i < step ? <Check size={15} /> : i + 1}</span>{entry.title}</li>)}</ol>}
    <div className="mission-columns">
      <aside className="briefing">
        <section className="panel briefing-panel">
          <div className="briefing-title"><MissionSymbol kind={mission.challenge.kind} /><div><h2>Брифінг</h2><span>{difficulties[mission.difficulty]} складність</span></div></div>
          <p>{mission.context}</p>
          <div className="mission-instruction"><Target size={17} /><div><strong>{stage ? stage.title : 'Завдання'}</strong><p>{stage?.prompt ?? mission.instruction}</p></div></div>
        </section>
        <section className="panel theory-panel">
          <h2><BookOpen size={18} /> Наукова довідка</h2><p>{mission.theory}</p>
          <Link to="/knowledge" className="text-link">До бази знань <ChevronRight size={15} /></Link>
        </section>
        <section className="panel hint-panel">
          <h2><Lightbulb size={18} /> Підказки <span>{hints}/{hintList.length}</span></h2>
          {hints > 0 && <ol aria-live="polite">{hintList.slice(0, hints).map((hint) => <li key={hint}>{hint}</li>)}</ol>}
          <button type="button" className="button button-secondary" disabled={busy || hints >= hintList.length} onClick={() => void openHint()}><Sparkles size={16} />
            {hints >= hintList.length ? 'Усі підказки відкрито' : 'Відкрити підказку'}</button>
        </section>
      </aside>
      <div className="work-column">
        {feedback && <div className={`inline-alert ${feedback.kind === 'pass' ? 'success' : 'danger'}`} role={feedback.kind === 'pass' ? 'status' : 'alert'}>
          {feedback.kind === 'pass' ? <CircleCheck size={19} /> : <CircleAlert size={19} />}<p>{feedback.message}</p></div>}
        <ChallengePane key={`${mission.id}:${step}:${restart}`} challenge={challenge} busy={busy} onCheck={check} onRun={onRun} />
      </div>
    </div>
  </div>
}

function ProfileGate({ title }: { title: string }) {
  const [intro, setIntro] = useState(false)
  return <section className="panel empty-state"><span className="section-icon"><GameIcon name="radar" size={26} /></span>
    <h1>{title}</h1><p>Створи профіль оператора, щоб зберігати спроби, підказки й досягнення.</p>
    <button className="button button-primary" onClick={() => setIntro(true)}>Почати вступ</button>
    {intro && <Onboarding skip={false} onClose={() => setIntro(false)} />}
  </section>
}

export function OfficialMissionPage() {
  const { id = '' } = useParams()
  const p = useProfile()
  const mission = missionById.get(id)
  if (!mission) return <EmptyState icon="scan" title="Місію не знайдено"><Link to="/map">До карти секторів</Link></EmptyState>
  if (!unlock(p, id)) return <LockedMission />
  if (!p) return <ProfileGate title={mission.title} />
  return <MissionWorkspace key={p.id + id} mission={mission} />
}

export function DailyMissionPage() {
  const today = useDay()
  const mission = dailyMission(today)
  const p = useProfile()
  if (!p) return <ProfileGate title={mission.title} />
  return <MissionWorkspace key={p.id + mission.id} mission={mission} />
}

export function CustomMissionPage() {
  const { id } = useParams()
  const p = useProfile()
  const mission = p?.custom.find((item) => item.id === id)
  if (!p) return <ProfileGate title="Власна місія" />
  if (!mission) return <EmptyState icon="scan" title="Місію не знайдено"><Link to="/editor">До редактора</Link></EmptyState>
  return <MissionWorkspace key={p.id + mission.id} mission={mission} />
}

