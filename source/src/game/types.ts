import type { Base } from './science'

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json }
export type ChapterId = 'genome' | 'cell' | 'enzyme' | 'population' | 'data'
export type Difficulty = 1 | 2 | 3
export type TestCase = { args: Json[]; expected: Json; label?: string }

export type CodeChallenge = {
  kind: 'code' | 'debug'
  name: string
  signature: string
  starter: string
  tests: TestCase[]
}
export type PredictionChallenge = { kind: 'prediction'; body: string; expected: Json }
export type SequenceChallenge = {
  kind: 'sequence'
  source: string
  sourceLabel: string
  outputLabel: string
  initial: string
  expected: string
  bases: Base[]
}
export type MatchChallenge = {
  kind: 'match'
  items: { id: string; label: string }[]
  slots: { id: string; label: string }[]
  expected: Record<string, string>
}
export type OrderChallenge = { kind: 'order'; steps: { id: string; label: string }[]; expected: string[] }
export type DataChallenge = {
  kind: 'dataset'
  rows: { id: string; value: number; note?: string }[]
  expected: string[]
  unit: string
  dataLabel: string
}
export type SimId = 'enzyme-substrate' | 'enzyme-half' | 'enzyme-fit' | 'enzyme-boss' |
  'energy' | 'energy-boss' | 'population-capacity' | 'population-compare' | 'population-boss' | 'alleles'
export type SimulationChallenge = { kind: 'simulation'; model: SimId }
export type Challenge = CodeChallenge | PredictionChallenge | SequenceChallenge | MatchChallenge |
  OrderChallenge | DataChallenge | SimulationChallenge
export type MissionBody = {
  title: string
  difficulty: Difficulty
  context: string
  objective: string
  theory: string
  instruction: string
  hints: [string, string]
  debrief: string
  challenge: Challenge
}
export type Stage = {
  title: string
  prompt: string
  challenge: Challenge
  hints: [string, string]
  feedback: string
}
export type Mission = Omit<MissionBody, 'challenge'> & {
  id: string
  chapter: ChapterId
  challenge: Challenge | { kind: 'boss'; stages: Stage[] }
}
export type CustomMission = Omit<MissionBody, 'challenge'> & {
  id: string
  challenge: CodeChallenge | PredictionChallenge | MatchChallenge
}
export type PlayableMission = Mission | CustomMission | (MissionBody & { id: string })
export type Chapter = {
  id: ChapterId
  title: string
  short: string
  accent: string
  focus: string
  intro: string
  outcome: string
  closing: string
  missions: Mission[]
}

export const challengeLabels: Record<PlayableMission['challenge']['kind'], string> = {
  code: 'Програмування', debug: 'Налагодження', sequence: 'Послідовність', match: 'Зіставлення',
  order: 'Упорядкування', dataset: 'Аналіз даних', prediction: 'Прогноз виводу',
  simulation: 'Симуляція', boss: 'Фінальна операція',
}
