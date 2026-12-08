declare const self: ServiceWorkerGlobalScope

export {}

/**
 * Cache holding the app shell; bump the suffix only to force-drop every client's cache.
 */
const CACHE = 'pyramots-v1'

/**
 * Root of the app, which is also the service worker's scope.
 */
const SCOPE = self.registration.scope

/**
 * Files kept offline besides those the page references.
 */
const STATIC = ['manifest.webmanifest', 'favicon.svg', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png']

self.addEventListener('install', (event) => {
   event.waitUntil(cacheShell().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
   event.waitUntil(dropOldCaches().then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
   const { request } = event
   if (request.method !== 'GET' || !request.url.startsWith(SCOPE))
      return
   if (request.mode === 'navigate') {
      event.respondWith(fromNetworkFirst(request))
      event.waitUntil(cacheShell().catch(() => {}))
   }
   else {
      event.respondWith(fromCacheFirst(request))
   }
})

/**
 * Stores the page and every asset it references that is not cached yet, so the next launch works offline.
 */
async function cacheShell() {
   const cache = await caches.open(CACHE)
   const page = await fetch(SCOPE, { cache: 'no-cache' })
   const html = await page.clone().text()
   const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
      .map(match => new URL(match[1]!, SCOPE).href)
      .filter(url => url.startsWith(SCOPE))
   const wanted = [...new Set([...assets, ...STATIC.map(file => new URL(file, SCOPE).href)])]
   const cached = new Set((await cache.keys()).map(request => request.url))
   await cache.addAll(wanted.filter(url => !cached.has(url)))
   await cache.put(SCOPE, page)
   await pruneAssets(cache, assets)
}

/**
 * Forgets hashed assets that the current page no longer references.
 */
async function pruneAssets(cache: Cache, current: string[]) {
   const keys = await cache.keys()
   await Promise.all(keys
      .filter(request => request.url.includes('/assets/') && !current.includes(request.url))
      .map(request => cache.delete(request)))
}

/**
 * Removes caches left by an older service worker version.
 */
async function dropOldCaches() {
   const names = await caches.keys()
   await Promise.all(names.filter(name => name !== CACHE).map(name => caches.delete(name)))
}

/**
 * Fresh page when online; the cached page otherwise.
 */
async function fromNetworkFirst(request: Request) {
   try {
      return await fetch(request)
   }
   catch {
      return (await caches.match(SCOPE)) ?? Response.error()
   }
}

/**
 * Cached copy of an asset, fetched and stored on first use.
 */
async function fromCacheFirst(request: Request) {
   const cached = await caches.match(request)
   if (cached)
      return cached
   const response = await fetch(request)
   if (response.ok) {
      const cache = await caches.open(CACHE)
      await cache.put(request, response.clone())
   }
   return response
}
