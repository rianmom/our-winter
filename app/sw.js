// 오프라인 지원: 앱 화면과 라이브러리를 기기에 저장해 두고, 인터넷이 없어도 열리게 해요.
// 앱을 고친 뒤 배포할 때는 VERSION 숫자를 올려 주세요.
const VERSION = 'chueok-v1';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];
const FB = 'https://www.gstatic.com/firebasejs/13.3.0/';
const LIBS = [FB + 'firebase-app.js', FB + 'firebase-auth.js', FB + 'firebase-firestore.js'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(SHELL);
    await Promise.allSettled(LIBS.map(u => c.add(new Request(u, { mode: 'cors' }))));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

const isLib = url => url.startsWith(FB) || url.startsWith('https://fonts.googleapis.com/') || url.startsWith('https://fonts.gstatic.com/');

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = req.url;
  const sameOrigin = url.startsWith(self.location.origin);

  // Firebase 라이브러리와 글꼴: 저장된 것을 먼저 쓰고, 없으면 받아서 저장
  if (isLib(url)) {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }

  // 앱 화면: 인터넷이 되면 최신 것을, 안 되면 저장된 것을
  if (sameOrigin) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      try {
        const res = await fetch(req);
        if (res.ok) c.put(req.mode === 'navigate' ? './index.html' : req, res.clone());
        return res;
      } catch (err) {
        const hit = await c.match(req.mode === 'navigate' ? './index.html' : req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === 'navigate') return c.match('./index.html');
        throw err;
      }
    })());
  }
  // 그 밖의 요청(Firestore 실시간 연결 등)은 건드리지 않아요. Firestore가 자체 오프라인 저장소를 써요.
});
