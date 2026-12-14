export const TORA_CACHE_PREFIX = 'tora-cache-'

export function buildServiceWorkerSource(
  cacheVersion: string,
  precacheUrls: readonly string[],
): string {
  const safeVersion = cacheVersion.replace(/[^a-zA-Z0-9_-]/g, '') || 'v1'
  const uniqueUrls = Array.from(new Set(['./', ...precacheUrls]))

  return `/* TORA Offline Service Worker — auto-generated at build time */
const CACHE_NAME = '${TORA_CACHE_PREFIX}${safeVersion}';
const PRECACHE_URLS = ${JSON.stringify(uniqueUrls, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('${TORA_CACHE_PREFIX}') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  const isNavigation =
    request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html');

  if (isNavigation) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached =
            (await caches.match(request)) ||
            (await caches.match('./index.html')) ||
            (await caches.match('./'));
          return cached || Response.error();
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
`
}

export interface RegisterPwaOptions {
  onUpdateWaiting?: (applyUpdate: () => void) => void
  isProd?: boolean
  swUrl?: string
}

export function registerToraServiceWorker(
  options?: RegisterPwaOptions,
): () => void {
  const isProd = options?.isProd ?? import.meta.env.PROD
  if (
    !isProd ||
    typeof window === 'undefined' ||
    typeof navigator === 'undefined' ||
    !('serviceWorker' in navigator)
  ) {
    return () => {}
  }

  let disposed = false
  let reloading = false
  const swUrl = options?.swUrl ?? './sw.js'

  const triggerReloadOnControllerChange = () => {
    if (reloading) return
    reloading = true
    window.location.reload()
  }

  const notifyWaiting = (worker: ServiceWorker | null | undefined) => {
    if (!worker || disposed) return
    options?.onUpdateWaiting?.(() => {
      try {
        navigator.serviceWorker.addEventListener(
          'controllerchange',
          triggerReloadOnControllerChange,
          { once: true },
        )
        worker.postMessage({ type: 'SKIP_WAITING' })
      } catch {
        window.location.reload()
      }
    })
  }

  const register = async () => {
    try {
      const registration = await navigator.serviceWorker.register(swUrl)
      if (disposed) return

      if (registration.waiting && navigator.serviceWorker.controller) {
        notifyWaiting(registration.waiting)
      }

      registration.addEventListener('updatefound', () => {
        const installing = registration.installing
        if (!installing) return
        installing.addEventListener('statechange', () => {
          if (
            installing.state === 'installed' &&
            navigator.serviceWorker.controller
          ) {
            notifyWaiting(registration.waiting ?? installing)
          }
        })
      })
    } catch {
      // Safe no-op on restricted contexts / private mode
    }
  }

  if (document.readyState === 'complete') {
    void register()
  } else {
    const onLoad = () => {
      void register()
    }
    window.addEventListener('load', onLoad, { once: true })
    return () => {
      disposed = true
      window.removeEventListener('load', onLoad)
    }
  }

  return () => {
    disposed = true
  }
}
