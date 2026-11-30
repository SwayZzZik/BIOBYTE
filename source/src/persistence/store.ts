import { liveQuery } from 'dexie'
import { create } from 'zustand'
import { database } from './database'
import { blankSave, newProfile, type AvatarId, type Profile, type Save } from './schema'

type Notice = { id: number; text: string; error: boolean }
type State = { save: Save; ready: boolean; failure: boolean; notice: Notice | null }
export const useGame = create<State>(() => ({ save: blankSave, ready: false, failure: false, notice: null }))
export const useProfile = () => useGame((state) => state.save.profiles.find((p) => p.id === state.save.activeId) ?? null)
let noticeVersion = 0
let noticeTimer: number | undefined
export function notify(text: string, error = false) {
  const id = ++noticeVersion
  clearTimeout(noticeTimer)
  useGame.setState({ notice: { id, text, error } })
  noticeTimer = window.setTimeout(() => {
    if (useGame.getState().notice?.id === id) useGame.setState({ notice: null })
  }, error ? 8000 : 4200)
}
export function reportError(error: unknown) {
  const message = error instanceof Error && /[А-Яа-яІіЇїЄєҐґ]/.test(error.message) ? error.message
    : 'Не вдалося зберегти зміну. Перевір доступ браузера до локального сховища.'
  notify(message, true)
}

function accept(save: Save) {
  if (save.revision >= useGame.getState().save.revision) useGame.setState({ save, ready: true, failure: false })
}
export function subscribeToSave() {
  const subscription = liveQuery(() => database.read()).subscribe({
    next: accept,
    error: () => useGame.setState({ ready: true, failure: true }),
  })
  return () => subscription.unsubscribe()
}

export async function changeSave(change: (save: Save) => Save) {
  const saved = await database.update(change)
  accept(saved)
  return saved
}

export async function updateProfile(id: string, change: (profile: Profile) => Profile) {
  return changeSave((save) => {
    const p = save.profiles.find((profile) => profile.id === id)
    if (!p) return save
    const changed = change(p)
    if (changed === p) return save
    return { ...save, profiles: save.profiles.map((profile) => profile.id === id ? changed : profile) }
  })
}

export async function createProfile(name: string, avatar: AvatarId) {
  const profile = newProfile(name, avatar)
  await changeSave((save) => {
    if (save.profiles.length >= 40) throw new Error('Досягнуто ліміту у 40 локальних профілів.')
    return { ...save, profiles: [...save.profiles, profile], activeId: profile.id }
  })
  return profile
}

export async function importProfiles(imported: Save) {
  const profiles = imported.profiles.map((p) => ({ ...p, id: crypto.randomUUID() }))
  const active = imported.profiles.findIndex((p) => p.id === imported.activeId)
  if (profiles.length === 0) throw new Error('У цьому файлі ще немає профілів.')
  return changeSave((save) => {
    if (profiles.length + save.profiles.length > 40) throw new Error('Імпорт перевищить ліміт у 40 профілів.')
    return { ...save, profiles: [...save.profiles, ...profiles], activeId: profiles[active].id }
  })
}
