import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import {
  Activity, Atom, BadgeCheck, BarChart3, BookOpen, Bot, CalendarDays, Check, Code2, Compass, Database,
  Dna, FlaskConical, Flame, Globe, Layers, Leaf, LockKeyhole, Orbit, PencilRuler, Radar, ScanLine,
  Settings2, ShieldCheck, Star, Trophy, X, Zap, Bug, type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AvatarId } from '../persistence/schema'
import type { Chapter, Difficulty, PlayableMission } from '../game/types'

const icons: Record<string, LucideIcon> = {
  dna: Dna, bot: Bot, flask: FlaskConical, leaf: Leaf, scan: ScanLine, atom: Atom, signal: Activity, code: Code2,
  zap: Zap, orbit: Orbit, shield: ShieldCheck, layers: Layers, star: Star, compass: Compass, calendar: CalendarDays,
  flame: Flame, pen: PencilRuler, badge: BadgeCheck, globe: Globe, trophy: Trophy, bug: Bug, stats: BarChart3,
  book: BookOpen, settings: Settings2, cell: Atom, genome: Dna, enzyme: FlaskConical, population: Leaf, data: Database,
  boss: ShieldCheck, sequence: Dna, debug: Bug, match: Layers, order: Layers, dataset: BarChart3, prediction: Code2, simulation: FlaskConical,
  radar: Radar,
}
export function GameIcon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  const Icon = icons[name] ?? Radar
  return <Icon size={size} strokeWidth={1.75} className={className} aria-hidden="true" />
}

export function Logo() {
  return <Link to="/" className="brand" aria-label="BIOBYTE — центр керування">
    <img src={import.meta.env.BASE_URL + 'brand.svg'} width="40" height="40" alt="" />
    <span className="brand-text"><strong>BIO<span>BYTE</span></strong><small>КОД ЖИТТЯ</small></span>
  </Link>
}

export function Avatar({ avatar = 'scan', size = 38 }: { avatar?: AvatarId; size?: number }) {
  return <span className="avatar" style={{ width: size, height: size }}><GameIcon name={avatar} size={Math.round(size * 0.51)} /></span>
}

export function ProgressBar({ value, max = 100, label }: { value: number; max?: number; label: string }) {
  return <div className="progress-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)}>
    <span style={{ width: `${Math.min(100, value * 100 / max)}%` }} />
  </div>
}

export function Stars({ count }: { count: number }) {
  return <span className="stars" aria-label={`Оцінка: ${count} з 3 зірок`} role="img">
    {[1, 2, 3].map((n) => <Star key={n} size={16} strokeWidth={1.6} className={n <= count ? 'earned-star' : ''} aria-hidden="true" />)}
  </span>
}

export const difficulties: Record<Difficulty, string> = { 1: 'Початкова', 2: 'Середня', 3: 'Висока' }

export function PageHeading({ eyebrow, title, description, aside }: { eyebrow?: string; title: string; description?: string; aside?: ReactNode }) {
  return <header className="page-heading">
    <div>
      {eyebrow && <div className="eyebrow"><span className="eyebrow-mark" />{eyebrow}</div>}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
    {aside}
  </header>
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const element = ref.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return <dialog ref={ref} className="dialog" aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); onClose() }}>
    <div className="dialog-in">
      <button className="icon-button dialog-close" type="button" aria-label="Закрити" onClick={onClose}><X size={20} /></button>
      <h2 id={titleId}>{title}</h2>
      {children}
    </div>
  </dialog>
}

export function ChapterStatus({ state }: { state: 'locked' | 'active' | 'done' }) {
  const label = state === 'locked' ? 'Заблоковано' : state === 'done' ? 'Відновлено' : 'Доступно'
  return <span className={`chapter-status ${state}`}>
    {state === 'locked' ? <LockKeyhole size={12} /> : state === 'done' ? <Check size={13} /> : <span className="status-dot" />}
    {label}
  </span>
}

export const accentStyle = (chapter: Chapter): CSSProperties => ({ '--sector': chapter.accent } as CSSProperties)

export function MissionSymbol({ kind }: { kind: PlayableMission['challenge']['kind'] }) {
  return <span className={`mission-symbol symbol-${kind}`}><GameIcon name={kind} size={19} /></span>
}

export function EmptyState({ icon, title, children }: { icon: string; title: string; children?: ReactNode }) {
  return <div className="empty-state"><span className="section-icon"><GameIcon name={icon} /></span>
    <strong>{title}</strong>{children && <p>{children}</p>}
  </div>
}
