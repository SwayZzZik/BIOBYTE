import { useId } from 'react'
import { nf } from '../app/format'
import type { Plot as PlotData } from '../game/simulations'

export function Plot({ data, selected = [], onSelect }: { data: PlotData; selected?: string[]; onSelect?: (id: string) => void }) {
  const id = useId()
  const left = 68
  const right = 602
  const top = 20
  const bottom = 205
  const min = data.yMin ?? 0
  const x = (value: number) => left + (right - left) * value / data.xMax
  const y = (value: number) => bottom - (bottom - top) * (value - min) / (data.yMax - min)
  const ticks = [0, 1, 2, 3, 4]
  return <figure className="scientific-plot">
    <svg viewBox="0 0 620 260" role={onSelect ? 'group' : 'img'} aria-labelledby={id}>
      <title id={id}>{data.yLabel} залежно від величини «{data.xLabel}». {data.series.map((s) => s.name).join(', ')}.
        {data.marker ? ` Виділено x = ${nf.format(data.marker.x)}, y = ${nf.format(data.marker.y)}.` : ''}</title>
      {ticks.map((tick) => {
        const vy = min + (data.yMax - min) * tick / 4
        const vx = data.xMax * tick / 4
        return <g key={tick} className="plot-ticks">
          <path d={`M${left} ${y(vy)}H${right} M${x(vx)} ${top}V${bottom}`} />
          <text x={left - 9} y={y(vy) + 4} textAnchor="end">{nf.format(vy)}</text>
          <text x={x(vx)} y={bottom + 18} textAnchor="middle">{nf.format(vx)}</text>
        </g>
      })}
      <path d={`M${left} ${top}V${bottom}H${right}`} className="plot-axis" />
      <text x={(right + left) / 2} y={249} textAnchor="middle" className="plot-label">{data.xLabel}</text>
      <text transform={`translate(16 ${(top + bottom) / 2}) rotate(-90)`} textAnchor="middle" className="plot-label">{data.yLabel}</text>
      {data.series.map((series, i) => <g key={series.name + i} style={{ color: series.color ?? 'var(--accent)' }}>
        {!series.pointsOnly && <polyline points={series.points.map((p) => `${x(p.x)},${y(p.y)}`).join(' ')} className="plot-line" strokeDasharray={series.dashed ? '6 5' : undefined} />}
        {(series.dots || series.pointsOnly) && series.points.map((point, index) => {
          const selectable = Boolean(onSelect && point.id)
          const marked = Boolean(point.id && selected.includes(point.id))
          const choose = () => { if (point.id) onSelect?.(point.id) }
          return <g key={point.id ?? index} className={`plot-dot ${marked ? 'selected' : ''} ${selectable ? 'selectable' : ''}`}
            role={selectable ? 'button' : undefined} tabIndex={selectable ? 0 : undefined}
            aria-label={selectable ? `Точка ${point.id}: ${nf.format(point.y)}` : undefined} aria-pressed={selectable ? marked : undefined}
            onClick={selectable ? choose : undefined} onKeyDown={selectable ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose() }
            } : undefined}>
            {selectable && <circle cx={x(point.x)} cy={y(point.y)} r="13" fill="transparent" />}
            <circle className="plot-dot-inner" cx={x(point.x)} cy={y(point.y)} r={marked ? 6 : 4.5}><title>{point.label ?? nf.format(point.y)}</title></circle>
          </g>
        })}
      </g>)}
      {data.marker && <g className="plot-marker" aria-hidden="true">
        <path d={`M${x(data.marker.x)} ${bottom}V${y(data.marker.y)}H${left}`} strokeDasharray="3 5" />
        <circle cx={x(data.marker.x)} cy={y(data.marker.y)} r="7" />
        <circle cx={x(data.marker.x)} cy={y(data.marker.y)} r="3" />
      </g>}
    </svg>
    <figcaption>{data.series.map((series, i) => <span key={series.name + i}><i style={{ background: series.color ?? 'var(--accent)' }} />{series.name}</span>)}</figcaption>
  </figure>
}
