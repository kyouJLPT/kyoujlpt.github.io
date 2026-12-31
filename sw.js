// 저장된 파일로 바로 열고, 새 파일은 뒤에서 받아 다음 실행 때 반영한다.
const CACHE = "daily-n3-v13";
const FILES = ["./", "index.html", "style.css", "app.js", "kana.js", "strokes.js", "words.js", "words-n5.js", "words-n4.js", "words-n2.js", "words-n1.js",
  "exam.js", "exam-n5.js", "exam-n4.js", "exam-n3.js", "exam-n2.js", "exam-n1.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("daily-n3-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const fresh = fetch(e.request.url, { cache: "no-cache" }).then(async (r) => {
    if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fresh));
});
