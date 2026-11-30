import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, Route, Routes } from 'react-router-dom'
import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/cyrillic-400.css'
import './styles/global.css'
import './styles/laboratory.css'
import './styles/gameplay.css'
import './styles/tools.css'
import { Layout } from './app/Layout'
import { AchievementPage, StatsPage } from './features/Analytics'
import { CustomEditorPage } from './features/CustomEditor'
import { KnowledgePage } from './features/Knowledge'
import { ChapterPage, DailyPage, EndingPage, HomePage, MapPage } from './features/Laboratory'
import { CustomMissionPage, DailyMissionPage, OfficialMissionPage } from './features/Mission'
import { ProfilePage, SettingsPage } from './features/Settings'
import { EmptyState } from './components/ui'
import { subscribeToSave, useGame } from './persistence/store'

function App() {
  const ready = useGame((s) => s.ready)
  const failed = useGame((s) => s.failure)
  useEffect(() => subscribeToSave(), [])
  if (!ready) return <div className="boot" role="status"><strong>BIOBYTE</strong><span>Підключення локального сховища…</span></div>
  if (failed) return <div className="boot" role="alert"><strong>BIOBYTE</strong><p>Локальне сховище недоступне. Дозволь сайту зберігати дані й онови сторінку.</p>
    <button className="button button-primary" onClick={() => window.location.reload()}>Оновити сторінку</button></div>
  return <HashRouter>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="map" element={<MapPage />} />
        <Route path="sector/:id" element={<ChapterPage />} />
        <Route path="mission/:id" element={<OfficialMissionPage />} />
        <Route path="daily" element={<DailyPage />} />
        <Route path="daily/play" element={<DailyMissionPage />} />
        <Route path="knowledge" element={<KnowledgePage />} />
        <Route path="achievements" element={<AchievementPage />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="editor" element={<CustomEditorPage />} />
        <Route path="editor/play/:id" element={<CustomMissionPage />} />
        <Route path="ending" element={<EndingPage />} />
        <Route path="*" element={<div className="panel"><EmptyState icon="radar" title="Канал недоступний"><Link className="text-link" to="/">Командний центр</Link></EmptyState></div>} />
      </Route>
    </Routes>
  </HashRouter>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

if (import.meta.env.PROD && import.meta.env.MODE !== 'portable' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {
      // The application remains usable on a static server when caching is unavailable.
    })
  }, { once: true })
}
