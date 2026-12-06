/* AI 튜터 공책: 앱 껍데기만 보관한다. Claude API 요청과 기록은 건드리지 않는다. */
const VERSION = "ai-tutor-2026-12-06f";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
const CDN = ["cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  const own = url.origin === self.location.origin;
  if (!own && CDN.indexOf(url.hostname) < 0) return;
  if (own){
    /* 새 판이 올라오면 바로 받도록 네트워크를 먼저 쓰고, 끊겼을 때만 보관본을 쓴다 */
    e.respondWith(fetch(req).then((res) => {
      if (res && res.ok){ const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match("index.html"))));
    return;
  }
  /* 글꼴과 수식 라이브러리는 보관본을 먼저 쓴다 */
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res && (res.ok || res.type === "opaque")){ const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  })));
});
