import { describe, expect, it } from 'vitest'
import { alleleSeries, complement, gcContent, iqrBounds, logisticPopulation, mean, michaelisMenten, transcribe } from '../src/game/science'
import { initialParameters, simulations } from '../src/game/simulations'
import type { SimId } from '../src/game/types'

describe('генетика', () => {
  it('відтворює антипаралельну нитку й приймає малі літери', () => {
    expect(complement('aTgC')).toBe('TACG')
    expect(complement(complement('GCAAT'))).toBe('GCAAT')
    expect(() => complement('AGX')).toThrow(RangeError)
  })
  it('обчислює відсоток GC та враховує пустий вхід', () => {
    expect(gcContent('ATGC')).toBe(50)
    expect(gcContent('agc')).toBeCloseTo(200 / 3)
    expect(gcContent('ATAT')).toBe(0)
    expect(gcContent('')).toBe(0)
  })
  it('транскрибує матричну нитку в РНК', () => {
    expect(transcribe('TACGAT')).toBe('AUGCUA')
    expect(transcribe('')).toBe('')
    expect(() => transcribe('AU')).toThrow(RangeError)
  })
})

describe('наукові моделі', () => {
  it('відтворює нуль, напівнасичення й асимптоту Міхаеліса — Ментен', () => {
    expect(michaelisMenten(0, 4, 12)).toBe(0)
    expect(michaelisMenten(4, 4, 12)).toBe(6)
    expect(michaelisMenten(6, 2, 16)).toBe(12)
    expect(michaelisMenten(4e6, 4, 12)).toBeCloseTo(12, 4)
    expect(() => michaelisMenten(1, 0, 12)).toThrow(RangeError)
  })
  it('зберігає початкову величину та прямує до K з обох боків', () => {
    expect(logisticPopulation(0, 20, 0.24, 100)).toBe(20)
    expect(logisticPopulation(20, 0, 0.24, 100)).toBe(0)
    expect(logisticPopulation(48, 100, 0.24, 100)).toBe(100)
    expect(logisticPopulation(16, 20, 0.24, 100)).toBeCloseTo(92.08, 1)
    expect(logisticPopulation(30, 120, 0.24, 80)).toBeCloseTo(80.02, 1)
    expect(() => logisticPopulation(1, 12, 0.24, 0)).toThrow(RangeError)
  })
  it('обчислює зміну частоти алеля за двома переходами', () => {
    const series = alleleSeries(0.8, 0.07, 0.02, 12)
    expect(series[1]).toBeCloseTo(0.748)
    expect(series[12]).toBeGreaterThan(0.38)
    expect(series[12]).toBeLessThan(0.44)
    expect(alleleSeries(0.3, 0, 0, 5)).toEqual(Array(6).fill(0.3))
  })
  it('обчислює середнє та межі IQR, зберігаючи нуль', () => {
    expect(mean([0, 2, 4])).toBe(2)
    expect(mean([])).toBe(null)
    const bounds = iqrBounds([20.8, 11.2, 11.7, 12.1, 12.4, 12.6, 13, 13.2])
    expect(bounds.low).toBeCloseTo(10.1)
    expect(bounds.high).toBeCloseTo(14.9)
  })
})

export const calibration: Record<SimId, Record<string, number>> = {
  'enzyme-substrate': { s: 4 }, 'enzyme-half': { km: 6 }, 'enzyme-fit': { km: 3, vmax: 14 },
  'enzyme-boss': { s: 3 }, energy: { cycles: 2, pumps: 2 }, 'energy-boss': { cycles: 3, pumps: 4 },
  'population-capacity': { k: 100 }, 'population-compare': { r: 0.27 }, 'population-boss': { k: 80 }, alleles: { loss: 7 },
}

describe('цілі симуляцій', () => {
  for (const [id, solution] of Object.entries(calibration)) {
    it(id + ' можна відкалібрувати доступними параметрами', () => {
      const sim = simulations[id as SimId]
      const initial = initialParameters(sim)
      expect(sim.passes(initial)).toBe(false)
      const valid = { ...initial, ...solution }
      expect(sim.passes(valid)).toBe(true)
      expect(sim.view(valid).metrics.every((m) => Number.isFinite(m.value))).toBe(true)
      expect(sim.view(valid).plot?.series.length).toBeGreaterThan(0)
      for (const control of sim.controls) {
        expect(valid[control.id]).toBeGreaterThanOrEqual(control.min)
        expect(valid[control.id]).toBeLessThanOrEqual(control.max)
        const index = (valid[control.id] - control.min) / control.step
        expect(index).toBeCloseTo(Math.round(index), 8)
      }
    })
  }
})
