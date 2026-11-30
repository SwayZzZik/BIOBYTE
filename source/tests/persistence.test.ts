import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { campaign, dailyMission, dayKey } from '../src/game/campaign'
import { achievements, dailyDays, recordAttempt, recordHint, unlock } from '../src/game/progress'
import { LabDatabase } from '../src/persistence/database'
import { createDevSave } from '../src/persistence/dev-save'
import { blankSave, newProfile, parseBackup, parseCustomFile, type Save } from '../src/persistence/schema'

const instances: LabDatabase[] = []
function open(name = 'test-' + crypto.randomUUID()) {
  const db = new LabDatabase(name)
  instances.push(db)
  return db
}
const makeSave = (): Save => {
  const profile = recordAttempt(newProfile('Науковець', 'flask'), campaign[0], true).profile
  return { ...blankSave, activeId: profile.id, profiles: [profile] }
}
const backup = (state: unknown) => JSON.stringify({ kind: 'biobyte-progress', state })

afterEach(async () => {
  const unique = new Map(instances.splice(0).map((db) => { db.close(); return [db.name, db] }))
  await Promise.all([...unique.values()].map((db) => db.delete()))
})

describe('IndexedDB', () => {
  it('відновлює прогрес та параметри після повторного відкриття', async () => {
    const first = open()
    expect(await first.read()).toEqual(blankSave)
    const save = makeSave()
    const written = await first.update(() => save)
    first.close()
    const second = open(first.name)
    expect(await second.read()).toEqual({ ...save, revision: 1 })
    expect(written.profiles[0].xp).toBe(135)
  })
  it('серіалізує одночасні записи з різних вкладок', async () => {
    const first = open()
    const second = open(first.name)
    const start = makeSave()
    await first.update(() => start)
    const add = (s: Save): Save => ({ ...s, profiles: s.profiles.map((p) => recordHint(p, 'g-2')) })
    await Promise.all([first.update(add), second.update(add), first.update(add)])
    const state = await second.read()
    expect(state.revision).toBe(4)
    expect(state.profiles[0].records['g-2'].hints).toBe(3)
  })
  it('ізолює повністю пройдений профіль адміністратора від звичайних збережень', async () => {
    const normal = open()
    const now = new Date(2026, 10, 29, 10)
    const seeded = createDevSave(now)
    const dev = new LabDatabase(normal.name + '-dev', seeded)
    instances.push(dev)
    const state = await dev.read()
    const [profile] = state.profiles

    expect(state.activeId).toBe(profile.id)
    expect(parseBackup(backup(state))).toEqual(state)
    expect(Object.keys(profile.earned).sort()).toEqual(achievements.map(({ id }) => id).sort())
    for (const mission of campaign) {
      expect(unlock(profile, mission.id)).toBe(true)
      expect(profile.records[mission.id]).toMatchObject({
        attempts: 1, passes: 1, stars: 3, noHints: true, xp: mission.challenge.kind === 'boss' ? 210 : 135,
      })
    }
    expect(dailyDays(profile)).toHaveLength(7)
    expect(profile.records[dailyMission(dayKey(now)).id]).toMatchObject({ stars: 3, xp: 40 })
    expect(profile.xp).toBe(4705)

    await dev.update((save) => ({ ...save, profiles: [recordHint(profile, campaign[0].id)] }))
    expect(await normal.read()).toEqual(blankSave)
    await normal.update(() => makeSave())
    expect((await dev.read()).profiles[0].records[campaign[0].id].hints).toBe(1)
  })
})

describe('імпорт JSON', () => {
  it('виконує круговий обмін даними версії 1', () => {
    const save = makeSave()
    expect(parseBackup(backup(save))).toEqual(save)
  })
  it('відхиляє пошкоджені, несумісні та непослідовні записи', () => {
    const save = makeSave()
    expect(() => parseBackup('{')).toThrow('Не вдалося прочитати')
    expect(() => parseBackup(backup({ ...save, version: 999 }))).toThrow()
    expect(() => parseBackup(backup({ ...save, activeId: crypto.randomUUID() }))).toThrow()
    expect(() => parseBackup(backup({ ...save, profiles: [{ ...save.profiles[0], xp: 1000000 }] }))).toThrow()
  })
  it('приймає власну місію та відхиляє підміну ідентифікатора кампанії', () => {
    const mission = {
      id: 'custom:test', title: 'Прогноз', difficulty: 1, context: 'Імітатор', objective: 'Прочитати код',
      instruction: 'Введи результат.', theory: 'Ціле число', hints: ['Індекс 0', 'Почни з індексу'], debrief: 'Готово.',
      challenge: { kind: 'prediction', body: 'return 7', expected: 7 },
    }
    const encode = (m: unknown) => JSON.stringify({ kind: 'biobyte-mission', version: 1, mission: m })
    expect(parseCustomFile(encode(mission))).toEqual(mission)
    expect(() => parseCustomFile(encode({ ...mission, id: 'g-1' }))).toThrow()
  })
})
