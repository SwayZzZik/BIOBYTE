import { campaign, dailyMission, dayKey, shiftDay } from '../game/campaign'
import { achievements, recordAttempt } from '../game/progress'
import { blankSave, newProfile, type Save } from './schema'

export const isDevMode = typeof document !== 'undefined' && document.documentElement.dataset.mode === 'dev'
export const devDatabaseName = 'biobyte-dev-v1'

export function createDevSave(now = new Date()): Save {
  const today = dayKey(now)
  const start = new Date(shiftDay(today, -6) + 'T12:00:00')
  let profile = newProfile('Адміністратор', 'bot', '4de44a39-2616-4227-8e93-5d0634580d6d', start.toISOString())
  for (const mission of campaign) {
    const usedCode = mission.challenge.kind === 'code' || mission.challenge.kind === 'debug'
    profile = recordAttempt(profile, mission, true, usedCode, start).profile
  }
  for (let offset = -6; offset <= 0; offset++) {
    const day = shiftDay(today, offset)
    const at = offset === 0 ? now : new Date(day + 'T12:00:00')
    profile = recordAttempt(profile, dailyMission(day), true, false, at).profile
  }
  const stamp = now.toISOString()
  const earned = Object.fromEntries(achievements.map(({ id }) => [id, profile.earned[id] ?? stamp]))
  return { ...blankSave, activeId: profile.id, profiles: [{ ...profile, earned }] }
}
