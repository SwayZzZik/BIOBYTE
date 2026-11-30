// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { SequenceEditor } from '../src/features/challenges/Logic'
import { sequence } from '../src/game/content-builders'

afterEach(cleanup)

it('перевіряє повністю заповнену послідовність з клавіатури', () => {
  const submit = vi.fn(async () => {})
  render(<SequenceEditor challenge={sequence('repair', 'TACCGG', 'AT?G?C')} busy={false} onCheck={submit} />)
  const check = screen.getByRole('button', { name: 'Перевірити ланцюг' })
  expect(check).toBeDisabled()
  const third = screen.getByRole('button', { name: 'Позиція 3: порожня' })
  fireEvent.keyDown(third, { key: 'g' })
  fireEvent.keyDown(third, { key: 'c' })
  expect(check).toBeEnabled()
  fireEvent.click(check)
  expect(submit).toHaveBeenCalledWith(true)
})

it('передає невдалий результат і дозволяє почати заново', () => {
  const submit = vi.fn(async () => {})
  render(<SequenceEditor challenge={sequence('rna', 'TA')} busy={false} onCheck={submit} />)
  fireEvent.click(screen.getByRole('button', { name: /^C$/ }))
  fireEvent.click(screen.getByRole('button', { name: /^G$/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Перевірити ланцюг' }))
  expect(submit).toHaveBeenCalledWith(false)
  fireEvent.click(screen.getByRole('button', { name: 'Скинути послідовність' }))
  expect(screen.getByRole('button', { name: 'Перевірити ланцюг' })).toBeDisabled()
})
