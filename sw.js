// Piano Tutor: offline support.
// The app's own files are fetched fresh whenever there is a connection, so an update shows up on the next visit.
// They come from the cache when there is no connection, or when the connection is too slow to be worth waiting for.
// The web fonts never change, so they come from the cache first.
const SHELL = 'pianotutor-shell-v1';
const FONTS = 'pianotutor-fonts-v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
// How long a page that is already in the cache waits for the network before it is shown anyway.
const PATIENCE = 3000;

self.addEventListener('install', (event) => {
  // Straight from the server: the browser's own copy of a file may be a few minutes old.
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('pianotutor-') === 0 && k !== SHELL && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Asks the server for the file itself: the browser's own copy may be up to ten minutes old on GitHub Pages.
function ask(req) {
  try { return fetch(new Request(req, { cache: 'no-cache' })); } catch (e) { return fetch(req); }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (FONT_HOSTS.indexOf(url.hostname) >= 0) {
    event.respondWith(
      caches.open(FONTS).then((cache) =>
        cache.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        }))
      )
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  // Each of the app's files is kept once, under its plain address: whatever follows a question mark makes no difference to it.
  const key = url.origin + url.pathname;
  event.respondWith(
    caches.open(SHELL)
      .then((cache) => cache.match(key).then((hit) => {
        // Not one of the app's files (anything else kept in the same place): the server's answer, as if this worker were not here.
        if (!hit) return fetch(req);
        const net = ask(req).then((res) => (res.ok ? cache.put(key, res.clone()).then(() => res, () => res) : res));
        // The answer is kept even when it arrives after the cached copy has been shown, so the next visit is up to date.
        event.waitUntil(net.catch(() => {}));
        return new Promise((resolve) => {
          const timer = setTimeout(() => resolve(hit), PATIENCE);
          net.then((res) => { clearTimeout(timer); resolve(res.ok ? res : hit); }, () => { clearTimeout(timer); resolve(hit); });
        });
      }))
      // A cache that cannot be opened must never stand between the page and the network.
      .catch(() => fetch(req))
  );
});
