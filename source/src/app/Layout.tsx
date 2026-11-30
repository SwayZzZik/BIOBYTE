import { useEffect, useState } from 'react'
import { Bell, ChevronDown, ChevronRight, LayoutGrid, Menu, X } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Avatar, GameIcon, Logo, ProgressBar } from '../components/ui'
import { achievements, levelOf, xpPerLevel } from '../game/progress'
import { isDevMode } from '../persistence/dev-save'
import { useGame, useProfile } from '../persistence/store'
import { useActiveTime } from './hooks'

const nav = [
  { to: '/', label: 'Командний центр', icon: 'radar' },
  { to: '/map', label: 'Карта секторів', icon: 'layers' },
  { to: '/daily', label: 'Щоденні місії', icon: 'calendar' },
  { to: '/knowledge', label: 'База знань', icon: 'book' },
]
const secondary = [
  { to: '/achievements', label: 'Досягнення', icon: 'trophy' },
  { to: '/stats', label: 'Статистика', icon: 'stats' },
  { to: '/editor', label: 'Редактор місій', icon: 'pen' },
  { to: '/settings', label: 'Налаштування', icon: 'settings' },
]
function MenuItems({ entries, onClick }: { entries: typeof nav; onClick: () => void }) {
  return entries.map(({ to, label, icon }) => <NavLink to={to} end={to === '/'} key={to} onClick={onClick}>
    {to === '/' ? <LayoutGrid size={18} strokeWidth={1.75} /> : <GameIcon name={icon} size={18} />}
    {label}
  </NavLink>)
}

export function Layout() {
  const { pathname } = useLocation()
  const p = useProfile()
  const notice = useGame((state) => state.notice)
  const [menuPath, setMenuPath] = useState<string | null>(null)
  const [noticePath, setNoticePath] = useState<string | null>(null)
  const closeMenu = () => setMenuPath(null)
  const menuOpen = menuPath === pathname
  const notificationsOpen = noticePath === pathname
  const route = [...nav, ...secondary].find((item) => item.to !== '/' && pathname.startsWith(item.to))
  const pageName = route?.label ?? (pathname.startsWith('/mission') ? 'Операція' : pathname.startsWith('/sector') ? 'Сектор' : pathname.startsWith('/profile') ? 'Профіль' : pathname.startsWith('/ending') ? 'Фінал' : 'Огляд комплексу')
  const xp = p?.xp ?? 0
  const level = levelOf(xp)
  const latest = achievements.filter((item) => p?.earned[item.id]).sort((a, b) => (p?.earned[b.id] ?? '').localeCompare(p?.earned[a.id] ?? '')).slice(0, 4)
  const settings = p?.settings

  useActiveTime(p?.id, /^\/(mission|daily\/play|knowledge|editor)/.test(pathname))
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => {
    document.documentElement.dataset.theme = settings?.theme ?? 'dark'
    document.documentElement.dataset.text = settings?.textSize ?? 'normal'
    document.documentElement.dataset.motion = settings?.reduceMotion || settings?.animations === false ? 'off' : 'on'
  }, [settings])
  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenuPath(null); setNoticePath(null) }
    }
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [])

  return <div className="app-shell">
    <a href="#main-content" className="skip-link" onClick={(event) => { event.preventDefault(); document.getElementById('main-content')?.focus() }}>До основного вмісту</a>
    {menuOpen && <button className="drawer-scrim" aria-label="Закрити навігацію" onClick={closeMenu} />}
    <aside className={`sidebar ${menuOpen ? 'drawer-open' : ''}`}>
      <div className="sidebar-top"><Logo /><button type="button" className="icon-button drawer-close" aria-label="Закрити меню" onClick={closeMenu}><X size={20} /></button></div>
      <nav className="nav-block" aria-label="Основна навігація">
        <span className="nav-title">ЛАБОРАТОРІЯ</span>
        <MenuItems entries={nav} onClick={closeMenu} />
      </nav>
      <nav className="nav-block nav-second" aria-label="Інструменти оператора">
        <span className="nav-title">ОПЕРАТОР</span>
        <MenuItems entries={secondary} onClick={closeMenu} />
      </nav>
      <div className="sidebar-bottom">
        <Link to="/profile" className="sidebar-profile" onClick={closeMenu}>
          <Avatar avatar={p?.avatar} size={35} />
          <span><strong>{p?.name ?? 'Профіль оператора'}</strong><small>{p ? `Рівень ${level}` : 'Гостьовий режим'}</small></span>
          <ChevronRight size={15} aria-hidden="true" />
        </Link>
        {p && <div className="sidebar-xp"><ProgressBar value={xp % xpPerLevel} max={xpPerLevel} label="Досвід до наступного рівня" /></div>}
        <div className="local-status"><span className="status-dot" /> Локальний режим <span className="version">v1.0</span></div>
      </div>
    </aside>
    <div className="main-column">
      {isDevMode && <div className="dev-mode-banner">Дев Мод</div>}
      <header className="topbar">
        <div className="breadcrumb">
          <button className="icon-button menu-trigger" type="button" aria-label="Відкрити меню" aria-expanded={menuOpen} onClick={() => setMenuPath(menuOpen ? null : pathname)}><Menu size={22} /></button>
          <span className="topbar-terminal"><GameIcon name="radar" size={17} /><span>Комплекс BIOBYTE</span></span>
          <ChevronRight size={14} className="breadcrumb-chevron" aria-hidden="true" />
          <span className="breadcrumb-current">{pageName}</span>
        </div>
        <div className="topbar-actions">
          <div className="notice-container">
            <button className="icon-button topbar-icon" type="button" aria-label="Сповіщення" aria-expanded={notificationsOpen}
              onClick={() => setNoticePath(notificationsOpen ? null : pathname)}><Bell size={19} /></button>
            {notificationsOpen && <div className="notice-dropdown">
              <strong>Останні досягнення</strong>
              {latest.length ? latest.map((item) => <Link key={item.id} to="/achievements" onClick={() => setNoticePath(null)}><GameIcon name={item.icon} size={16} />{item.title}</Link>)
                : <p>Нові досягнення з’являться після перших операцій.</p>}
            </div>}
          </div>
          <Link to="/profile" className="topbar-profile" aria-label="Профіль оператора"><Avatar avatar={p?.avatar} size={32} />
            <span>{p?.name ?? 'Гість'}</span><ChevronDown size={14} aria-hidden="true" /></Link>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="content"><Outlet /></main>
      <footer className="app-footer"><span>BIOBYTE <span aria-hidden="true">/</span> Код життя</span><Link to="/knowledge">Довідник оператора</Link></footer>
    </div>
    {notice && <div className={`toast ${notice.error ? 'error' : ''}`} role={notice.error ? 'alert' : 'status'}>
      <GameIcon name={notice.error ? 'signal' : 'badge'} size={19} />
      <span>{notice.text}</span>
      <button type="button" className="icon-button" aria-label="Закрити сповіщення" onClick={() => useGame.setState({ notice: null })}><X size={17} /></button>
    </div>}
  </div>
}
