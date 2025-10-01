const CACHE_NAME = 'chat-app-v1';
const urlsToCache = [
  '/',
  '/static/style.css',
  '/static/icon-192x192.png',
  '/static/icon-512x512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => response || fetch(event.request))
  );
});

self.addEventListener('push', (event) => {
  const options = {
    body: event.data.text(),
    icon: '/static/icon-192x192.png',
    badge: '/static/notification-badge.png',
    vibrate: [100, 50, 100]
  };

  event.waitUntil(
    self.registration.showNotification('New Message', options)
  );
});