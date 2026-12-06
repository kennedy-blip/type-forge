const CACHE_NAME = 'type-forge-shell-v1'
const CORE_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/typeforge-icon.svg',
  '/fonts/inter-variable.woff2',
  '/fonts/inter-variable.ttf',
  '/fonts/fraunces-variable.woff2',
  '/fonts/fraunces-variable.ttf',
  '/fonts/jetbrains-mono-variable.woff2',
  '/fonts/jetbrains-mono-variable.ttf',
]
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      const copy = response.clone()
      caches.open(CACHE_NAME).then(cache => cache.put('/', copy))
      return response
    }).catch(() => caches.match('/') || caches.match('/index.html')))
    return
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()))
    return response
  })))
})
