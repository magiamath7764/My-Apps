// アプリのHTMLやJSを更新した際は、このバージョン文字列を変更してください（例: v2 -> v3）
const CACHE_VERSION = 'my-apps-v2';
const STATIC_CACHE = `static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `runtime-${CACHE_VERSION}`;

// 初回アクセス時にまとめてキャッシュする自前ファイル（すべて相対パスで指定）
const CORE_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './back-to-home.js',
    './icons/apple-touch-icon.png',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './apps/skin-log.html',
    './apps/stillness.html',
    './apps/workout-timer.html',
    './apps/block-merge-2048.html'
];

// オフライン動作用にキャッシュを許可する外部CDNホスト
// （Firebase等のAPI通信を誤ってキャッシュしないよう限定しています）
const ALLOWED_CDN_HOSTS = [
    'cdn.tailwindcss.com',
    'cdn.jsdelivr.net',
    'unpkg.com',
    'cdnjs.cloudflare.com',
    'fonts.googleapis.com',
    'fonts.gstatic.com'
];

// 1. インストール時：自前ファイルをすべて事前キャッシュ
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then((cache) => cache.addAll(CORE_ASSETS))
            .then(() => self.skipWaiting())
    );
});

// 2. アクティベート時：古いバージョンのキャッシュを自動削除
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys
                    .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
                    .map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

// 3. 通信の横取り：キャッシュ戦略の振り分け
self.addEventListener('fetch', (event) => {
    const { request } = event;

    // GET以外の通信（データ送信等）や http/https 以外は対象外
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

    // A. 同一オリジン（自前のHTML・JS・manifest・アイコン）→ Network First
    // オンラインなら常に最新を取得・キャッシュ更新し、オフライン時はキャッシュを返す
    if (url.origin === self.location.origin) {
        event.respondWith(
            fetch(request)
                .then((networkResponse) => {
                    if (networkResponse && networkResponse.ok) {
                        const copy = networkResponse.clone();
                        event.waitUntil(
                            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy))
                        );
                    }
                    return networkResponse;
                })
                .catch(async () => {
                    const cached = await caches.match(request, { ignoreSearch: true });
                    if (cached) return cached;
                    // ページ遷移で一致するキャッシュがない場合はランチャーへフォールバック
                    if (request.mode === 'navigate') {
                        return caches.match('./index.html');
                    }
                    return new Response('Offline', { status: 503, statusText: 'Offline' });
                })
        );
        return;
    }

    // B. 許可された外部CDN（Tailwind, Lucide, Confetti, Google Fonts）→ Stale-While-Revalidate
    // キャッシュがあれば即返しつつ裏で更新。scriptタグ由来の opaque レスポンスも保存する
    if (ALLOWED_CDN_HOSTS.includes(url.hostname)) {
        event.respondWith(
            caches.open(RUNTIME_CACHE).then(async (cache) => {
                const cached = await cache.match(request);

                const networkFetch = fetch(request)
                    .then((networkResponse) => {
                        if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
                            cache.put(request, networkResponse.clone());
                        }
                        return networkResponse;
                    })
                    .catch(() => null);

                if (cached) {
                    event.waitUntil(networkFetch);
                    return cached;
                }

                const fresh = await networkFetch;
                return fresh || new Response('', { status: 504, statusText: 'Offline CDN unavailable' });
            })
        );
    }
});
