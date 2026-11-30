export type Base = 'A' | 'T' | 'C' | 'G' | 'U'

const DNA_PAIR: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' }
const RNA_PAIR: Record<string, string> = { A: 'U', T: 'A', G: 'C', C: 'G' }

function dnaLetters(dna: string) {
  const normalized = dna.toUpperCase()
  if (!/^[ATGC]*$/.test(normalized)) throw new RangeError('Послідовність ДНК містить невідому основу.')
  return [...normalized]
}

export function complement(dna: string) {
  return dnaLetters(dna).map((base) => DNA_PAIR[base]).join('')
}

export function transcribe(template: string) {
  return dnaLetters(template).map((base) => RNA_PAIR[base]).join('')
}

export function gcContent(dna: string) {
  const letters = dnaLetters(dna)
  return letters.length ? 100 * letters.filter((c) => c === 'G' || c === 'C').length / letters.length : 0
}

export function michaelisMenten(substrate: number, km: number, vmax: number) {
  if (![substrate, km, vmax].every(Number.isFinite) || substrate < 0 || km <= 0 || vmax < 0) {
    throw new RangeError('Потрібні S ≥ 0, Kₘ > 0 і Vₘₐₓ ≥ 0.')
  }
  return vmax * substrate / (km + substrate)
}

export function logisticPopulation(time: number, n0: number, rate: number, capacity: number) {
  if (![time, n0, rate, capacity].every(Number.isFinite) || time < 0 || n0 < 0 || rate < 0 || capacity <= 0) {
    throw new RangeError('Потрібні t, N₀ і r ≥ 0 та K > 0.')
  }
  if (n0 === 0) return 0
  return capacity / (1 + (capacity / n0 - 1) * Math.exp(-rate * time))
}

export function alleleSeries(initial: number, loss: number, gain: number, generations: number) {
  if (![initial, loss, gain].every((v) => v >= 0 && v <= 1) || !Number.isInteger(generations) || generations < 0) {
    throw new RangeError('Частки мають лежати між 0 і 1, а кількість поколінь має бути цілою та невід’ємною.')
  }
  const points = [initial]
  for (let step = 1; step <= generations; step++) {
    const previous = points[step - 1]
    points.push(previous * (1 - loss) + (1 - previous) * gain)
  }
  return points
}

export function energyReserve(yieldUnits: number, cycles: number, pumps: number) {
  return 18 + yieldUnits * cycles - 3 * pumps
}

export function mean(values: number[]) {
  return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null
}

function median(sorted: number[]) {
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

export function iqrBounds(values: number[]) {
  if (values.length < 4) throw new RangeError('Для квартилів потрібно щонайменше чотири значення.')
  const sorted = [...values].sort((a, b) => a - b)
  const half = Math.floor(sorted.length / 2)
  const q1 = median(sorted.slice(0, half))
  const q3 = median(sorted.slice(-half))
  const iqr = q3 - q1
  return { q1, q3, low: q1 - 1.5 * iqr, high: q3 + 1.5 * iqr }
}
