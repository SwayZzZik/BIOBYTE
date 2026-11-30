import runner from './runner.js?raw'
import frame from './frame.js?raw'
import type { TestCase } from '../game/types'

export type ExecutionStatus = 'passed' | 'failed' | 'timeout' | 'syntax' | 'runtime' | 'missing' | 'unavailable'
export type Execution = {
  status: ExecutionStatus
  details?: string
  logs: { level: 'log' | 'warn' | 'error'; text: string }[]
  tests: { passed: boolean; label?: string; expected: string; actual: string }[]
}
const policy = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'"
const frameDocument = `<!doctype html><html lang="uk"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}">
<script id="source" type="application/json">${JSON.stringify(runner).replaceAll('<', '\\u003c')}</script><script>${frame}</script></html>`

export function execute(source: string, name: string, cases: TestCase[], signal?: AbortSignal): Promise<Execution> {
  const failed = (status: ExecutionStatus): Execution => ({ status, logs: [], tests: [] })
  if (!globalThis.Worker || !globalThis.MessageChannel || signal?.aborted) return Promise.resolve(failed('unavailable'))
  return new Promise((resolve) => {
    const box = document.createElement('iframe')
    const channel = new MessageChannel()
    let settled = false
    function finish(result: Execution) {
      if (settled) return
      settled = true
      clearTimeout(watchdog)
      signal?.removeEventListener('abort', abort)
      channel.port1.close()
      box.remove()
      resolve(result)
    }
    const abort = () => finish(failed('unavailable'))
    const watchdog = window.setTimeout(() => finish(failed('timeout')), 2100)

    box.hidden = true
    box.title = 'Ізольоване виконання JavaScript'
    box.setAttribute('sandbox', 'allow-scripts')
    box.referrerPolicy = 'no-referrer'
    channel.port1.onmessage = (event: MessageEvent<Execution>) => finish(event.data)
    box.addEventListener('load', () => {
      try {
        box.contentWindow?.postMessage({ source, name, cases, timeout: 900 }, '*', [channel.port2])
      } catch {
        finish(failed('unavailable'))
      }
    }, { once: true })
    box.srcdoc = frameDocument
    signal?.addEventListener('abort', abort, { once: true })
    document.body.append(box)
  })
}

export const executionMessages: Record<ExecutionStatus, string> = {
  passed: 'Усі перевірені випадки пройшли.',
  failed: 'Результат відрізняється від очікуваного. Порівняй значення в тестах.',
  timeout: 'Перевищено ліміт часу. Перевір, чи завершується кожен цикл.',
  syntax: 'Синтаксична помилка. Перевір парність дужок, лапок і написання команд.',
  runtime: 'Помилка під час виконання. Перевір змінні та типи даних.',
  missing: 'Не знайдено потрібної функції. Перевір назву й оголошення.',
  unavailable: 'Не вдалося запустити ізольований редактор. Спробуй ще раз у сучасному браузері.',
}
