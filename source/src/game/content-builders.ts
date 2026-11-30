import { complement, transcribe } from './science'
import type { CodeChallenge, Json, MatchChallenge, OrderChallenge, SequenceChallenge, TestCase } from './types'

export function sequence(kind: 'repair' | 'complement' | 'rna', source: string, damaged = ''): SequenceChallenge {
  const rna = kind === 'rna'
  return {
    kind: 'sequence', source, sourceLabel: rna ? 'Матрична ДНК · 3′ → 5′' : 'Опорна ДНК · 3′ → 5′',
    outputLabel: rna ? 'РНК · 5′ → 3′' : 'Комплементарна ДНК · 5′ → 3′',
    initial: kind === 'repair' ? damaged : '?'.repeat(source.length),
    expected: rna ? transcribe(source) : complement(source),
    bases: rna ? ['A', 'U', 'C', 'G'] : ['A', 'T', 'C', 'G'],
  }
}

export function matching(pairs: [string, string][]): MatchChallenge {
  const slots = pairs.map(([, label], index) => ({ id: `slot-${index}`, label }))
  const items = pairs.map(([label], index) => ({ id: `item-${index}`, label }))
  const mixed = [...items.slice(1).reverse(), items[0]]
  return {
    kind: 'match', slots, items: mixed,
    expected: Object.fromEntries(slots.map((slot, index) => [slot.id, items[index].id])),
  }
}

export function ordering(labels: string[], scrambled: number[]): OrderChallenge {
  const steps = labels.map((label, index) => ({ id: String(index), label }))
  return { kind: 'order', steps: scrambled.map((index) => steps[index]), expected: steps.map((step) => step.id) }
}

export function testCases(tests: [Json[], Json, string?][]): TestCase[] {
  return tests.map(([args, expected, label]) => ({ args, expected, label }))
}

export function code(kind: CodeChallenge['kind'], name: string, params: string, body: string, tests: [Json[], Json, string?][]): CodeChallenge {
  return { kind, name, signature: `${name}(${params})`, starter: `function ${name}(${params}) {\n${body}\n}`, tests: testCases(tests) }
}
