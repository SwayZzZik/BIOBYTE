import { describe, expect, it } from 'vitest'
import { campaign, chapters, dailyMission, dayKey, shiftDay } from '../src/game/campaign'
import { achievements, campaignDone, chapterDone, dailyDays, dayStreak, learningStreak, levelOf, recordAttempt, recordBossStep, recordCodeRun, recordHint, unlock } from '../src/game/progress'
import { newProfile } from '../src/persistence/schema'

const newPlayer = () => newProfile('Оператор', 'dna')
describe('кампанія та відзнаки', () => {
  it('містить 30 унікальних місій і 5 фінальних операцій', () => {
    expect(chapters.map((c) => c.missions.length)).toEqual([6, 6, 6, 6, 6])
    expect(new Set(campaign.map((m) => m.id)).size).toBe(30)
    for (const mission of campaign) {
      expect(mission.hints).toHaveLength(2)
      expect(mission.objective.length).toBeGreaterThan(0)
      if (mission.challenge.kind === 'boss') expect(new Set(mission.challenge.stages.map((s) => s.challenge.kind)).size).toBeGreaterThanOrEqual(2)
    }
  })
  it('відкриває наступну місію після успіху, а сектор після фіналу', () => {
    let p = newPlayer()
    expect(unlock(p, 'g-1')).toBe(true)
    expect(unlock(p, 'g-2')).toBe(false)
    p = recordAttempt(p, campaign[0], false).profile
    expect(unlock(p, 'g-2')).toBe(false)
    p = recordAttempt(p, campaign[0], true).profile
    expect(unlock(p, 'g-2')).toBe(true)
    expect(unlock(p, 'c-1')).toBe(false)
    for (const mission of chapters[0].missions.slice(1)) p = recordAttempt(p, mission, true).profile
    expect(unlock(p, 'c-1')).toBe(true)
    expect(chapterDone(p, chapters[0])).toBe(6)
    expect(p.earned.genome).toBeTruthy()
  })
  it('рахує XP, зірки й поліпшує оцінку повтору без дублювання XP', () => {
    const p = recordHint(newPlayer(), 'g-1')
    const first = recordAttempt(p, campaign[0], true)
    expect(first.xp).toBe(120)
    expect(first.stars).toBe(2)
    expect(first.newlyEarned).toContain('first')
    const replay = recordAttempt(first.profile, campaign[0], true)
    expect(replay.xp).toBe(0)
    expect(replay.stars).toBe(3)
    expect(replay.profile.xp).toBe(first.xp)
    expect(replay.profile.records['g-1'].attempts).toBe(2)
    expect(replay.profile.records['g-1'].noHints).toBe(true)
    expect(replay.profile.earned.first).toBe(first.profile.earned.first)
    expect(levelOf(300)).toBe(2)
  })
  it('зберігає проміжний етап і нараховує бонус після фінального етапу', () => {
    const boss = campaign[5]
    const staged = recordBossStep(newPlayer(), boss.id, 0)
    expect(staged.records[boss.id].bossStep).toBe(1)
    expect(recordBossStep(staged, boss.id, 0)).toBe(staged)
    expect(staged.xp).toBe(0)
    const result = recordAttempt(staged, boss, true)
    expect(result.xp).toBe(210)
    expect(result.profile.records[boss.id].bossStep).toBe(0)
  })
  it('відкриває досягнення після дії, включно з повною кампанією', () => {
    let p = newPlayer()
    expect(achievements.length).toBeGreaterThanOrEqual(15)
    expect(p.earned).toEqual({})
    p = recordCodeRun(p)
    expect(p.earned.console).toBeTruthy()
    for (const mission of campaign) p = recordAttempt(p, mission, true).profile
    expect(campaignDone(p)).toBe(30)
    expect(p.earned.sectors).toBeTruthy()
    expect(p.earned.all).toBeTruthy()
    expect(p.earned.daily).toBeUndefined()
  })
})

describe('щоденна перевірка', () => {
  it('однаково обирає місію для дати та обробляє межу місяців', () => {
    const date = new Date(2026, 10, 30, 1)
    const key = dayKey(date)
    expect(key).toBe('2026-11-30')
    expect(shiftDay(key, 1)).toBe('2026-12-01')
    expect(dailyMission(key)).toEqual(dailyMission(key))
    expect(dailyMission(key).title).not.toBe(dailyMission(shiftDay(key, 1)).title)
    expect(dailyMission('1969-12-31').challenge).toBeTruthy()
  })
  it('дає один бонус XP на дату й рахує серії за фактом виконання', () => {
    let p = newPlayer()
    for (let i = 0; i < 7; i++) {
      const date = new Date(2026, 10, 11 + i, 13)
      const mission = dailyMission(dayKey(date))
      const completed = recordAttempt(p, mission, true, false, date)
      expect(completed.xp).toBe(40)
      const replay = recordAttempt(completed.profile, mission, true, false, date)
      expect(replay.xp).toBe(0)
      p = replay.profile
    }
    expect(dailyDays(p)).toHaveLength(7)
    expect(dayStreak(dailyDays(p), '2026-11-18')).toBe(7)
    expect(learningStreak(p, '2026-11-19')).toBe(0)
    expect(p.earned.streak).toBeTruthy()
  })
})
