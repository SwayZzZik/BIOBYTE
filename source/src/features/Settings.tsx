import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { CircleAlert, Download, HardDrive, Plus, RotateCcw, Upload, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { downloadJson, calendarDate, readJsonFile } from '../app/format'
import { Avatar, Dialog, GameIcon, PageHeading, ProgressBar } from '../components/ui'
import { campaign, dayKey, firstMission } from '../game/campaign'
import { awardAchievements, campaignDone, levelOf, rankOf, xpPerLevel } from '../game/progress'
import { newProfile, parseBackup, type Settings } from '../persistence/schema'
import { changeSave, createProfile, importProfiles, notify, reportError, updateProfile, useGame, useProfile } from '../persistence/store'
import { ProfileForm } from './Onboarding'

export function ProfilePage() {
  const p = useProfile()
  const profiles = useGame((state) => state.save.profiles)
  const navigate = useNavigate()
  const [add, setAdd] = useState(false)
  return <div className="page-enter">
    <PageHeading eyebrow="ОБЛІК ЗМІНИ" title="Профіль оператора" description="Профілі зберігаються окремо в цьому браузері."
      aside={p && <button className="button button-primary" onClick={() => setAdd(true)}><Plus size={17} />Новий профіль</button>} />
    <div className="settings-grid">
      <section className="panel settings-panel">
        {p ? <>
          <div className="profile-identity"><Avatar avatar={p.avatar} size={62} /><div><h2>{p.name}</h2><span>{rankOf(p.xp)} · Рівень {levelOf(p.xp)}</span></div></div>
          <div className="profile-progress"><span>{p.xp % xpPerLevel} / {xpPerLevel} XP до наступного рівня</span>
            <ProgressBar value={p.xp % xpPerLevel} max={xpPerLevel} label="Досвід до наступного рівня" /></div>
          <div className="profile-summary"><span><strong>{p.xp}</strong> XP загалом</span><span><strong>{campaignDone(p)} / {campaign.length}</strong> місій</span><span><strong>{calendarDate(p.createdAt)}</strong> перша зміна</span></div>
          <Link className="text-link" to="/stats">Переглянути статистику</Link>
        </> : <><div className="panel-heading"><span className="section-icon"><UserRound size={24} /></span><div><h2>Новий оператор</h2><p>Обери ім’я й значок для першої зміни.</p></div></div>
          <ProfileForm submit="Створити профіль" onSave={async (name, avatar) => { await createProfile(name, avatar); navigate('/mission/' + firstMission) }} />
        </>}
      </section>
      {p && <section className="panel settings-panel"><h2>Редагування профілю</h2>
        <ProfileForm key={p.id} initialName={p.name} initialAvatar={p.avatar} submit="Зберегти профіль" onSave={async (name, avatar) => {
          await updateProfile(p.id, (current) => ({ ...current, name, avatar }))
          notify('Профіль збережено')
        }} />
      </section>}
    </div>
    {profiles.length > 0 && <section className="panel settings-panel home-section">
      <h2>Локальні профілі</h2><p>Зміни активного оператора, щоб продовжити з його прогресу.</p>
      <ul className="profile-list">{profiles.map((item) => <li key={item.id}>
        <Avatar avatar={item.avatar} /><div><strong>{item.name}</strong><span>Рівень {levelOf(item.xp)} · {campaignDone(item)} місій</span></div>
        {item.id === p?.id ? <span className="tag">Активний</span> : <button className="button button-secondary" onClick={() => {
          void changeSave((save) => ({ ...save, activeId: item.id })).catch(reportError)
        }}>Перемкнутися</button>}
      </li>)}</ul>
    </section>}
    {add && <Dialog title="Новий оператор" onClose={() => setAdd(false)}><ProfileForm onSave={async (name, avatar) => { await createProfile(name, avatar); setAdd(false) }} /></Dialog>}
  </div>
}

function OptionRow({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <div className="option-row"><div><strong>{title}</strong>{description && <p>{description}</p>}</div>{children}</div>
}

export function SettingsPage() {
  const p = useProfile()
  const save = useGame((state) => state.save)
  const [reset, setReset] = useState(false)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  function setOption<K extends keyof Settings>(key: K, value: Settings[K]) {
    if (p) void updateProfile(p.id, (current) => ({ ...current, settings: { ...current.settings, [key]: value } })).catch(reportError)
  }
  async function fromFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setBusy(true)
    try {
      const data = parseBackup(await readJsonFile(file))
      await importProfiles(data)
      notify('Імпортовані профілі додано до локального сховища.')
    } catch (error) { reportError(error) } finally { setBusy(false) }
  }
  return <div className="page-enter">
    <PageHeading eyebrow="ПАРАМЕТРИ СТАНЦІЇ" title="Налаштування" description="Керуй виглядом станції та резервними копіями." />
    {p ? <div className="settings-grid">
      <section className="panel settings-panel">
        <div className="panel-heading"><span className="section-icon"><GameIcon name="settings" /></span><div><h2>Інтерфейс</h2><p>Налаштування для {p.name}.</p></div></div>
        <OptionRow title="Тема"><select aria-label="Тема" value={p.settings.theme} onChange={(event) => setOption('theme', event.target.value as Settings['theme'])}>
          <option value="dark">Темна</option><option value="light">Світла</option><option value="contrast">Контрастна</option></select></OptionRow>
        <OptionRow title="Розмір тексту"><select aria-label="Розмір тексту" value={p.settings.textSize} onChange={(event) => setOption('textSize', event.target.value as Settings['textSize'])}>
          <option value="normal">Стандартний</option><option value="large">Великий</option></select></OptionRow>
        <OptionRow title="Анімація" description="Рух і переходи на панелях"><input className="switch" type="checkbox" role="switch" aria-label="Анімація" checked={p.settings.animations} onChange={(e) => setOption('animations', e.target.checked)} /></OptionRow>
        <OptionRow title="Зменшити рух" description="Вимикає декоративні анімації"><input className="switch" type="checkbox" role="switch" aria-label="Зменшити рух" checked={p.settings.reduceMotion} onChange={(e) => setOption('reduceMotion', e.target.checked)} /></OptionRow>
      </section>
      <section className="panel settings-panel">
        <div className="panel-heading"><span className="section-icon violet"><GameIcon name="signal" /></span><div><h2>Звук і сповіщення</h2><p>Сигнали під час роботи</p></div></div>
        <OptionRow title="Звукові ефекти" description="Короткий сигнал після успішної перевірки"><input className="switch" type="checkbox" role="switch" aria-label="Звукові ефекти" checked={p.settings.sound} onChange={(e) => setOption('sound', e.target.checked)} /></OptionRow>
        <OptionRow title="Сповіщення про досягнення"><input className="switch" type="checkbox" role="switch" aria-label="Сповіщення про досягнення" checked={p.settings.notifications} onChange={(e) => setOption('notifications', e.target.checked)} /></OptionRow>
        <Link to="/profile" className="text-link">Ім’я, значок та локальні профілі</Link>
      </section>
    </div> : <div className="inline-alert"><UserRound size={20} /><p>Створи або імпортуй профіль, щоб налаштувати інтерфейс.</p><Link to="/profile" className="text-link">До профілю</Link></div>}
    <section className="panel settings-panel home-section">
      <div className="panel-heading"><span className="section-icon"><HardDrive size={23} /></span><div><h2>Резервна копія</h2><p>JSON містить локальні профілі, налаштування та власні місії.</p></div></div>
      <div className="button-row">
        <button type="button" className="button button-secondary" disabled={!save.profiles.length} onClick={() => downloadJson('biobyte-' + dayKey() + '.json', { kind: 'biobyte-progress', state: save })}><Download size={17} />Експортувати прогрес</button>
        <button type="button" className="button button-secondary" disabled={busy} onClick={() => input.current?.click()}><Upload size={17} />{busy ? 'Перевірка файлу…' : 'Імпортувати прогрес'}</button>
        <input ref={input} type="file" aria-label="Файл прогресу" className="sr-only" tabIndex={-1} accept=".json,application/json" onChange={(event) => void fromFile(event)} />
      </div>
      <p className="settings-help">Імпорт додає копії профілів і вибирає активний профіль із резервної копії.</p>
    </section>
    {p && <section className="panel settings-panel home-section danger-panel">
      <div className="panel-heading"><span className="section-icon red"><CircleAlert size={21} /></span><div><h2>Скидання прогресу</h2><p>Видаляє історію навчання, XP, зірки та відкриті сектори активного профілю.</p></div></div>
      <button type="button" className="button button-danger" onClick={() => setReset(true)}><RotateCcw size={17} />Скинути прогрес</button>
    </section>}
    {p && reset && <Dialog title="Скинути прогрес оператора?" onClose={() => setReset(false)}>
      <p>Історію профілю «{p.name}» буде видалено. Після скидання перша місія знову стане початком кампанії.</p>
      <div className="button-row">
        <button type="button" className="button button-danger" disabled={busy} onClick={() => {
          setBusy(true)
          void updateProfile(p.id, (current) => awardAchievements({ ...newProfile(current.name, current.avatar, current.id, current.createdAt),
            settings: current.settings, custom: current.custom })).then(() => { setReset(false); notify('Прогрес скинуто.') }).catch(reportError).finally(() => setBusy(false))
        }}>Так, скинути прогрес</button>
        <button type="button" className="button button-secondary" onClick={() => setReset(false)}>Скасувати</button>
      </div>
    </Dialog>}
  </div>
}
