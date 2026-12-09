/* iDrive service worker.
   Served at /sw.js (scope "/") with __BUILD__ replaced by the server's build
   fingerprint, so every deploy installs a fresh worker and old caches go.

   Strategy
   - App shell (navigations): network first, cached shell when offline.
   - /static/* : cache first (URLs carry ?v=<content hash>, so they never go stale).
   - Read-only content APIs: network first, cached copy when offline.
   - Anything personal or write-like (auth, progress, exams, instructor): network only. */
// The server answers with "Vary: Origin"; module/dynamic-import requests carry an Origin header the
// precache requests did not, so a strict match would miss offline. Ignore Vary on every cache lookup.
const IV = { ignoreVary: true };
const BUILD = "__BUILD__";
const SHELL = "idrive-shell-" + BUILD;
const STATIC = "idrive-static-" + BUILD;
const DATA = "idrive-data-v2";
const MODELS = "idrive-3d-v3";   // three.js + the 3D car, pinned versions: keep across deploys
const KEEP = [SHELL, STATIC, DATA, MODELS, "idrive-fonts-v1"];
const CROSS_CACHE = [/^https:\/\/icdn\.ibhax\.com\/latest\//, /^https:\/\/cdn\.ibhax\.com\/latest\/(?:ibhax-ds\.(?:css|js)|ichat-theme\.css)$/, /^https:\/\/cdn\.jsdelivr\.net\/npm\/three@/, /^https:\/\/raw\.githubusercontent\.com\/KhronosGroup\/glTF-Sample-Assets\//];

const FONTS = "idrive-fonts-v1";
const CACHEABLE_API = [
  /^\/api\/content\/(index|ui|glossary|svgs|signs\/|theory\/)/,
  /^\/api\/curriculum(\/lessons\/[^/]+|\/search-index)?$/,
  /^\/api\/library\//,
  /^\/api\/auth\/config$/,
  /^\/api\/offline\/manifest$/,
];
const FONT_HOSTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    // the bare shell (no page content) is the offline fallback for every page URL
    const res = await fetch("/shell", { cache: "no-store" });
    if (res.ok) {
      const html = await res.clone().text();
      await shell.put("/shell", res);
      // precache every versioned asset the shell references
      const urls = [...new Set([
        ...[...html.matchAll(/(?:src|href)="(\/static\/[^"]+)"/g)].map((m) => m[1]),
        ...[...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]),
      ])];
      urls.push("/manifest.webmanifest", "/static/img/icon-192.png", "/static/img/favicon.svg");
      const st = await caches.open(STATIC);
      await Promise.all(urls.map((u) => st.add(u).catch(() => {})));
    }
    const shared = await caches.open(MODELS);
    await Promise.all([
      'https://icdn.ibhax.com/latest/ibhax-ds.css?v=19759a7182dc',
      'https://icdn.ibhax.com/latest/ibhax-ds.js?v=19759a7182dc'
    ].map(async (url) => { try { const r = await fetch(url); if (r.ok) await shared.put(url, r); } catch (_) {} }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("idrive-") && !KEEP.includes(k)) await caches.delete(k);
    await self.clients.claim();
    // the page starts the offline pack (it knows whether the user is signed in)
  })());
});

/* ---------- offline pack: everything except account-only features ---------- */
let packRun = null;
async function tell(msg) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(msg);
}
/* Third-party files the app needs to look and work right offline: web fonts (design system + Google) and the three.js modules used by the 3D pages. */
const THIRD_W = 6;   // progress weight of each third-party job
const THREE_BASE = "https://cdn.jsdelivr.net/npm/three@0.170.0/";
const THREE_ENTRIES = ["build/three.module.min.js", "examples/jsm/controls/OrbitControls.js", "examples/jsm/environments/RoomEnvironment.js", "examples/jsm/loaders/GLTFLoader.js", "examples/jsm/loaders/RGBELoader.js", "examples/jsm/objects/Sky.js", "examples/jsm/postprocessing/EffectComposer.js", "examples/jsm/postprocessing/OutputPass.js", "examples/jsm/postprocessing/RenderPass.js", "examples/jsm/postprocessing/UnrealBloomPass.js", "examples/jsm/utils/BufferGeometryUtils.js"];
async function grab(url, cache, wantText) {
  if (await cache.match(url, IV)) return wantText ? (await cache.match(url, IV)).clone().text() : "";
  let res;
  try { res = await fetch(url); if (!res.ok) res = null; } catch (e) { res = null; }
  if (!res) { try { res = await fetch(url, { mode: "no-cors" }); } catch (e) { return ""; } }
  await cache.put(url, res.clone());
  if (!wantText || res.type === "opaque") return "";
  return res.text();
}
async function precacheThirdParty(shellHtml, withThree, tick) {
  const fonts = await caches.open(FONTS), shared = await caches.open(MODELS);
  const jobs = [];
  // design-system fonts (referenced from the local stylesheet)
  jobs.push((async () => {
    const css = await (await fetch("/static/ds/ibhax-ds.css")).text();
    const urls = [...new Set([...css.matchAll(/https:\/\/icdn\.ibhax\.com\/[^'")\s]+\.woff2/g)].map((m) => m[0]))];
    await Promise.all(urls.map((u) => grab(u, shared)));
  })().catch(() => {}).then(() => tick(THIRD_W)));
  // Google Fonts stylesheet + the font files it points to
  jobs.push((async () => {
    const m = shellHtml.match(/https:\/\/fonts\.googleapis\.com\/css2[^"']+/);
    if (!m) return;
    const href = m[0].replace(/&amp;/g, "&");
    const css = await grab(href, fonts, true);
    const files = [...new Set([...css.matchAll(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g)].map((x) => x[0]))];
    let i = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { while (i < files.length) await grab(files[i++], fonts); }));
  })().catch(() => {}).then(() => tick(THIRD_W)));
  // three.js + the add-on modules (and the relative modules they import): signed-in users only
  if (withThree) jobs.push((async () => {
    const seen = new Set(), queue = THREE_ENTRIES.map((p) => THREE_BASE + p);
    while (queue.length) {
      const u = queue.shift();
      if (seen.has(u)) continue; seen.add(u);
      const code = await grab(u, shared, true);
      for (const mm of code.matchAll(/(?:from|import)\s*["'](\.{1,2}\/[^"']+)["']/g)) {
        const next = new URL(mm[1], u).href;
        if (next.startsWith(THREE_BASE) && !seen.has(next)) queue.push(next);
      }
    }
  })().catch(() => {}).then(() => tick(THIRD_W)));
  await Promise.all(jobs);
}
function precacheData(models) {
  if (packRun) return packRun;
  packRun = (async () => {
    try {
      const res = await fetch("/api/offline/manifest", { cache: "no-store" });
      if (!res.ok) return;
      const man = await res.json(), cache = await caches.open(DATA);
      models = true;   // every asset is saved for everyone; only account-locked pages need a sign-in
      const stc = await caches.open(STATIC), mdc = await caches.open(MODELS);
      const assets = man.assets || [], statics = man.statics || [], mods = models ? man.models || [] : [], urls = man.urls;
      // ONE progress number across every phase: app code, static files, 3D models, fonts/engine, lesson data
      const total = assets.length + statics.length + mods.length + urls.length + THIRD_W * (models ? 3 : 2);
      let done = 0, lastPct = -1;
      const tick = (n = 1) => {
        done += n;
        const pct = Math.min(100, Math.floor((done / total) * 100));
        if (pct !== lastPct) { lastPct = pct; tell({ type: "offline-progress", done, total }); }
      };
      const pull = async (list, c) => {
        let k = 0;
        await Promise.all([0, 1, 2, 3, 4, 5].map(async () => {
          while (k < list.length) {
            const u = list[k++];
            try { if (!(await c.match(u, IV))) { const r = await fetch(u); if (r.ok) await c.put(u, r); } } catch (e) {}
            tick();
          }
        }));
      };
      tick(0);
      await pull(assets, stc);
      await pull(statics, stc);
      let shellHtml = "";
      try { const sc = await caches.open(SHELL); const sr = await sc.match("/shell", IV); shellHtml = sr ? await sr.clone().text() : ""; } catch (e) {}
      await Promise.all([pull(mods, mdc), precacheThirdParty(shellHtml, !!models, tick)]);
      let i = 0;
      const worker = async () => {
        while (i < urls.length) {
          const url = urls[i++];
          try { const r = await fetch(url, { cache: "no-cache" }); if (r.ok) await cache.put(url, r); } catch (e) {}
          tick();
        }
      };
      await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
      const saved = (await Promise.all(urls.map((u) => cache.match(u, IV)))).filter(Boolean).length;
      await cache.put("/__offline-state", new Response(JSON.stringify({ build: BUILD, saved, total: urls.length, models: !!models, at: Date.now() }), { headers: { "Content-Type": "application/json" } }));
      tell({ type: "offline-ready", saved, total: urls.length, models: !!models });
    } catch (e) {
      tell({ type: "offline-failed" });
    } finally { packRun = null; }
  })();
  return packRun;
}

async function networkFirst(req, cacheName, fallbackKey) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(fallbackKey || req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(fallbackKey || req, IV);
    if (hit) return hit;
    // filtered variants (?cat=… / ?q=…) fall back to the full saved list
    if (cacheName === DATA) {
      const u = new URL(req.url);
      if (u.search && /^\/api\/content\/(svgs|glossary)$/.test(u.pathname)) {
        const full = await cache.match(u.pathname, IV);
        if (full) return full;
      }
    }
    throw err;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req, IV);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (FONT_HOSTS.test(req.url)) {                      // web fonts: keep a copy so text looks right offline
    event.respondWith(caches.open(FONTS).then(async (c) => (await c.match(req, IV)) || fetch(req).then((r) => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; })));
    return;
  }
  if (CROSS_CACHE.some((re) => re.test(req.url))) {
    event.respondWith((async () => {
      const cache = await caches.open(MODELS);
      const hit = await cache.match(req, IV);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    // pages are server-rendered per URL: always ask the network; offline, the
    // cached shell boots the app, which renders the route itself
    event.respondWith(fetch(req).catch(async () => (await caches.open(SHELL)).match("/shell", IV)));
    return;
  }
  if (url.pathname.startsWith("/models/")) {          // pinned 3D model files
    event.respondWith(caches.open(MODELS).then(async (c) => (await c.match(req, IV)) || fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; })));
    return;
  }
  if (url.pathname.startsWith("/static/") || url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirst(req));
    return;
  }
  if (CACHEABLE_API.some((re) => re.test(url.pathname))) {
    event.respondWith(networkFirst(req, DATA));
  }
});

self.addEventListener("message", (event) => {
  const d = event.data;
  if (d === "skip-waiting") self.skipWaiting();
  if (d === "offline-sync") precacheData();
  if (d && d.type === "offline-sync") precacheData(!!d.models);
  if (d === "offline-state" || (d && d.type === "offline-state")) {
    const wantModels = !!(d && d.models);
    event.waitUntil(caches.open(DATA).then((c) => c.match("/__offline-state", IV)).then(async (r) => {
      const st = r ? await r.json() : null;
      tell({ type: "offline-state", state: st, running: !!packRun });
      if (!st || st.build !== BUILD || !st.models) precacheData(true);
    }));
  }
});
