// Grosspi Service Worker — auto-reload on chunk errors
const CACHE = 'grosspi-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  // Only intercept Next.js chunk requests
  if (!e.request.url.includes('/_next/static/')) return;

  e.respondWith(
    fetch(e.request).then(res => {
      // If chunk returns 404, tell all clients to reload
      if (res.status === 404) {
        self.clients.matchAll().then(clients => {
          clients.forEach(c => c.postMessage({ type: 'CHUNK_ERROR' }));
        });
      }
      return res;
    }).catch(() => {
      self.clients.matchAll().then(clients => {
        clients.forEach(c => c.postMessage({ type: 'CHUNK_ERROR' }));
      });
    })
  );
});

// ===== Avisos al celular =====
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch {}
  e.waitUntil(self.registration.showNotification(d.title || 'Copa Grosspi', {
    body: d.body || '',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-96x96.png',
    tag: d.tag || undefined,
    data: { url: d.url || '/' },
  }));
});

// Al tocar el aviso: si la app está abierta va directo a la pantalla; si no, la abre ahí
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async cs => {
    const c = cs[0];
    if (!c) return self.clients.openWindow(url);
    try { await c.focus(); } catch {}
    c.postMessage({ type: 'ABRIR', url });
  }));
});
