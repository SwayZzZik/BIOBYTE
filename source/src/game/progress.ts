import type { Profile, Progress, Session } from '../persistence/schema'
import { campaign, chapters, dayKey, missionById, shiftDay } from './campaign'
import type { Chapter, PlayableMission } from './types'

export const dailyXP = 40
export const xpPerLevel = 300
export const blankProgress: Progress = {
  attempts: 0, activeFailures: 0, hints: 0, activeHints: 0, bossStep: 0, passes: 0,
  completedAt: null, stars: 0, xp: 0, noHints: false,
}
export const isDone = (p: Profile | null, id: string) => Boolean(p?.records[id]?.completedAt)
export const chapterDone = (p: Profile | null, chapter: Chapter) => chapter.missions.filter((m) => isDone(p, m.id)).length
export const campaignDone = (p: Profile | null) => campaign.filter((m) => isDone(p, m.id)).length
export const unlock = (p: Profile | null, id: string) => {
  const index = campaign.findIndex((m) => m.id === id)
  return index === 0 || (index > 0 && (isDone(p, id) || isDone(p, campaign[index - 1].id)))
}
export const nextMission = (p: Profile | null) => campaign.find((m) => unlock(p, m.id) && !isDone(p, m.id))
export const levelOf = (xp: number) => 1 + Math.floor(xp / xpPerLevel)

export function rankOf(xp: number) {
  const level = levelOf(xp)
  if (level >= 13) return 'Провідний дослідник'
  if (level >= 8) return 'Науковий аналітик'
  if (level >= 4) return 'Оператор комплексу'
  return 'Оператор-стажер'
}

export function dayStreak(days: string[], today = dayKey()) {
  const completed = new Set(days)
  let date = completed.has(today) ? today : shiftDay(today, -1)
  let streak = 0
  while (completed.has(date)) {
    streak++
    date = shiftDay(date, -1)
  }
  return streak
}

export function learningStreak(p: Profile | null, today = dayKey()) {
  return dayStreak(Object.keys(p?.days ?? {}), today)
}

export function dailyDays(p: Profile | null) {
  return Object.keys(p?.records ?? {}).filter((id) => id.startsWith('daily:') && isDone(p, id)).map((id) => id.slice(6)).sort()
}

function bestStreak(p: Profile) {
  const days = Object.keys(p.days).sort()
  let count = 0
  let best = 0
  let previous = ''
  for (const day of days) {
    count = day === (previous && shiftDay(previous, 1)) ? count + 1 : 1
    best = Math.max(best, count)
    previous = day
  }
  return best
}

type Achievement = { id: string; title: string; description: string; icon: string; goal: number; value: (p: Profile) => number }
const achievementsBy = (kind: PlayableMission['challenge']['kind']) =>
  (p: Profile) => campaign.filter((m) => m.challenge.kind === kind && isDone(p, m.id)).length
const restored = (p: Profile) => chapters.filter((chapter) => chapterDone(p, chapter) === chapter.missions.length).length

export const achievements: Achievement[] = [
  { id: 'first', title: 'Перший сигнал', description: 'Заверши першу місію кампанії.', icon: 'signal', goal: 1, value: campaignDone },
  { id: 'console', title: 'Код працює', description: 'Отримай перший успішний запуск власного JavaScript.', icon: 'code', goal: 1, value: (p) => Number(Boolean(p.firstCodeAt)) },
  { id: 'five', title: 'Стабільний канал', description: 'Заверши 5 різних місій кампанії.', icon: 'zap', goal: 5, value: campaignDone },
  { id: 'ten', title: 'Бортовий дослідник', description: 'Заверши 10 різних місій кампанії.', icon: 'orbit', goal: 10, value: campaignDone },
  { id: 'boss', title: 'Аварію локалізовано', description: 'Заверши першу фінальну операцію сектору.', icon: 'shield', goal: 1, value: achievementsBy('boss') },
  { id: 'chapter', title: 'Робочий сектор', description: 'Віднови один сектор повністю.', icon: 'layers', goal: 1, value: restored },
  { id: 'genome', title: 'Геномний ключ', description: 'Віднови Геномну лабораторію.', icon: 'dna', goal: 6, value: (p) => chapterDone(p, chapters[0]) },
  { id: 'simulation', title: 'Експериментатор', description: 'Заверши 4 окремі місії-симуляції.', icon: 'flask', goal: 4, value: achievementsBy('simulation') },
  { id: 'debug', title: 'Налагоджувач', description: 'Виправ код у двох окремих місіях налагодження.', icon: 'bug', goal: 2, value: achievementsBy('debug') },
  { id: 'stars', title: 'Точна робота', description: 'Збери 3 зірки у 5 різних місіях кампанії.', icon: 'star', goal: 5, value: (p) => campaign.filter((m) => p.records[m.id]?.stars === 3).length },
  { id: 'independent', title: 'Самостійний пошук', description: 'Заверши 10 різних місій кампанії без підказок.', icon: 'compass', goal: 10, value: (p) => campaign.filter((m) => p.records[m.id]?.noHints).length },
  { id: 'daily', title: 'За розкладом', description: 'Заверши щоденні місії за 3 різні дні.', icon: 'calendar', goal: 3, value: (p) => dailyDays(p).length },
  { id: 'streak', title: 'Тиждень досліджень', description: 'Виконуй місії 7 днів поспіль.', icon: 'flame', goal: 7, value: bestStreak },
  { id: 'author', title: 'Власний протокол', description: 'Збери та збережи першу власну місію.', icon: 'pen', goal: 1, value: (p) => p.custom.length },
  { id: 'rank', title: 'Наукова зміна', description: 'Досягни рівня 8.', icon: 'badge', goal: 8, value: (p) => levelOf(p.xp) },
  { id: 'sectors', title: 'Комплекс у мережі', description: 'Віднови всі 5 секторів лабораторії.', icon: 'globe', goal: 5, value: restored },
  { id: 'all', title: 'Код життя', description: 'Заверши всі 30 місій кампанії.', icon: 'trophy', goal: 30, value: campaignDone },
]

export function awardAchievements(p: Profile, at = new Date().toISOString()): Profile {
  const earned = { ...p.earned }
  for (const a of achievements) {
    if (!earned[a.id] && a.value(p) >= a.goal) earned[a.id] = at
  }
  return { ...p, earned }
}

export function recordHint(p: Profile, id: string) {
  const record = p.records[id] ?? blankProgress
  return { ...p, records: { ...p.records, [id]: { ...record, hints: record.hints + 1, activeHints: record.activeHints + 1 } } }
}

export function recordCodeRun(p: Profile, at = new Date().toISOString()) {
  return p.firstCodeAt ? p : awardAchievements({ ...p, firstCodeAt: at }, at)
}

export function recordBossStep(p: Profile, id: string, expectedStep: number) {
  const record = p.records[id] ?? blankProgress
  return record.bossStep !== expectedStep ? p : {
    ...p, records: { ...p.records, [id]: { ...record, bossStep: expectedStep + 1 } },
  }
}

export function recordAttempt(p: Profile, mission: PlayableMission, passed: boolean, usedCode = false, at = new Date()) {
  const { id, challenge } = mission
  const stamp = at.toISOString()
  const day = dayKey(at)
  const previous = p.records[id] ?? blankProgress
  const first = !previous.completedAt
  const pure = previous.activeHints === 0
  const firstTry = previous.activeFailures === 0
  const official = missionById.has(id)
  const stars = passed ? 1 + Number(pure) + Number(firstTry) : 0
  const xp = passed && first ? official
    ? 100 + (firstTry ? 20 : 0) + (pure ? 15 : 0) + (challenge.kind === 'boss' ? 75 : 0)
    : id === `daily:${day}` ? dailyXP : 0 : 0
  const next: Progress = {
    ...previous,
    attempts: previous.attempts + 1,
    passes: previous.passes + Number(passed),
    activeFailures: passed ? 0 : previous.activeFailures + 1,
    activeHints: passed ? 0 : previous.activeHints,
    bossStep: passed ? 0 : previous.bossStep,
    completedAt: previous.completedAt ?? (passed ? stamp : null),
    stars: Math.max(previous.stars, stars),
    xp: previous.xp + xp,
    noHints: previous.noHints || (passed && pure),
  }
  const record: Profile = {
    ...p, xp: p.xp + xp,
    firstCodeAt: p.firstCodeAt ?? (passed && usedCode ? stamp : null),
    records: { ...p.records, [id]: next },
    attempts: [...p.attempts.slice(-7999), { target: id, at: stamp, passed }],
    days: passed ? { ...p.days, [day]: (p.days[day] ?? 0) + 1 } : p.days,
  }
  const profile = awardAchievements(record, stamp)
  const newlyEarned = Object.keys(profile.earned).filter((key) => !p.earned[key])
  return { profile, stars, xp, first, newlyEarned }
}

export function saveSession(p: Profile, session: Session, deltaMs: number) {
  const index = p.sessions.findIndex((item) => item.id === session.id)
  const sessions = [...p.sessions]
  let archivedTime = p.archivedTime
  if (index === -1) {
    if (sessions.length === 1500) archivedTime += sessions.shift()?.activeMs ?? 0
    sessions.push({ ...session, activeMs: deltaMs })
  } else {
    const previous = sessions[index]
    sessions[index] = { ...previous, lastAt: session.lastAt, activeMs: previous.activeMs + deltaMs }
  }
  return { ...p, sessions, archivedTime }
}
