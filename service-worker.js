const CACHE_NAME = 'aizitivity-pwa-v1.0.0'; // Versioned cache name
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './app.js', 
    './style.css',
    './sw-register.js',
    './manifest.json',
    './logoo.png',
    './logo.png', // Assuming this is your favicon
    // Standard dependencies
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap'
    // Add all icon paths (e.g., 'icons/icon-192x192.png')
];

// --- INSTALLATION: Caching Static Assets ---
self.addEventListener('install', (event) => {
    console.log('[Service Worker] Installing...');
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[Service Worker] Caching app shell');
                return cache.addAll(ASSETS_TO_CACHE);
            })
            // Force the waiting service worker to become the active service worker
            .then(() => self.skipWaiting())
    );
});

// --- ACTIVATION: Clean up old caches ---
self.addEventListener('activate', (event) => {
    console.log('[Service Worker] Activating...');
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('[Service Worker] Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim()) // Take immediate control of clients
    );
});

// --- FETCH: Cache-First Strategy ---
self.addEventListener('fetch', (event) => {
    // Only intercept HTTP/HTTPS requests (not chrome-extension: etc.)
    if (event.request.url.startsWith('http')) {
        event.respondWith(
            caches.match(event.request) // 1. Check the cache
                .then((response) => {
                    // Cache hit - return the cached response
                    if (response) {
                        return response;
                    }

                    // 2. Cache miss - go to the network
                    return fetch(event.request).then(
                        (response) => {
                            // Check if we received a valid response
                            if (!response || response.status !== 200 || response.type !== 'basic') {
                                return response;
                            }

                            // Clone the response. A response is a stream and can only be consumed once.
                            const responseToCache = response.clone();

                            // Open cache and put the new request/response pair in the cache
                            caches.open(CACHE_NAME)
                                .then((cache) => {
                                    cache.put(event.request, responseToCache);
                                });

                            return response;
                        }
                    ).catch((error) => {
                        console.error('Fetching failed:', event.request.url, error);
                        // Optional: Return a specific offline page if initial load fails (not required for this basic implementation as index.html is cached)
                        // return caches.match('offline.html');
                    });
                })
        );
    }
});


// --- Auto-Update System: Skip Waiting ---
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});