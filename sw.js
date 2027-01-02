// Sophia Oracle — Service Worker for true offline PWA
const CACHE_VERSION = 'sophia-v105';
// Every script is asked for with its version (?v=105), here, in index.html and in the modules' imports. The page comes
// from the network and the scripts from this cache, so without it a new page would run on the last version's scripts.
// test-one-version.js checks that the three agree.

// The bare shell — if any of THESE fail the install is pointless, so they're
// the atomic core. Everything else is best-effort (see EXTRA_URLS).
const CORE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './care.js?v=105',            // the crisis-words check: the page must never run without it
];

// All local assets the app needs to run fully offline after first load:
// every JS module the page loads, plus icons. Cached best-effort so one
// missing file can't abort the whole precache (cache.addAll is all-or-nothing).
const EXTRA_URLS = [
  // EEG / analysis modules (classic scripts)
  './athena-core.js?v=105',
  // The brain reading: contact, shares, change from your start, the 27
  './aetheria-reading.js?v=105',
  './sophia-reading.js?v=105',
  './sophia-meanings.js?v=105',
  './sophia-safety.js?v=105',
  './sophia-sense.js?v=105',
  './sophia-feel.js?v=105',
  './sophia-feel.bin?v=105',
  './sophia-ear.js?v=105',
  './sophia-ear.bin?v=105',
  './sophia-counts.js?v=105',
  './interval-analysis.js?v=105',
  './prescription-engine.js?v=105',
  './spiral-wave.js?v=105',
  './neurodynamics.js?v=105',
  // Calibration & provenance + sensor stack
  './aetheria-signal.js?v=105',
  './aetheria-bus.js?v=105',
  './hrv-analysis.js?v=105',
  './sensor-base.js?v=105',
  './polar-h10.js?v=105',
  './polar-wiring.js?v=105',
  // Divination toolset (I Ching, geomancy, tarot, runes, cube walk, bibliomancy)
  './divination-core.js?v=105',
  './qimen-core.js?v=105',
  // Personal baseline store for state-mode pivots (device+montage keyed)
  './baseline-core.js?v=105',
  // Agentic core — ES modules. The bootstrap is loaded by the page; the others
  // are pulled in by its import graph, so they need caching in their own right
  // or the loop goes missing on an offline cold start.
  './sophia-agent-bootstrap.js?v=105',
  './agent-core.js?v=105',
  './tools/web-search.js?v=105',
  './tools/astrology.js?v=105',
  // astrology_report's own module graph (offline natal charts — no ephemeris files)
  './tools/astro-place.js?v=105',
  './tools/astro-chart.js?v=105',
  './tools/astro-memory.js?v=105',
  './tools/astro-ephemeris.js?v=105',
  // EEG analysis tool (standalone page, works offline)
  './transduction-solver.html',
  // Icons
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
];

// From the site itself, never the browser's older copy (the site lets browsers keep a file for ten minutes).
const fresh = (url) => new Request(url, { cache: 'reload' });

// Install: pre-cache the shell (atomic) + all local assets (best-effort).
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      await cache.addAll(CORE_URLS.map(fresh)); // must succeed
      // Best-effort: cache each extra asset individually so a single 404
      // (e.g. an icon not generated yet) doesn't sink the rest.
      await Promise.all(EXTRA_URLS.map((url) =>
        cache.add(fresh(url)).catch((err) => console.warn('SW precache skipped', url, err && err.message))
      ));
    })
  );
  self.skipWaiting();
});

// Activate: clean old SOPHIA caches only — never touch transformers-cache
// (that's where the multi-GB model files are stored by transformers.js)
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('sophia-') && key !== CACHE_VERSION)
          .map(async (key) => {
            // the model runtime lives here too: without it a downloaded model cannot start offline
            try { const from = await caches.open(key), to = await caches.open(CACHE_VERSION); for (const q of await from.keys()) if (q.url.startsWith('https://cdn.jsdelivr.net/') && !(await to.match(q))) await to.put(q, await from.match(q)); } catch (e) {}
            return caches.delete(key);
          })
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch handler
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Skip non-GET
  if (event.request.method !== 'GET') return;

  // Skip API calls (LM Studio, Ollama, etc.)
  if (url.pathname.includes('/v1/chat/completions')) return;
  if (url.pathname.includes('/api/')) return;

  // DON'T intercept HuggingFace model downloads — let transformers.js
  // manage its own cache (transformers-cache). Intercepting these causes
  // re-downloads on every SW update and wastes gigabytes of bandwidth.
  if (url.hostname.includes('huggingface.co')) return;

  // Network-first for CDN JS libraries (transformers.js runtime, etc.)
  if (url.hostname.includes('cdn.jsdelivr.net')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Network-first for HTML (ensures code updates are picked up immediately)
  // Cache-first for static assets (icons, manifest)
  if (event.request.mode === 'navigate' || url.pathname.endsWith('.html')) {
    event.respondWith(
      // Not kept here: the offline page and its scripts come from the install, as one matching set.
      fetch(event.request, { cache: 'no-cache' })
        .catch(() => caches.match(event.request, { ignoreSearch: true }).then((kept) => kept || caches.match('./index.html')))
    );
    return;
  }

  // Cache-first for static assets (icons, manifest)
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request).then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // No connection, and not under this version: the copy of the last version is better than none.
        return caches.match(event.request, { ignoreSearch: true }).then((kept) => kept || Response.error());
      });
    })
  );
});

// Handle messages from the page (e.g., cache generated icons)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CACHE_ICON') {
    const { url, blob } = event.data;
    caches.open(CACHE_VERSION).then((cache) => {
      cache.put(url, new Response(blob, {
        headers: { 'Content-Type': 'image/png' }
      }));
    });
  }
});
