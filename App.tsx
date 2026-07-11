const CACHE_NAME = 'eunoia-cache-v2';

self.addEventListener('install', (event) => {
  // Force the waiting service worker to become the active service worker immediately
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          // Delete all old caches to clean out the stale index.html
          console.log('Deleting cache:', key);
          return caches.delete(key);
        })
      );
    }).then(() => {
      // Force active service worker to take control of all open clients/tabs
      return self.clients.claim();
    }).then(() => {
      // Find all open tabs and reload them to fetch fresh non-cached assets
      return self.clients.matchAll({ type: 'window' }).then((clients) => {
        clients.forEach((client) => {
          console.log('Reloading client:', client.url);
          client.navigate(client.url);
        });
      });
    })
  );
});

// Avoid caching any assets going forward to prevent future caching issues
self.addEventListener('fetch', (event) => {
  // Bypassing cache completely - let the browser fetch directly from the network
  return;
});

