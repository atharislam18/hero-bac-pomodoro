/* HERO STUDY — offline-first service worker */
const VERSION = '2026-12-22.3';
const APP_CACHE = `hero-study-app-${VERSION}`;
const CDN_CACHE = `hero-study-cdn-${VERSION}`;
const APP_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './pwa-register.js',
  './offline.html',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg'
];
const SAFE_CDN_HOSTS = new Set(['cdnjs.cloudflare.com']);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    await cache.addAll(APP_FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('hero-study-') && ![APP_CACHE, CDN_CACHE].includes(key))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Cache Font Awesome static assets after the first successful online load.
  // Live radio, YouTube, remote Quran audio and API calls are deliberately not cached in bulk.
  if (url.origin !== self.location.origin) {
    if (!SAFE_CDN_HOSTS.has(url.hostname)) return;
    event.respondWith((async () => {
      const cache = await caches.open(CDN_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) {
          try { await cache.put(request, response.clone()); } catch (_) {}
        }
        return response;
      } catch (error) {
        const fallback = await cache.match(request);
        if (fallback) return fallback;
        throw error;
      }
    })());
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(APP_CACHE);
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(request, response.clone()).catch(() => {});
          return response;
        }
      } catch (_) {}
      return (await cache.match(request))
        || (await cache.match('./index.html'))
        || (await cache.match('./'))
        || (await cache.match('./offline.html'));
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(APP_CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && url.origin === self.location.origin) {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    } catch (error) {
      throw error;
    }
  })());
});
