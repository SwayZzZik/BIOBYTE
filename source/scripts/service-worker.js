/* global names, version */
const prefix = 'biobyte-assets-'
const cacheName = prefix + version
const catalog = new Set(names.map((name) => new URL(name, self.registration.scope).href))
const index = new URL('index.html', self.registration.scope).href

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll([...catalog])))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith(prefix) && key !== cacheName).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const url = request.mode === 'navigate' ? index : request.url
  if (!catalog.has(url)) return
  event.respondWith(caches.open(cacheName).then(async (cache) => await cache.match(url) ?? fetch(request)))
})
