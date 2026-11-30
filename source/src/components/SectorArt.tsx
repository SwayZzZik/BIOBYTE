import { useId } from 'react'
import type { ChapterId } from '../game/types'

const dots = [[23, 25], [44, 75], [32, 52], [205, 72], [220, 42], [184, 22], [193, 91], [54, 19], [91, 19], [153, 90], [82, 99], [215, 95]]

function Helix() {
  const rungs = Array.from({ length: 18 }, (_, i) => {
    const x = 40 + i * 9.5
    return { x, y1: 57 + 20 * Math.cos(i * 0.58), y2: 57 - 20 * Math.cos(i * 0.58) }
  })
  return <g transform="rotate(-23 120 57)" stroke="currentColor">
    {rungs.map(({ x, y1, y2 }, i) => <g key={x} opacity={0.38 + (i % 4) * 0.12}>
      <line x1={x} x2={x} y1={y1} y2={y2} strokeWidth="1.1" />
      <circle cx={x} cy={y1} r="2.1" fill="currentColor" />
      <circle cx={x} cy={y2} r="2" fill="currentColor" />
    </g>)}
    <path d={rungs.map((p) => `${p.x},${p.y1}`).join(' ').replace(/^/, 'M').replaceAll(' ', ' L')} fill="none" strokeWidth="1.6" />
    <path d={rungs.map((p) => `${p.x},${p.y2}`).join(' ').replace(/^/, 'M').replaceAll(' ', ' L')} fill="none" strokeWidth="1.5" opacity=".75" />
  </g>
}

function Cell() {
  return <g transform="translate(120 55) rotate(-19)" stroke="currentColor" fill="none">
    <ellipse rx="64" ry="32" opacity=".34" strokeWidth="5" />
    <ellipse rx="65" ry="31" strokeWidth="1" />
    <ellipse rx="56" ry="25" opacity=".55" strokeDasharray="3 4" />
    <ellipse rx="17" ry="15" strokeWidth="1.7" fill="currentColor" fillOpacity=".15" />
    <ellipse rx="11" ry="8" opacity=".6" />
    <circle cx="-2" cy="2" r="3" fill="currentColor" />
    <path d="M-54 -7q17 -19 28 -5t-10 19q-17 1-18 -7zM29 4q22-14 24-3t-13 17q-12 1-11-14zM28-10q9-10 21-9M31-6q12-11 24-10M-23 17q12 7 22 5M-18 22q10 5 21 4" opacity=".7" />
    <path d="M-49-4q8-8 9-3t9-3M34 8q6-7 8-3t7-2" strokeWidth="1.4" />
    {[-44, -22, 25, 43].map((x, i) => <circle key={x} cx={x} cy={i % 2 ? -17 : 13} r="1.7" fill="currentColor" />)}
  </g>
}

function Reactor() {
  return <g stroke="currentColor" fill="none">
    <ellipse cx="120" cy="91" rx="53" ry="12" opacity=".22" />
    <ellipse cx="120" cy="86" rx="65" ry="15" opacity=".24" strokeDasharray="4 4" />
    <path d="M85 24v56c0 15 70 15 70 0V24M93 23v56m54-56v56" opacity=".72" />
    <path d="M83 41c0 12 74 12 74 0m-74 24c0 12 74 12 74 0m-68 14c0 10 62 10 62 0" opacity=".43" />
    <ellipse cx="120" cy="24" rx="35" ry="10" opacity=".98" />
    <ellipse cx="120" cy="24" rx="23" ry="6" opacity=".5" />
    <path d="M103 36v37m34-37v37" strokeWidth="4" opacity=".34" />
    <path d="M111 34v45m9-43v48m9-50v45" strokeWidth="1.3" opacity=".9" />
    <path d="M85 51H61v26m94-25h25v19M61 71h-9m9-5h-9m128-3h12M120 13V8" opacity=".65" />
    <circle cx="120" cy="51" r="8" fill="currentColor" fillOpacity=".22" />
  </g>
}

function Dome() {
  return <g stroke="currentColor" fill="none">
    <path d="M56 79a64 64 0 0 1 128 0z" fill="currentColor" fillOpacity=".095" strokeWidth="1.5" />
    <path d="M73 79a47 64 0 0 1 94 0M95 79a25 64 0 0 1 50 0M120 15v64M58 67q62-26 124 0M64 50q56-24 112 0M77 32q43-13 86 0" opacity=".45" />
    <ellipse cx="120" cy="79" rx="64" ry="12" fill="currentColor" fillOpacity=".07" opacity=".77" />
    <path d="M91 78V61m0 7q-12-10-15-2 6 7 15 5m1-5q9-12 14-5-4 7-14 8m35 12V49m0 13q-14-14-19-5 5 9 19 11m0-8q12-19 23-10-5 12-23 16m27 13V64m0 8q7-11 14-7-4 7-14 8" strokeWidth="1.35" />
    <ellipse cx="120" cy="88" rx="75" ry="12" opacity=".3" strokeDasharray="4 4" />
  </g>
}

function Core() {
  return <g stroke="currentColor" fill="none">
    <path d="M62 69l58-33 58 33-58 34zM62 69v9l58 33 58-33v-9M120 103v8" opacity=".55" />
    <path d="M76 52l44-25 44 25-44 25zM76 52v11l44 24 44-24V52M120 77v10" fill="currentColor" fillOpacity=".06" />
    <path d="M88 37l32-19 32 19-32 18zM88 37v13l32 18 32-18V37M120 55v13" strokeWidth="1.3" />
    <path d="M105 35l15-9 15 9-15 9z" fill="currentColor" fillOpacity=".34" />
    <path d="M63 74H37l-12 9m153-9h25l12 9M89 38H52l-15-9m114 9h37l14-12" opacity=".48" strokeDasharray="4 2" />
    <path d="M120 17V6m-9 7h18" opacity=".58" />
    <circle cx="25" cy="83" r="2" fill="currentColor" /><circle cx="215" cy="83" r="2" fill="currentColor" />
  </g>
}

export function SectorArt({ id, animate = false }: { id: ChapterId; animate?: boolean }) {
  const zone = useId().replaceAll(':', '')
  const render = { genome: Helix, cell: Cell, enzyme: Reactor, population: Dome, data: Core }[id]
  const Art = render
  return <svg viewBox="0 0 240 116" className={`sector-art ${animate ? 'floating-art' : ''}`} aria-hidden="true">
    <defs>
      <pattern id={zone + '-grid'} width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 16V0H16" stroke="currentColor" strokeWidth=".6" fill="none" /></pattern>
      <radialGradient id={zone + '-glow'}><stop stopColor="currentColor" stopOpacity=".26" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></radialGradient>
      <filter id={zone + '-blur'} x="-15%" y="-30%" width="130%" height="160%"><feGaussianBlur stdDeviation="3" /></filter>
    </defs>
    <ellipse cx="120" cy="57" rx="104" ry="70" fill={`url(#${zone}-glow)`} />
    <rect x="0" y="0" width="240" height="116" fill={`url(#${zone}-grid)`} opacity=".145" />
    {dots.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 4 === 0 ? 1.5 : 0.85} fill="currentColor" opacity={i % 3 ? '.32' : '.65'} />)}
    <path d="M14 28v-13h13m186 0h13v13M14 88v13h13m186 0h13V88" stroke="currentColor" opacity=".32" fill="none" />
    <g filter={`url(#${zone}-blur)`} opacity=".5"><Art /></g><Art />
  </svg>
}
