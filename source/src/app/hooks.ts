import { useEffect, useState } from 'react'
import { dayKey } from '../game/campaign'
import { saveSession } from '../game/progress'
import type { Session } from '../persistence/schema'
import { notify, updateProfile } from '../persistence/store'

export function useDay() {
  const [day, setDay] = useState(dayKey)
  useEffect(() => {
    const refresh = () => setDay(dayKey())
    const timer = window.setInterval(refresh, 15_000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return day
}

export function useActiveTime(profileId: string | undefined, enabled: boolean) {
  useEffect(() => {
    if (!profileId || !enabled) return
    const owner = profileId
    const idle = 45_000
    let lastEvent = 0
    let checkpoint = Date.now()
    let activeMs = 0
    let session: Session | null = null
    let visible = document.visibilityState === 'visible'
    let errorShown = false

    function begin(now: number): Session {
      const time = new Date(now).toISOString()
      return { id: crypto.randomUUID(), startedAt: time, lastAt: time, activeMs: 0, day: dayKey(new Date(now)) }
    }
    function accrue(now: number) {
      if (visible && session) activeMs += Math.max(0, Math.min(now, lastEvent + idle) - checkpoint)
      checkpoint = now
    }
    function flush() {
      if (!session || activeMs < 1) return
      const delta = activeMs
      const snapshot = { ...session, lastAt: new Date(Math.min(Date.now(), lastEvent + idle)).toISOString() }
      activeMs = 0
      void updateProfile(owner, (p) => saveSession(p, snapshot, delta)).catch(() => {
        if (!errorShown) {
          errorShown = true
          notify('Не вдалося записати час цієї сесії.', true)
        }
      })
    }
    function interaction() {
      if (!visible) return
      const now = Date.now()
      accrue(now)
      if (!session || now - lastEvent > idle || session.day !== dayKey(new Date(now))) {
        flush()
        session = begin(now)
      }
      lastEvent = now
    }
    function tick() { accrue(Date.now()); flush() }
    function visibility() {
      tick()
      visible = document.visibilityState === 'visible'
      if (!visible) session = null
    }
    const events = ['pointerdown', 'keydown', 'input', 'touchstart'] as const
    for (const event of events) document.addEventListener(event, interaction, { capture: true, passive: true })
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', tick)
    const timer = window.setInterval(tick, 12_000)
    return () => {
      tick()
      clearInterval(timer)
      for (const event of events) document.removeEventListener(event, interaction, true)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', tick)
    }
  }, [profileId, enabled])
}
