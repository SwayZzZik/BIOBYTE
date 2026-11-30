/* The parent supplies a dedicated reply port. The worker never sees that port. */
addEventListener('message', function start(event) {
  if (event.source !== parent || !event.ports[0]) return
  removeEventListener('message', start)
  const port = event.ports[0]
  let worker
  let timer
  const results = new MessageChannel()
  function finish(result) {
    clearTimeout(timer)
    worker?.terminate()
    results.port1.close()
    if (url) URL.revokeObjectURL(url)
    port.postMessage(result)
    port.close()
  }
  let url
  try {
    const source = document.getElementById('source').textContent
    url = URL.createObjectURL(new Blob([JSON.parse(source)], { type: 'text/javascript' }))
    worker = new Worker(url)
    results.port1.onmessage = (reply) => finish(reply.data)
    worker.onerror = () => finish({ status: 'unavailable', logs: [], tests: [] })
    timer = setTimeout(() => finish({ status: 'timeout', logs: [], tests: [] }), event.data.timeout)
    worker.postMessage(event.data, [results.port2])
  } catch {
    finish({ status: 'unavailable', logs: [], tests: [] })
  }
})
