import { alleleSeries, energyReserve, logisticPopulation, michaelisMenten } from './science'
import type { SimId } from './types'

export type Point = { x: number; y: number; label?: string; id?: string }
export type Series = { name: string; points: Point[]; color?: string; dashed?: boolean; dots?: boolean; pointsOnly?: boolean }
export type Plot = {
  xLabel: string
  yLabel: string
  xMax: number
  yMax: number
  yMin?: number
  series: Series[]
  marker?: Point
  playback?: boolean
}
type Slider = { id: string; label: string; unit: string; min: number; max: number; step: number; initial: number }
type Values = Record<string, number>
type Metric = { label: string; value: number; unit: string }
export type Simulation = {
  title: string
  rule: string
  controls: Slider[]
  view: (values: Values) => { metrics: Metric[]; plot?: Plot }
  passes: (values: Values) => boolean
}

function slider(id: string, label: string, unit: string, min: number, max: number, step: number, initial: number): Slider {
  return { id, label, unit, min, max, step, initial }
}

const between = (value: number, low: number, high: number) => value >= low && value <= high
const substrate = (initial: number) => slider('s', 'Субстрат S', 'мМ', 0, 20, 0.25, initial)
const affinity = (initial: number) => slider('km', 'Стала Kₘ', 'мМ', 0.5, 12, 0.5, initial)
const velocity = (initial: number) => slider('vmax', 'Межа Vₘₐₓ', 'мкмоль/хв', 4, 24, 0.5, initial)
const outputRate = (values: Values) => michaelisMenten(values.s, values.km, values.vmax)
const samples = [1, 3, 9].map((x) => ({ x, y: michaelisMenten(x, 3, 14), label: `Контроль S = ${x} мМ` }))

function enzyme(controls: Slider[], fixed: Values, rule: string, checks: (values: Values) => boolean, showSamples = false): Simulation {
  return {
    title: 'Камера ферментативної кінетики',
    controls, rule,
    passes: (v) => checks({ ...fixed, ...v }),
    view: (v) => {
      const values = { ...fixed, ...v }
      const { s, km, vmax } = values
      const speed = outputRate(values)
      const points = Array.from({ length: 41 }, (_, i) => ({ x: i / 2, y: michaelisMenten(i / 2, km, vmax) }))
      return {
        metrics: [{ label: 'Швидкість v', value: speed, unit: 'мкмоль/хв' },
          { label: 'Стала Kₘ', value: km, unit: 'мМ' }, { label: 'Межа Vₘₐₓ', value: vmax, unit: 'мкмоль/хв' }],
        plot: {
          xLabel: 'Концентрація S, мМ', yLabel: 'Швидкість v, мкмоль/хв', xMax: 20, yMax: 25,
          series: [
            { name: 'Vₘₐₓ', color: '#9783ff', dashed: true, points: [{ x: 0, y: vmax }, { x: 20, y: vmax }] },
            { name: 'Крива моделі', points },
            { name: 'Kₘ', color: '#f5ba61', dashed: true, points: [{ x: km, y: 0 }, { x: km, y: vmax / 2 }] },
            ...(showSamples ? [{ name: 'Контрольні точки', color: '#f5ba61', pointsOnly: true, points: samples }] : []),
          ],
          marker: { x: s, y: speed, label: 'Поточна концентрація' },
        },
      }
    },
  }
}

function energy(boss: boolean): Simulation {
  const yieldUnits = boss ? 5 : 4
  return {
    title: 'Панель енергетичного балансу',
    rule: boss ? 'Помпи ≥ 4 · Цикли ≤ 3 · Запас 19–21 од.' : 'Помпи ≥ 2 · Цикли ≤ 3 · Запас 18–22 од.',
    controls: [slider('cycles', 'Цикли синтезу', 'циклів', 0, 5, 1, 1), slider('pumps', 'Активні помпи', 'помп', 0, 6, 1, 1)],
    passes: ({ cycles, pumps }) => cycles <= 3 && pumps >= (boss ? 4 : 2) &&
      (boss ? between(energyReserve(yieldUnits, cycles, pumps), 19, 21) : between(energyReserve(yieldUnits, cycles, pumps), 18, 22)),
    view: ({ cycles, pumps }) => ({
      metrics: [{ label: 'Залишок АТФ', unit: 'ум. од.', value: energyReserve(yieldUnits, cycles, pumps) },
        { label: 'Надходження', unit: 'ум. од.', value: cycles * yieldUnits }, { label: 'Витрати', unit: 'ум. од.', value: pumps * 3 }],
      plot: {
        xLabel: 'Кількість активних помп', yLabel: 'Залишок АТФ, ум. од.', xMax: 6, yMax: 45,
        series: [{ name: 'Запас за кількістю помп', points: Array.from({ length: 7 }, (_, x) => ({ x, y: energyReserve(yieldUnits, cycles, x) })) }],
        marker: { x: pumps, y: energyReserve(yieldUnits, cycles, pumps) },
      },
    }),
  }
}

function population(kind: 'capacity' | 'compare' | 'boss'): Simulation {
  const compare = kind === 'compare'
  const boss = kind === 'boss'
  const baseline = 0.15
  const initial = boss ? 120 : 20
  const goalTime = compare ? 8 : 16
  const rule = boss ? 'N(16) = 79–86 особин · K ≤ 85'
    : compare ? 'На кроці 8 на 20–29 особин більше за базовий прогноз' : 'N(16) = 90–97 особин'
  const controls = compare ? [slider('r', 'Темп росту r', '1/крок', 0.05, 0.5, 0.01, 0.15)]
    : [slider('k', 'Місткість K', 'особин', 40, 160, 5, boss ? 60 : 70)]
  const options = (v: Values) => ({ k: v.k ?? 100, r: v.r ?? 0.24 })
  const baseAt = logisticPopulation(goalTime, initial, baseline, 100)
  return {
    title: 'Модель популяційної динаміки', rule, controls,
    passes: (v) => {
      const { k, r } = options(v)
      const final = logisticPopulation(goalTime, initial, r, k)
      return compare ? between(final - baseAt, 20, 29) : boss ? k <= 85 && between(final, 79, 86) : between(final, 90, 97)
    },
    view: (v) => {
      const { k, r } = options(v)
      const points = Array.from({ length: 17 }, (_, x) => ({ x, y: logisticPopulation(x, initial, r, k) }))
      const metrics: Metric[] = [
        { label: `Прогноз N(${goalTime})`, value: points[goalTime].y, unit: 'особин' },
        compare ? { label: 'Різниця з базою', value: points[goalTime].y - baseAt, unit: 'особин' }
          : { label: 'Місткість K', value: k, unit: 'особин' },
        { label: 'Темп r', value: r, unit: '1/крок' },
      ]
      return { metrics, plot: {
        xLabel: 'Час, модельні кроки', yLabel: 'Чисельність N, особин', xMax: 16, yMax: compare ? 100 : 160, playback: true,
        series: [
          { name: 'Місткість K', color: '#9783ff', dashed: true, points: [{ x: 0, y: k }, { x: 16, y: k }] },
          { name: 'Прогноз', points },
          ...(compare ? [{
            name: 'Базова траєкторія', color: '#f5ba61', dashed: true,
            points: Array.from({ length: 17 }, (_, x) => ({ x, y: logisticPopulation(x, initial, baseline, k) })),
          }] : []),
        ],
        marker: points[goalTime],
      } }
    },
  }
}

const alleles: Simulation = {
  title: 'Модель частоти алеля A',
  rule: 'Частота A = 38–44% на кроці 12',
  controls: [slider('loss', 'Перехід A → a', '%', 0, 15, 1, 2)],
  passes: ({ loss }) => between(alleleSeries(0.8, loss / 100, 0.02, 12)[12], 0.38, 0.44),
  view: ({ loss }) => {
    const points = alleleSeries(0.8, loss / 100, 0.02, 12).map((p, x) => ({ x, y: 100 * p }))
    return {
      metrics: [{ label: 'Частота A на кроці 12', unit: '%', value: points[12].y },
        { label: 'Початкова частота', unit: '%', value: 80 }, { label: 'Перехід a → A', unit: '%', value: 2 }],
      plot: { xLabel: 'Покоління', yLabel: 'Частота A, %', xMax: 12, yMax: 100, playback: true,
        series: [{ name: 'Частота A', points }], marker: points[12] },
    }
  },
}

export const simulations: Record<SimId, Simulation> = {
  'enzyme-substrate': enzyme([substrate(1)], { km: 4, vmax: 12 }, 'Швидкість v = 5,8–6,2 мкмоль/хв', (v) => between(outputRate(v), 5.8, 6.2)),
  'enzyme-half': enzyme([affinity(2)], { s: 6, vmax: 16 }, 'При S = 6 мМ: v = 7,9–8,1 мкмоль/хв', (v) => between(outputRate(v), 7.9, 8.1)),
  'enzyme-fit': enzyme([affinity(6), velocity(9), substrate(3)], {}, 'Відхилення від кожної контрольної точки ≤ 0,3 мкмоль/хв',
    ({ km, vmax }) => samples.every(({ x, y }) => Math.abs(michaelisMenten(x, km, vmax) - y) <= 0.3), true),
  'enzyme-boss': enzyme([substrate(7)], { km: 2, vmax: 15 }, 'Швидкість v = 8,8–9,2 мкмоль/хв · S ≤ 6 мМ',
    (v) => v.s <= 6 && between(outputRate(v), 8.8, 9.2)),
  energy: energy(false), 'energy-boss': energy(true),
  'population-capacity': population('capacity'), 'population-compare': population('compare'), 'population-boss': population('boss'), alleles,
}

export function initialParameters(simulation: Simulation) {
  return Object.fromEntries(simulation.controls.map(({ id, initial }) => [id, initial]))
}
