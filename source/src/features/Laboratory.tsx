import { useState } from 'react'
import { ArrowRight, CalendarDays, ChevronRight, CircleCheck, Crosshair, LockKeyhole, Play, Radio, Search, TriangleAlert } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { calendarDate, clockTime, missionIndex, nf } from '../app/format'
import { useDay } from '../app/hooks'
import { SectorArt } from '../components/SectorArt'
import { accentStyle, ChapterStatus, difficulties, EmptyState, GameIcon, MissionSymbol, PageHeading, ProgressBar, Stars } from '../components/ui'
import { campaign, chapters, dailyMission, missionById } from '../game/campaign'
import { campaignDone, chapterDone, dailyDays, dailyXP, dayStreak, isDone, learningStreak, levelOf, nextMission, unlock, xpPerLevel } from '../game/progress'
import { challengeLabels, type Chapter } from '../game/types'
import type { Profile } from '../persistence/schema'
import { useProfile } from '../persistence/store'
import { Onboarding } from './Onboarding'

function stateOf(p: Profile | null, chapter: Chapter) {
  return chapterDone(p, chapter) === chapter.missions.length ? 'done' : unlock(p, chapter.missions[0].id) ? 'active' : 'locked'
}

function SectorCard({ chapter, index, profile }: { chapter: Chapter; index: number; profile: Profile | null }) {
  const state = stateOf(profile, chapter)
  const completed = chapterDone(profile, chapter)
  return <Link to={'/sector/' + chapter.id} className={`sector-card ${state}`} style={accentStyle(chapter)}>
    <div className="sector-image">
      <span className="sector-index">{missionIndex(index + 1)}</span>
      <SectorArt id={chapter.id} animate={state === 'active'} />
      <span className="sector-overlay-icon"><GameIcon name={chapter.id} size={15} /></span>
    </div>
    <div className="sector-card-content">
      <strong>{chapter.short}</strong>
      <div className="sector-meta"><ChapterStatus state={state} /><span className="sector-count">{completed}/{chapter.missions.length}</span></div>
      <ProgressBar value={completed} max={chapter.missions.length} label={'Відновлення · ' + chapter.short} />
    </div>
  </Link>
}

export function HomePage() {
  const profile = useProfile()
  const today = useDay()
  const [intro, setIntro] = useState<'story' | 'skip' | null>(null)
  const completed = campaignDone(profile)
  const restored = Math.round(100 * completed / campaign.length)
  const current = nextMission(profile)
  const resume = profile?.lastMission && !isDone(profile, profile.lastMission) && unlock(profile, profile.lastMission)
    ? missionById.get(profile.lastMission) ?? current
    : current
  const chapter = chapters.find((entry) => entry.id === current?.chapter) ?? chapters[chapters.length - 1]
  const index = chapters.indexOf(chapter)
  const finished = completed === campaign.length
  const day = dailyMission(today)
  const xp = profile?.xp ?? 0
  const streak = learningStreak(profile, today)
  const history = profile?.attempts.filter((attempt) => attempt.passed).slice(-3).reverse() ?? []
  const quickLink = finished ? '/ending' : '/mission/' + resume?.id

  return <div className="home-page page-enter">
    <PageHeading eyebrow="ОПЕРАЦІЙНИЙ ЦЕНТР" title="Командний центр"
      description={profile ? `Вітаємо на зміні, ${profile.name}. ${finished ? 'Комплекс працює у штатному режимі.' : 'Системи готові до твоєї наступної операції.'}`
        : 'Відновлюй системи комплексу через біологічні експерименти та JavaScript.'}
      aside={<span className="date-label"><CalendarDays size={16} />{calendarDate(today, true)}</span>} />

    <section className={`hero ${finished ? 'hero-restored' : ''}`} style={accentStyle(chapter)} aria-labelledby="campaign-heading">
      <div className="hero-scan" aria-hidden="true" />
      <div className="hero-copy">
        <div className="hero-label"><span className="status-dot" /> {finished ? 'КОМПЛЕКС ВІДНОВЛЕНО' : `КАМПАНІЯ · РОЗДІЛ ${missionIndex(index + 1)} / 05`}</div>
        <h2 id="campaign-heading">{finished ? 'Код життя' : chapter.title}</h2>
        <p>{finished ? 'П’ять секторів знову працюють як єдиний дослідницький комплекс.'
          : profile ? chapter.intro : 'Після системного збою лабораторія втратила зв’язок із секторами. Перший сигнал надходить із геномного сканера.'}</p>
        {profile && resume && <p className="hero-objective"><strong>Поточна ціль</strong> · {resume.title}</p>}
        <div className="hero-actions">
          {profile ? <Link to={quickLink} className="button button-primary"><Play size={17} fill="currentColor" />{finished ? 'Переглянути фінал' : 'Продовжити місію'}</Link>
            : <button type="button" className="button button-primary" onClick={() => setIntro('story')}><Play size={17} fill="currentColor" />Розпочати операцію</button>}
          {profile ? <Link to="/map" className="button hero-secondary">Карта комплексу</Link>
            : <button type="button" className="button hero-secondary" onClick={() => setIntro('skip')}>Пропустити вступ</button>}
        </div>
      </div>
      <div className="hero-signal" aria-hidden="true">
        <span className="signal-waves"><i /><i /><i /><i /><i /></span>
        <span>{finished ? 'СИСТЕМИ СИНХРОНІЗОВАНО' : 'РЕЗЕРВНИЙ КАНАЛ АКТИВНИЙ'}</span>
      </div>
      <div className="hero-corner" aria-hidden="true" />
    </section>

    <div className="overview-metrics" aria-label="Стан комплексу">
      <div className="overview-stat">
        <span className="stat-symbol teal"><GameIcon name="signal" /></span>
        <div><span>Відновлення</span><strong>{restored}<small>%</small></strong></div>
        <div className="stat-side-progress"><ProgressBar value={restored} label="Відновлення комплексу" /></div>
      </div>
      <div className="overview-stat">
        <span className="stat-symbol violet"><GameIcon name="layers" /></span>
        <div><span>Завершені місії</span><strong>{completed} <small>/ {campaign.length}</small></strong></div>
      </div>
      <div className="overview-stat">
        <span className="stat-symbol blue"><GameIcon name="zap" /></span>
        <div><span>Досвід оператора</span><strong>{nf.format(xp)} <small>XP</small></strong></div>
      </div>
      <div className="overview-stat">
        <span className="stat-symbol amber"><GameIcon name="flame" /></span>
        <div><span>Серія навчання</span><strong>{streak} <small>{streak === 1 ? 'день' : streak >= 2 && streak <= 4 ? 'дні' : 'днів'}</small></strong></div>
      </div>
    </div>

    <section className="home-section" aria-labelledby="sector-heading">
      <div className="section-heading"><div><h2 id="sector-heading">Сектори лабораторії</h2><p>Відновлюй сектори послідовно, щоб відкрити весь комплекс.</p></div>
        <Link className="text-link" to="/map">Карта секторів <ArrowRight size={16} /></Link></div>
      <div className="sector-grid">{chapters.map((item, i) => <SectorCard key={item.id} chapter={item} index={i} profile={profile} />)}</div>
    </section>

    <div className="home-lower home-section">
      <section className="panel home-reward">
        <div className="panel-heading"><span className="stat-symbol amber"><GameIcon name="calendar" /></span><div><h2>Щоденна місія</h2><p>{calendarDate(today)}</p></div><span className="tag tag-amber">+{dailyXP} XP</span></div>
        <h3>{day.title}</h3><p>{isDone(profile, day.id) ? 'Сьогоднішню перевірку завершено.' : day.objective}</p>
        <Link to="/daily" className="text-link">Відкрити щоденну місію <ChevronRight size={16} /></Link>
      </section>
      <section className="panel recent-panel">
        <div className="panel-heading"><span className="stat-symbol violet"><GameIcon name="signal" /></span><div><h2>Журнал оператора</h2><p>{profile ? `Рівень ${levelOf(xp)} · ${xp % xpPerLevel} / ${xpPerLevel} XP` : 'Останні операції'}</p></div><Link to="/stats" className="text-link">Статистика <ChevronRight size={15} /></Link></div>
        {history.length ? <ul className="activity-list">{history.map((item, i) => <li key={item.at + i}><CircleCheck size={16} /><span>{missionById.get(item.target)?.title ?? (item.target.startsWith('daily:') ? dailyMission(item.target.slice(6)).title : profile?.custom.find((m) => m.id === item.target)?.title ?? 'Власна місія')}</span><time>{calendarDate(item.at)} · {clockTime(item.at)}</time></li>)}</ul>
          : <p className="quiet-empty">Завершені місії з’являться тут після першого ремонту.</p>}
      </section>
    </div>
    {intro && <Onboarding skip={intro === 'skip'} onClose={() => setIntro(null)} />}
  </div>
}

const mapPositions = [
  { x: 17, y: 24 }, { x: 46, y: 15 }, { x: 80, y: 25 }, { x: 24, y: 75 }, { x: 76, y: 76 },
]
export function MapPage() {
  const p = useProfile()
  const [query, setQuery] = useState('')
  const clean = query.toLocaleLowerCase('uk-UA').trim()
  const found = campaign.filter((m) => !clean || (m.title + ' ' + m.objective).toLocaleLowerCase('uk-UA').includes(clean))
  return <div className="page-enter">
    <PageHeading eyebrow="СХЕМА КОМПЛЕКСУ" title="Карта секторів" description="Перевір стан систем і відкрий сектор для перегляду його операцій." />
    <section className="map-panel panel" aria-label="Інтерактивна схема комплексу">
      <svg className="map-wires" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true">
        <defs><pattern id="map-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M0 25V0h25" stroke="#7490a9" strokeWidth="1" fill="none" opacity=".17" /></pattern></defs>
        <rect width="1000" height="400" fill="url(#map-grid)" />
        <circle cx="500" cy="204" r="112" fill="none" stroke="#42e8c3" opacity=".1" />
        <circle cx="500" cy="204" r="148" fill="none" stroke="#42e8c3" opacity=".09" strokeDasharray="3 9" />
        {mapPositions.map((point, i) => <path key={i} d={`M500 204H${point.x * 10}V${point.y * 4}`} fill="none" stroke={chapters[i].accent}
          opacity={stateOf(p, chapters[i]) === 'locked' ? 0.19 : 0.75} strokeWidth="1.6" strokeDasharray={stateOf(p, chapters[i]) === 'locked' ? '5 6' : undefined} />)}
      </svg>
      <div className="map-core"><Crosshair size={30} /><span>Ядро BIOBYTE</span></div>
      {chapters.map((chapter, i) => {
        const state = stateOf(p, chapter)
        return <Link key={chapter.id} to={'/sector/' + chapter.id} className={`map-node ${state}`}
          style={{ ...accentStyle(chapter), left: `${mapPositions[i].x}%`, top: `${mapPositions[i].y}%` }}>
          <GameIcon name={chapter.id} size={22} /><span><strong>{chapter.short}</strong><ChapterStatus state={state} /></span>
        </Link>
      })}
    </section>
    <div className="sector-grid map-sector-grid">{chapters.map((chapter, i) => <SectorCard key={chapter.id} chapter={chapter} index={i} profile={p} />)}</div>
    <section className="home-section">
      <div className="section-heading"><div><h2>Каталог місій</h2><p>Пошук за назвою або навчальною метою.</p></div>
        <label className="search-field"><Search size={18} /><input aria-label="Пошук місій" placeholder="Пошук місій" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      </div>
      {found.length ? <div className="mission-list">{found.map((m) => <MissionRow key={m.id} mission={m} profile={p} index={campaign.indexOf(m)} />)}</div>
        : <EmptyState icon="scan" title="За цим запитом нічого не знайдено" />}
    </section>
  </div>
}

function MissionRow({ mission, profile, index }: { mission: typeof campaign[number]; profile: Profile | null; index: number }) {
  const available = unlock(profile, mission.id)
  const stars = profile?.records[mission.id]?.stars ?? 0
  const line = <>
    <span className="mission-number">{missionIndex(index + 1)}</span>
    <MissionSymbol kind={mission.challenge.kind} />
    <span className="mission-row-text"><strong>{mission.title}</strong><small>{challengeLabels[mission.challenge.kind]} <span>·</span> {difficulties[mission.difficulty]}</small></span>
    {stars > 0 && <Stars count={stars} />}
    {available ? <ChevronRight size={19} className="row-arrow" /> : <LockKeyhole size={16} className="row-arrow" aria-label="Заблоковано" />}
  </>
  return available ? <Link className={`mission-row ${stars ? 'mission-completed' : ''}`} to={'/mission/' + mission.id}>{line}</Link>
    : <div className="mission-row locked">{line}</div>
}

export function ChapterPage() {
  const { id } = useParams()
  const p = useProfile()
  const chapter = chapters.find((entry) => entry.id === id)
  if (!chapter) return <EmptyState icon="radar" title="Сектор не знайдено"><Link to="/map">Повернутися на карту</Link></EmptyState>
  const count = chapterDone(p, chapter)
  const state = stateOf(p, chapter)
  const index = chapters.indexOf(chapter)
  const previous = chapters[index - 1]
  return <div className="page-enter">
    <Link to="/map" className="back-link">‹ Карта секторів</Link>
    <div className="chapter-banner panel" style={accentStyle(chapter)}>
      <PageHeading eyebrow={`РОЗДІЛ ${missionIndex(index + 1)}`} title={chapter.title} description={chapter.intro} />
      <SectorArt id={chapter.id} animate={state !== 'locked'} />
      <ChapterStatus state={state} />
    </div>
    {state === 'locked' && <div className="inline-alert"><LockKeyhole size={19} /><p>Заверши всі місії сектора «{previous.title}», щоб відкрити цей сектор.</p><Link className="text-link" to={'/sector/' + previous.id}>Попередній сектор <ChevronRight size={16} /></Link></div>}
    {state === 'done' && <div className="inline-alert success"><CircleCheck size={19} /><p>{chapter.closing}</p></div>}
    <section className="home-section">
      <div className="section-heading"><div><h2>Операції сектора</h2><p>{chapter.outcome}</p></div><span className="tag">{count} / {chapter.missions.length} завершено</span></div>
      <div className="mission-list">{chapter.missions.map((mission, i) => <MissionRow key={mission.id} mission={mission} profile={p} index={i} />)}</div>
    </section>
  </div>
}

export function DailyPage() {
  const today = useDay()
  const day = dailyMission(today)
  const p = useProfile()
  const done = isDone(p, day.id)
  const history = dailyDays(p)
  return <div className="page-enter">
    <PageHeading eyebrow="ГРАФІК ЗМІНИ" title="Щоденні місії" description="Щодня комплекс обирає одну перевірку за місцевою датою." aside={<span className="date-label"><CalendarDays size={16} />{calendarDate(today, true)}</span>} />
    <section className="panel daily-feature">
      <span className="section-icon amber"><CalendarDays size={26} /></span>
      <div><div className="tag tag-amber">+{dailyXP} XP за перше виконання</div><h2>{day.title}</h2><p>{day.objective}</p>
        <Link to="/daily/play" className="button button-primary"><Play size={16} />{done ? 'Зіграти повторно' : 'Почати щоденну місію'}</Link>
      </div>
      <div className="daily-score"><GameIcon name={done ? 'badge' : 'flame'} size={26} /><strong>{dayStreak(history, today)}</strong><small>{done ? 'Сьогодні завершено' : 'Днів у щоденній серії'}</small></div>
    </section>
    <section className="panel home-section">
      <h2>Нещодавні перевірки</h2>
      {history.length ? <ul className="activity-list">{history.slice(-7).reverse().map((date) => <li key={date}><CircleCheck size={17} /><span>{dailyMission(date).title}</span><time>{calendarDate(date, true)}</time></li>)}</ul>
        : <EmptyState icon="calendar" title="Щоденні місії ще не виконано">Перша завершена перевірка почне серію.</EmptyState>}
    </section>
  </div>
}

export function EndingPage() {
  const p = useProfile()
  const finished = campaignDone(p) === campaign.length
  if (!finished) return <div><PageHeading title="Код життя" description="Фінальний запис відкриється після відновлення всіх секторів." /><Link className="button button-primary" to="/map">До карти секторів</Link></div>
  return <div className="ending page-enter">
    <section className="hero hero-restored"><div className="hero-copy">
      <div className="hero-label"><span className="status-dot" /> СИСТЕМИ СИНХРОНІЗОВАНО</div>
      <h1>Код життя</h1><p>Операторе {p?.name}, усі п’ять секторів знову в мережі. Твої розрахунки й перевірки стали новим еталоном комплексу.</p>
      <div className="hero-actions"><Link to="/" className="button button-primary">До командного центру</Link><Link to="/stats" className="button hero-secondary">Підсумки навчання</Link></div>
    </div></section>
    <section className="home-section"><div className="section-heading"><div><h2>Відновлений комплекс</h2><p>Кожен науковий канал пройшов перевірку.</p></div><span className="tag">30 / 30 місій</span></div>
      <div className="sector-grid">{chapters.map((c, i) => <SectorCard key={c.id} chapter={c} index={i} profile={p} />)}</div></section>
    <section className="panel home-section ending-log"><Radio size={24} /><div><h2>Останній запис журналу</h2>
      <p>Геномні прочитання, клітинні сигнали, кінетичні криві та прогнози біокупола тепер сходяться в одному журналі. Комплекс повертається до досліджень.</p></div></section>
  </div>
}

export function LockedMission() {
  return <section className="panel empty-state"><TriangleAlert size={26} /><h1>Місія ще недоступна</h1><p>Заверши попередню операцію, щоб відкрити цю.</p><Link to="/map" className="button button-primary">Карта секторів</Link></section>
}
