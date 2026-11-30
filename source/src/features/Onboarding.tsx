import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Radio, TriangleAlert } from 'lucide-react'
import { Avatar, Dialog } from '../components/ui'
import { avatars, avatarLabels, type AvatarId } from '../persistence/schema'
import { createProfile, reportError } from '../persistence/store'
import { firstMission } from '../game/campaign'

export function AvatarPicker({ value, onChange }: { value: AvatarId; onChange: (value: AvatarId) => void }) {
  return <fieldset className="avatar-field">
    <legend>Позивний значок</legend>
    <div className="avatar-picker">
      {avatars.map((avatar) => <button key={avatar} type="button" aria-label={avatarLabels[avatar]} aria-pressed={avatar === value}
        title={avatarLabels[avatar]} className="avatar-choice" onClick={() => onChange(avatar)}><Avatar avatar={avatar} size={42} /></button>)}
    </div>
  </fieldset>
}

export function ProfileForm({ onSave, initialName = '', initialAvatar = 'dna', submit = 'Створити профіль' }: {
  onSave: (name: string, avatar: AvatarId) => Promise<unknown>; initialName?: string; initialAvatar?: AvatarId; submit?: string
}) {
  const [name, setName] = useState(initialName)
  const [avatar, setAvatar] = useState(initialAvatar)
  const [busy, setBusy] = useState(false)
  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim() || busy) return
    setBusy(true)
    try { await onSave(name.trim(), avatar) } catch (error) { reportError(error) } finally { setBusy(false) }
  }
  return <form className="form-stack" onSubmit={submitForm}>
    <label>Ім’я оператора<input value={name} onChange={(event) => setName(event.target.value)} maxLength={32} required placeholder="Введи ім’я або позивний" autoComplete="off" /></label>
    <AvatarPicker value={avatar} onChange={setAvatar} />
    <button className="button button-primary" type="submit" disabled={!name.trim() || busy}>{busy ? 'Збереження…' : submit}</button>
  </form>
}

export function Onboarding({ skip, onClose }: { skip: boolean; onClose: () => void }) {
  const [story, setStory] = useState(!skip)
  const navigate = useNavigate()
  return <Dialog title={story ? 'Аварія в комплексі BIOBYTE' : 'Реєстрація оператора'} onClose={onClose}>
    {story ? <>
      <div className="intro-telemetry">
        <div><Radio size={16} /> Канал зв’язку · активний</div>
        <div><TriangleAlert size={16} /> Основні системи · відключено</div>
        <div><Check size={16} /> Резервні геномні копії · доступні</div>
      </div>
      <p>Операторе, комплекс втратив зв’язок із п’ятьма секторами. Із резервної лінії відповідає лише геномний сканер.</p>
      <p>Виконуй завдання сектора, щоб відкрити наступний. Кожна місія містить наукову довідку й підказки. Перший ремонт покаже, як працює консоль.</p>
      <div className="button-row"><button className="button button-primary" onClick={() => setStory(false)}>Продовжити до профілю</button>
        <button className="button button-quiet" onClick={() => setStory(false)}>Пропустити вступ</button></div>
    </> : <>
      <p>Обери ім’я та значок. Профіль і прогрес зберігатимуться в цьому браузері.</p>
      <ProfileForm submit="Почати навчальну місію" onSave={async (name, avatar) => {
        await createProfile(name, avatar)
        onClose()
        navigate('/mission/' + firstMission)
      }} />
    </>}
  </Dialog>
}
