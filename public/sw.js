const CACHE_NAME = 'gymbuddy-pwa-v31-disabled';

self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// V31: fetch'e müdahale yok; dosyalar doğrudan Firebase Hosting'den gelsin.
