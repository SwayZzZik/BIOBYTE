import { expect, type Page } from '@playwright/test'
import { initialParameters, simulations } from '../src/game/simulations'
import type { Challenge, SimId } from '../src/game/types'

const referenceCode: Record<string, string> = {
  countBase: 'function countBase(dna, base) { return [...dna].filter(letter => letter === base).length }',
  gcContent: 'function gcContent(dna) { return dna.length ? 100 * [...dna].filter(base => base === "G" || base === "C").length / dna.length : 0 }',
  reverseComplement: 'function reverseComplement(dna) { const pair = { A:"T", T:"A", C:"G", G:"C" }; return [...dna].reverse().map(n => pair[n]).join("") }',
  transport: 'function transport(delta, channel, pump, atp) { if (delta > 0 && channel) return "passive"; if (delta < 0 && pump && atp > 0) return "active"; return "blocked" }',
  velocity: 'function velocity(s, km, vmax) { return vmax * s / (km + s) }',
  velocitySeries: 'function velocitySeries(samples, km, vmax) { return samples.map(s => vmax * s / (km + s)) }',
  firstAtLeast: 'function firstAtLeast(samples, threshold) { return samples.findIndex(sample => sample >= threshold) }',
  nextPopulation: 'function nextPopulation(n, r, k) { return n + r * n * (1 - n / k) }',
  normalize: 'function normalize(reading, baseline) { return reading === null ? null : reading - baseline }',
  mean: 'function mean(values) { return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null }',
  withinRange: 'function withinRange(values, min, max) { return values.filter(n => n >= min && n <= max) }',
  meanGC: 'function meanGC(samples) { const parts = samples.filter(d => d.length).map(d => 100 * [...d].filter(n => n === "G" || n === "C").length / d.length); return parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : null }',
}

const targets: Record<SimId, Record<string, number>> = {
  'enzyme-substrate': { s: 4 }, 'enzyme-half': { km: 6 }, 'enzyme-fit': { km: 3, vmax: 14 },
  'enzyme-boss': { s: 3 }, energy: { cycles: 2, pumps: 2 }, 'energy-boss': { cycles: 3, pumps: 4 },
  'population-capacity': { k: 100 }, 'population-compare': { r: 0.27 }, 'population-boss': { k: 80 }, alleles: { loss: 7 },
}

export async function solve(page: Page, c: Challenge) {
  switch (c.kind) {
    case 'sequence': {
      for (const [i, base] of [...c.expected].entries()) if (c.initial[i] === '?') {
        await page.getByRole('button', { name: base, exact: true }).click()
      }
      await page.getByRole('button', { name: 'Перевірити ланцюг' }).click()
      break
    }
    case 'match':
      for (const slot of c.slots) await page.getByRole('combobox', { name: slot.label, exact: true }).selectOption(c.expected[slot.id])
      await page.getByRole('button', { name: 'Перевірити пари' }).click()
      break
    case 'order': {
      const order = c.steps.map((step) => step.id)
      for (const [to, id] of c.expected.entries()) {
        const step = c.steps.find((item) => item.id === id)!
        let from = order.indexOf(id)
        while (from > to) {
          await page.getByRole('button', { name: 'Вище: ' + step.label, exact: true }).click()
          const previous = order[from - 1]
          order[from - 1] = id
          order[from] = previous
          from--
        }
      }
      await page.getByRole('button', { name: 'Перевірити порядок' }).click()
      break
    }
    case 'prediction':
      await page.getByLabel('Очікуваний вивід', { exact: true }).fill(JSON.stringify(c.expected))
      await page.getByRole('button', { name: 'Перевірити прогноз' }).click()
      break
    case 'simulation': {
      const spec = simulations[c.model]
      const below = initialParameters(spec)
      for (const { label, id, step } of spec.controls) {
        const value = targets[c.model][id]
        if (value === undefined) continue
        const times = Math.round((value - below[id]) / step)
        const range = page.getByRole('slider', { name: label, exact: true })
        for (let i = 0; i < Math.abs(times); i++) await range.press(times > 0 ? 'ArrowRight' : 'ArrowLeft')
        await expect(range).toHaveValue(String(value))
      }
      await page.getByRole('button', { name: 'Перевірити експеримент' }).click()
      break
    }
    case 'dataset':
      for (const id of c.expected) await page.getByRole('checkbox', { name: 'Позначити зразок ' + id }).check()
      await page.getByRole('button', { name: 'Перевірити вибір' }).click()
      break
    case 'code':
    case 'debug':
      if (await page.getByRole('button', { name: 'Простий редактор' }).isVisible()) await page.getByRole('button', { name: 'Простий редактор' }).click()
      await page.getByRole('textbox', { name: 'Код JavaScript' }).fill(referenceCode[c.name])
      await page.getByRole('button', { name: 'Перевірити розв’язок' }).click()
      break
  }
}
