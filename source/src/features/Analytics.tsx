import { useState } from 'react'
import { Check, ChevronRight, LockKeyhole, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { calendarDate, clockTime, duration, nf } from '../app/format'
import { useDay } from '../app/hooks'
import { accentStyle, EmptyState, GameIcon, PageHeading, ProgressBar } from '../components/ui'
import { campaign, chapters, shiftDay } from '../game/campaign'
import { achievements, campaignDone, chapterDone, learningStreak, levelOf } from '../game/progress'
import { useProfile } from '../persistence/store'

export function AchievementPage() {
  const p = useProfile()
  const [filter, setFilter] = useState<'all' | 'earned' | 'locked'>('all')
  const count = achievements.filter((a) => p?.earned[a.id]).length
  const visible = achievements.filter((a) => filter === 'all' || Boolean(p?.earned[a.id]) === (filter === 'earned'))
  return <div className="page-enter">
    <PageHeading eyebrow="ЖУРНАЛ ВІДЗНАК" title="Досягнення" description="Відзнаки за виконані операції, експерименти та авторські протоколи."
      aside={<span className="tag tag-amber"><Trophy size={16} />{count} / {achievements.length} відкрито</span>} />
    <div className="filter-tabs" aria-label="Фільтр досягнень">
      {([['all', 'Усі'], ['earned', 'Відкриті'], ['locked', 'Заблоковані']] as const).map(([id, label]) =>
        <button className={filter === id ? 'active' : ''} aria-pressed={filter === id} type="button" key={id} onClick={() => setFilter(id)}>{label}</button>)}
    </div>
    {visible.length ? <div className="achievement-grid">{visible.map((a) => {
      const earned = p?.earned[a.id]
      const progress = earned ? a.goal : Math.min(a.goal, p ? a.value(p) : 0)
      return <article key={a.id} className={`panel achievement-card ${earned ? 'badge-earned' : ''}`}>
        <div className="achievement-top"><span className="section-icon"><GameIcon name={a.icon} size={24} /></span>
          <span className="tag">{earned ? <Check size={14} /> : <LockKeyhole size={13} />}{earned ? 'Відкрито' : 'Заблоковано'}</span></div>
        <h2>{a.title}</h2><p>{a.description}</p>
        <div className="achievement-progress"><ProgressBar value={progress} max={a.goal} label={'Прогрес · ' + a.title} />
          <span>{earned ? calendarDate(earned, true) : `${progress} / ${a.goal}`}</span></div>
      </article>
    })}</div> : <div className="panel"><EmptyState icon="trophy" title="У цій категорії ще немає відзнак">
      Після першої операції журнал зафіксує твоє досягнення.</EmptyState></div>}
  </div>
}

export function StatsPage() {
  const p = useProfile()
  const today = useDay()
  const completed = campaignDone(p)
  const percent = Math.round(completed * 100 / campaign.length)
  const records = Object.values(p?.records ?? {})
  const attempts = records.reduce((total, record) => total + record.attempts, 0)
  const passes = records.reduce((total, record) => total + record.passes, 0)
  const hints = records.reduce((total, record) => total + record.hints, 0)
  const missionCount = records.filter((record) => record.attempts > 0).length
  const activeMs = (p?.archivedTime ?? 0) + (p?.sessions.reduce((total, session) => total + session.activeMs, 0) ?? 0)
  const activeByDay = p?.sessions.reduce<Record<string, number>>((days, session) => ({ ...days, [session.day]: (days[session.day] ?? 0) + session.activeMs }), {}) ?? {}
  const completedByDay = p?.days ?? {}
  const dayLabels = Array.from({ length: 70 }, (_, index) => shiftDay(today, index - 69))
  const earned = achievements.filter((a) => p?.earned[a.id]).length
  const subjects = chapters.map((chapter) => ({
    title: chapter.title, attempts: chapter.missions.reduce((total, m) => total + (p?.records[m.id]?.attempts ?? 0), 0),
  })).filter((entry) => entry.attempts > 0).sort((a, b) => b.attempts - a.attempts)
  const recent = [...(p?.sessions ?? [])].sort((a, b) => b.lastAt.localeCompare(a.lastAt)).slice(0, 6)

  const metrics = [
    ['Завершені місії', completed + ' / ' + campaign.length, 'layers'],
    ['Відновлення', percent + '%', 'signal'], ['Досвід', nf.format(p?.xp ?? 0) + ' XP', 'zap'],
    ['Рівень оператора', p ? String(levelOf(p.xp)) : '—', 'badge'],
    ['Успішні спроби', attempts ? Math.round(passes * 100 / attempts) + '%' : '—', 'compass'],
    ['Спроб на місію', missionCount ? nf.format(attempts / missionCount) : '—', 'flask'],
    ['Активний час', duration(activeMs), 'calendar'], ['Переглянуто підказок', String(hints), 'scan'],
  ]
  return <div className="page-enter">
    <PageHeading eyebrow="АНАЛІТИКА ЗМІНИ" title="Статистика навчання" description="Показники з твоїх перевірок, підказок і активних навчальних сесій." />
    <div className="analytics-metrics">{metrics.map(([label, value, icon], i) => <section key={label} className="overview-stat">
      <span className={`stat-symbol ${['teal', 'violet', 'blue', 'amber'][i % 4]}`}><GameIcon name={icon} /></span>
      <div><span>{label}</span><strong>{value}</strong></div></section>)}</div>
    <div className="analytics-grid home-section">
      <section className="panel settings-panel"><div className="panel-heading"><span className="section-icon"><GameIcon name="layers" /></span><div><h2>Прогрес за секторами</h2><p>Завершені операції кампанії</p></div></div>
        <ul className="chapter-bars">{chapters.map((chapter) => <li key={chapter.id} style={accentStyle(chapter)}>
          <div><span><GameIcon name={chapter.id} size={17} />{chapter.short}</span><strong>{chapterDone(p, chapter)} / {chapter.missions.length}</strong></div>
          <ProgressBar value={chapterDone(p, chapter)} max={chapter.missions.length} label={chapter.title} />
        </li>)}</ul>
      </section>
      <section className="panel settings-panel"><div className="panel-heading"><span className="section-icon amber"><GameIcon name="flame" /></span><div><h2>Календар активності</h2><p>Поточна серія: {learningStreak(p, today)} дн.</p></div></div>
        <div className="activity-calendar" aria-label="Активність за останні 70 днів">{dayLabels.map((day) => {
          const runs = completedByDay[day] ?? 0
          const minutes = activeByDay[day] ?? 0
          const strength = Math.min(4, runs + Number(minutes > 0))
          const detail = `${calendarDate(day, true)} · виконань: ${runs} · активний час: ${duration(minutes)}`
          return <time key={day} dateTime={day} className={'heat heat-' + strength} title={detail} aria-label={detail} />
        })}</div>
        <div className="calendar-legend"><span>{calendarDate(dayLabels[0])}</span><span>Менше <i className="heat heat-0" /><i className="heat heat-1" /><i className="heat heat-2" /><i className="heat heat-3" /><i className="heat heat-4" /> більше</span><span>{calendarDate(today)}</span></div>
        <div className="achievement-stat"><span>Досягнення <strong>{earned} / {achievements.length}</strong></span><Link to="/achievements" className="text-link">Журнал <ChevronRight size={16} /></Link></div>
      </section>
    </div>
    <div className="analytics-grid home-section">
      <section className="panel settings-panel"><h2>Найчастіші теми</h2>
        {subjects.length ? <ul className="activity-list">{subjects.map((entry) => <li key={entry.title}><GameIcon name="book" size={17} /><span>{entry.title}</span><strong>{entry.attempts} спр.</strong></li>)}</ul>
          : <EmptyState icon="book" title="Тем поки немає">Здійсни першу перевірку, щоб побачити тут тему.</EmptyState>}
      </section>
      <section className="panel settings-panel"><h2>Останні сесії</h2>
        {recent.length ? <ul className="activity-list">{recent.map((session) => <li key={session.id}><GameIcon name="signal" size={17} />
          <span>{calendarDate(session.startedAt)} · {clockTime(session.startedAt)}</span><strong>{duration(session.activeMs)}</strong></li>)}</ul>
          : <EmptyState icon="signal" title="Сесій поки немає">Активний час записується під час роботи в місіях, редакторі та базі знань.</EmptyState>}
      </section>
    </div>
  </div>
}
