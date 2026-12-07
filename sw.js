// Service Worker - Central de Gestão
// Suporta notificações nativas, Web Push em segundo plano e cache básico offline

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Recebimento de Push em segundo plano (Web Push API / VAPID)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Central de Gestão',
    body: 'Você tem um lembrete agendado.',
    tag: 'central-gestao-reminder',
    data: { url: './' }
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch (e) {
      payload.body = event.data.text();
    }
  }

  const options = {
    body: payload.body,
    tag: payload.tag || 'central-gestao-reminder',
    renotify: true,
    requireInteraction: true,
    vibrate: [200, 100, 200],
    data: payload.data || { url: './' },
    actions: [
      { action: 'open', title: 'Abrir Painel' },
      { action: 'close', title: 'Dispensar' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(payload.title, options)
  );
});

// Clique na notificação
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'close') return;

  const targetUrl = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
