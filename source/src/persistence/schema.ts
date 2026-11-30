import { z } from 'zod'
import type { Json } from '../game/types'

export const avatars = ['dna', 'bot', 'flask', 'leaf', 'scan', 'atom'] as const
export const avatarLabels: Record<typeof avatars[number], string> = {
  dna: 'Подвійна спіраль', bot: 'Лабораторний робот', flask: 'Дослідна колба', leaf: 'Паросток',
  scan: 'Сканер', atom: 'Орбіталі',
}
const name = z.string().trim().min(1).max(32)
const isoTime = z.iso.datetime()
const day = z.iso.date()
const text = z.string().trim().min(1).max(4000)
const count = z.int().min(0).max(Number.MAX_SAFE_INTEGER)

const jsonValue: z.ZodType<Json> = z.lazy(() => z.union([
  z.null(), z.boolean(), z.number(), z.string().max(4000), z.array(jsonValue).max(200), z.record(z.string().max(80), jsonValue),
]))
const testSchema = z.strictObject({ args: z.array(jsonValue).max(15), expected: jsonValue, label: z.string().max(100).optional() })
const item = z.strictObject({ id: z.string().regex(/^[a-z][a-z0-9-]{0,40}$/i), label: z.string().trim().min(1).max(100) })
const codeChallenge = z.strictObject({
  kind: z.enum(['code', 'debug']),
  name: z.string().regex(/^[a-zA-Z_$][a-zA-Z0-9_$]*$/).max(64),
  signature: z.string().min(3).max(150),
  starter: z.string().trim().min(1).max(20000),
  tests: z.array(testSchema).min(2).max(20),
})
const predictionChallenge = z.strictObject({ kind: z.literal('prediction'), body: text, expected: jsonValue })
const matchChallenge = z.strictObject({
  kind: z.literal('match'), items: z.array(item).min(2).max(12), slots: z.array(item).min(2).max(12),
  expected: z.record(item.shape.id, item.shape.id),
}).refine(({ items, slots, expected }) => {
  const itemIds = new Set(items.map((v) => v.id))
  const slotIds = new Set(slots.map((v) => v.id))
  const answers = Object.values(expected)
  return slots.length === items.length && itemIds.size === items.length && slotIds.size === slots.length &&
    Object.keys(expected).length === slots.length && new Set(answers).size === items.length &&
    slots.every((slot) => Object.hasOwn(expected, slot.id) && itemIds.has(expected[slot.id]))
}, 'Кожна позиція має отримати один унікальний елемент.')

export const customMissionSchema = z.strictObject({
  id: z.string().regex(/^custom:[a-zA-Z0-9-]{1,52}$/),
  title: z.string().trim().min(1).max(90), difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  context: text, objective: text, theory: text, instruction: text, hints: z.tuple([text, text]), debrief: text,
  challenge: z.union([codeChallenge, predictionChallenge, matchChallenge]),
})
export const customFileSchema = z.strictObject({ kind: z.literal('biobyte-mission'), version: z.literal(1), mission: customMissionSchema })

export const settingsSchema = z.strictObject({
  sound: z.boolean(), animations: z.boolean(), reduceMotion: z.boolean(),
  theme: z.enum(['dark', 'contrast', 'light']), textSize: z.enum(['normal', 'large']),
  notifications: z.boolean(),
})
const recordSchema = z.strictObject({
  attempts: count, passes: count, hints: count, activeFailures: count, activeHints: count, bossStep: z.int().min(0).max(3),
  completedAt: isoTime.nullable(), stars: z.int().min(0).max(3), xp: count, noHints: z.boolean(),
}).refine((record) => record.passes <= record.attempts && record.activeFailures <= record.attempts &&
  record.activeHints <= record.hints && (record.completedAt ? record.stars > 0 && record.passes > 0
    : record.stars === 0 && record.passes === 0 && record.xp === 0 && !record.noHints))
const target = z.string().regex(/^(?:[gcepd]-[1-6]|daily:\d{4}-\d{2}-\d{2}|custom:[a-zA-Z0-9-]{1,52})$/)
const datedTarget = target.refine((value) => !value.startsWith('daily:') || day.safeParse(value.slice(6)).success)
const session = z.strictObject({ id: z.uuid(), startedAt: isoTime, lastAt: isoTime, activeMs: count, day })
const attempt = z.strictObject({ target: datedTarget, at: isoTime, passed: z.boolean() })

export const profileSchema = z.strictObject({
  id: z.uuid(), name, avatar: z.enum(avatars), createdAt: isoTime, settings: settingsSchema,
  records: z.record(datedTarget, recordSchema), xp: count, firstCodeAt: isoTime.nullable(),
  lastMission: z.string().regex(/^[gcepd]-[1-6]$/).nullable(),
  earned: z.record(z.string().regex(/^[a-z][a-z0-9-]{0,40}$/), isoTime),
  days: z.record(day, count), attempts: z.array(attempt).max(8000), sessions: z.array(session).max(1500), archivedTime: count,
  custom: z.array(customMissionSchema).max(60),
}).refine((p) => p.xp === Object.values(p.records).reduce((total, record) => total + record.xp, 0) &&
  new Set(p.custom.map((mission) => mission.id)).size === p.custom.length)
export const saveSchema = z.strictObject({
  version: z.literal(1), revision: count, activeId: z.uuid().nullable(), profiles: z.array(profileSchema).max(40),
}).refine((save) => new Set(save.profiles.map((p) => p.id)).size === save.profiles.length &&
  (save.activeId === null ? save.profiles.length === 0 : save.profiles.some((p) => p.id === save.activeId)))

export const exportSchema = z.strictObject({ kind: z.literal('biobyte-progress'), state: saveSchema })
export type AvatarId = typeof avatars[number]
export type Settings = z.infer<typeof settingsSchema>
export type Profile = z.infer<typeof profileSchema>
export type Save = z.infer<typeof saveSchema>
export type Progress = z.infer<typeof recordSchema>
export type Session = z.infer<typeof session>

export const defaultSettings: Settings = {
  sound: false, animations: true, reduceMotion: false, theme: 'dark', textSize: 'normal', notifications: true,
}

export const blankSave: Save = { version: 1, revision: 0, activeId: null, profiles: [] }
export function newProfile(displayName: string, avatar: AvatarId, id: string = crypto.randomUUID(), time = new Date().toISOString()): Profile {
  return {
    id, name: name.parse(displayName), avatar, createdAt: time, settings: { ...defaultSettings },
    records: {}, xp: 0, firstCodeAt: null, lastMission: null, earned: {}, days: {},
    attempts: [], sessions: [], archivedTime: 0, custom: [],
  }
}

export function parseBackup(raw: string): Save {
  try {
    return exportSchema.parse(JSON.parse(raw)).state
  } catch {
    throw new Error('Не вдалося прочитати збереження BIOBYTE версії 1. Перевір файл і формат JSON.')
  }
}

export function parseCustomFile(raw: string) {
  try {
    return customFileSchema.parse(JSON.parse(raw)).mission
  } catch {
    throw new Error('Файл не містить коректної місії BIOBYTE версії 1.')
  }
}
