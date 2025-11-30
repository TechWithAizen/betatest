// Function to handle the auto-update and notification logic
(function() {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            // Service Worker is registered relative to the root of the Termux public directory (Public/)
            navigator.serviceWorker.register('./service-worker.js')
                .then(reg => {
                    console.log('Service Worker registered. Scope is:', reg.scope);

                    // --- Auto-Update System Logic ---
                    reg.addEventListener('updatefound', () => {
                        const newWorker = reg.installing;
                        newWorker.addEventListener('statechange', () => {
                            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                // New content has been fetched and is waiting to activate
                                console.log('New content available, waiting to refresh...');
                                
                                // 1. Show Update Toast (Toast is a global function from app.js)
                                if (window.showToast) {
                                    window.showToast('Update available - refreshing...', 'update');
                                }
                                
                                // 2. Send 'skipWaiting' message to the waiting Service Worker
                                newWorker.postMessage({ type: 'SKIP_WAITING' });
                            }
                        });
                    });
                })
                .catch(err => {
                    console.error('Service Worker registration failed:', err);
                });
                
            // Listen for the Service Worker's message to know when it has taken control (i.e., new version is active)
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                // This fires when the new service worker takes over control of the page.
                console.log('New Service Worker activated. Reloading the page.');
                window.location.reload();
            });
        });
    }
})();