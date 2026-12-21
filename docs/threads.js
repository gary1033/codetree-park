// GitHub Pages does not offer per-file response headers. Only modify successful
// navigations to the thread frame or two explicitly opted-in course pages.
// Never store requests, exercise data, or responses in this service worker.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return;
  const url = new URL(req.url), scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const name = url.pathname.slice(scope.pathname.length);
  const frame = name === 'engine/session.html';
  const standalone = (name === 'python.html' || name === 'cpp.html') &&
    url.searchParams.get('threads') === '1';
  if (!frame && !standalone) return;
  event.respondWith(fetch(req).then(response => {
    if (!response.ok || response.redirected || response.type !== 'basic') return response;
    const headers = new Headers(response.headers);
    if (frame) headers.set('Document-Isolation-Policy','isolate-and-credentialless');
    else {
      headers.set('Cross-Origin-Opener-Policy','same-origin');
      headers.set('Cross-Origin-Embedder-Policy','require-corp');
    }
    return new Response(response.body, {status: response.status, statusText: response.statusText, headers});
  }));
});
