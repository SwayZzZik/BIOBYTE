/* Worker source. This file is embedded in an opaque-origin frame. */
;(function workerRuntime() {
  const listen = self.addEventListener.bind(self)
  const wrap = Function
  const stringify = JSON.stringify.bind(JSON)
  const parse = JSON.parse.bind(JSON)
  const own = Object.hasOwn
  const keys = Object.keys
  const getPrototype = Object.getPrototypeOf
  const plainPrototype = Object.prototype
  const isArray = Array.isArray
  const finite = Number.isFinite
  const absolute = Math.abs
  const push = Function.call.bind(Array.prototype.push)
  const slice = Function.call.bind(String.prototype.slice)
  const toString = String
  const isIdentifier = RegExp.prototype.test.bind(/^[a-zA-Z_$][a-zA-Z0-9_$]*$/)

  for (const property of [
    'fetch', 'WebSocket', 'WebTransport', 'XMLHttpRequest', 'EventSource', 'importScripts', 'RTCPeerConnection',
    'Worker', 'SharedWorker', 'indexedDB', 'caches', 'BroadcastChannel', 'navigator', 'cookieStore', 'postMessage',
    'close', 'onmessage',
  ]) {
    try { Object.defineProperty(self, property, { value: undefined, writable: false, configurable: false }) } catch { /* CSP and the opaque origin still apply. */ }
  }

  function print(value) {
    if (value === undefined) return 'undefined'
    if (typeof value === 'string') return slice(value, 0, 360)
    try {
      return slice(stringify(value) ?? toString(value), 0, 360)
    } catch {
      return '[Об’єкт]'
    }
  }

  function same(actual, expected, depth = 0) {
    if (depth > 100) return false
    if (typeof expected === 'number') {
      return typeof actual === 'number' && finite(actual) && absolute(actual - expected) <= 1e-7 * (1 + absolute(expected))
    }
    if (expected === null || typeof expected !== 'object') return actual === expected
    if (actual === null || typeof actual !== 'object' || isArray(actual) !== isArray(expected)) return false
    if (isArray(expected)) {
      if (actual.length !== expected.length) return false
    } else if (getPrototype(actual) !== plainPrototype && getPrototype(actual) !== null) return false
    const names = keys(expected)
    if (names.length !== keys(actual).length) return false
    for (const key of names) {
      if (!own(actual, key) || !same(actual[key], expected[key], depth + 1)) return false
    }
    return true
  }

  function errorDetails(error) {
    try { return slice(toString(error?.message ?? error), 0, 360) } catch { return '' }
  }

  listen('message', ({ data: { source, name, cases }, ports }) => {
    const output = ports[0]
    if (!output) return
    const send = output.postMessage.bind(output)
    const logs = []
    const tests = []
    const write = (level, args) => {
      if (logs.length >= 24) return
      let line = ''
      for (let i = 0; i < args.length && line.length < 360; i++) line += (i ? ' ' : '') + print(args[i])
      push(logs, { level, text: slice(line, 0, 360) })
    }
    const labConsole = Object.freeze({
      log: (...args) => write('log', args),
      info: (...args) => write('log', args),
      warn: (...args) => write('warn', args),
      error: (...args) => write('error', args),
    })
    try { Object.defineProperty(self, 'console', { value: labConsole, writable: false, configurable: false }) } catch { /* The function receives its own binding. */ }
    let factory
    try {
      if (!isIdentifier(name)) throw new SyntaxError()
      factory = wrap('console', '"use strict";\n' + source + '\n;return typeof ' + name + ' === "function" ? ' + name + ' : undefined;')
    } catch (error) {
      send({ status: 'syntax', details: errorDetails(error), logs, tests })
      return
    }
    let allPassed = true
    for (let i = 0; i < cases.length; i++) {
      const sample = cases[i]
      let test
      try {
        test = factory(labConsole)
        if (typeof test !== 'function') {
          send({ status: 'missing', logs, tests })
          return
        }
        const result = test(...parse(stringify(sample.args)))
        const passed = same(result, sample.expected)
        allPassed = allPassed && passed
        push(tests, { passed, label: sample.label, expected: print(sample.expected), actual: print(result) })
      } catch (error) {
        send({ status: 'runtime', details: errorDetails(error), logs, tests })
        return
      }
    }
    send({ status: allPassed ? 'passed' : 'failed', logs, tests })
  }, { once: true })
})()
