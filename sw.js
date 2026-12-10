// sw.js — service worker (ревизия 3.84: консолидация релиза этапа «Цветоводство»)
// 3.84: фикс двух релиз-блокеров: './src/ui/shareCardPreview.js' — незакрытая строка (SyntaxError SW),
//      './assets/ach-bulb-master.png' — отсутствовало расширение (стикер не кэшировался офлайн);
//      убраны пробельные артефакты в URL precache (changelog.js/persistenceUi.js/flowerTasks.js/dates.js и др.);
//      состав сверен с этапом: flowerStats.js/flowerTasks.js/varieties.json/demo-scheme.json/tutorial.json/
//      flowerbed-tile.svg/demo-flowerbed.svg/стикеры florist+continuous-bloom+bulb-master — в precache;
//      кэш sg-cache-v3840 (тег v3.84)
// 3.27.4: install дожидается NON_CRITICAL до skipWaiting (стикеры гарантированы на холодной установке);
//      gb.png → gb.webp (арт книги от дизайнера, 147KB)
// 3.24: notificationclick → фокус вкладки + SG_OPEN, иначе openWindow('./?page=…')
// 3.21: gbMetrics.js в CRITICAL; 3.19: ach-perfect-days.png в NON_CRITICAL; 3.18.1: guard не-http(s)
// 3.17: 12 ach-стикеров в NON_CRITICAL; 3.16: gamification.js в CRITICAL; 3.6: demo-scheme.json в CRITICAL
// 2.175: управляемые обновления (SKIP_WAITING по подтверждению); 2.167: precache критичный/фоновый
const CACHE = 'sg-cache-v38441';
const CRITICAL = [
'./',
'./index.html',
'./manifest.webmanifest',
'./src/main.js',
'./src/core/calendar.js',
'./src/core/phaseMachine.js',
'./src/core/compatibility.js',
'./src/core/planting.js',
'./src/core/weather.js',
'./src/core/planner.js',
'./src/core/shade.js',
'./src/core/exportPoster.js',
'./src/core/exportPrint.js',
'./src/core/artCache.js',
'./src/core/history.js',
'./src/core/reminders.js',
'./src/core/changelog.js',
'./src/core/gamification.js',
'./src/core/quiz.js',
'./src/core/seasonEvents.js',
'./src/core/quest.js',
'./src/core/briefing.js',
'./src/core/notesFeed.js',
'./src/core/dates.js',
'./src/core/winterTasks.js',
'./src/core/companions.js',
'./src/core/siderates.js',
'./src/core/achievements.js',
'./src/core/overviewCards.js',
'./src/core/shareCard.js',
'./src/core/advisor.js',
'./src/core/gbPrivacy.js',
'./src/core/onboarding.js',
'./src/core/regionUi.js',
'./src/core/autoNotes.js',
'./src/core/feedback.js',
'./src/core/persistenceUi.js',
'./src/core/navUi.js',
'./src/core/undoUi.js',
'./src/core/tsypaUi.js',
'./src/core/pwaUi.js',
'./src/core/selftest.js',
'./src/core/varieties.js',
'./src/core/flowerTasks.js',
'./src/core/flowerStats.js',
'./src/domain/scheme.js',
'./src/domain/plant.js',
'./src/storage/storage.js',
'./src/bot/bot.js',
'./src/ui/schemeView.js',
'./src/ui/calendarView.js',
'./src/ui/plantsView.js',
'./src/ui/chatView.js',
'./src/ui/homeView.js',
'./src/ui/isoView.js',
'./src/ui/analyticsView.js',
'./src/ui/tsypa.js',
'./src/ui/tutorialView.js',
'./src/ui/guestbookView.js',
'./src/ui/gbMetrics.js',
'./src/ui/ux.js',
'./src/ui/icons.js',
'./src/ui/shareSheet.js',
'./src/ui/shareCardPreview.js',
'./src/ui/settingsUi.js',
'./src/ui/historyUi.js',
'./src/ui/mobileShell.js',
'./data/plants.json',
'./data/phases.json',
'./data/planting.json',
'./data/tutorial.json',
'./data/demo-scheme.json',
'./data/compatibility.json',
'./data/varieties.json',
'./assets/logo.svg',
'./assets/logo-mono.svg',
'./assets/chick.svg',
'./assets/chick_full.svg',
'./assets/boy.svg',
'./assets/icons.svg',
'./assets/smart-gardener.svg',
'./assets/icon-192.png',
'./assets/icon-512.png',
'./assets/icon-maskable-512.png',
'./assets/briefing-priming.png',
'./assets/ach-first-week.png',
'./assets/ach-region-agronom.png',
'./assets/ach-north-character.png',
'./assets/ach-season-clean.png',
'./assets/ach-good-neighbor.png',
'./assets/seasonal-sprigs.svg',
'./assets/flowerbed-tile.svg',
'./assets/demo-flowerbed.svg',
'./src/core/regions.js',
'./data/regions.json',
'./data/advices.json',   // 3.34: матрица советов регион×месяц доступна офлайн
'./privacy.html'   // 3.29.2 (A.0): Политика конфиденциальности доступна офлайн в установленном PWA
];
const NON_CRITICAL = [
'./stickers/chick.png',
'./stickers/watering.png',
'./stickers/apples.png',
'./stickers/seedlings.png',
'./stickers/boy.png',
'./stickers/cat.png',
'./stickers/puppy.png',
'./stickers/ach-first-bed.png',
'./stickers/ach-first-harvest.png',
'./stickers/ach-dream-garden.png',
'./stickers/ach-tidy-notes.png',
'./stickers/ach-streak-7.png',
'./stickers/ach-daily-goal.png',
'./stickers/ach-full-season.png',
'./stickers/ach-printer.png',
'./stickers/ach-demo-master.png',
'./stickers/ach-advisor.png',
'./stickers/ach-collector.png',
'./stickers/ach-keeper.png',
'./stickers/ach-perfect-days.png',
'./assets/report-frame.png',   // 3.36: арт открытки
'./assets/tsypa-spring.png',
'./assets/tsypa-summer.png',
'./assets/tsypa-autumn.png',
'./assets/tsypa-winter.png',
'./assets/event-snowmelt.webp',
'./assets/event-last-frost.webp',
'./assets/event-seedling-planting.webp',
'./assets/event-heat-peak.webp',
'./assets/event-first-frost.webp',
'./assets/event-first-snow.webp',
'./assets/ach-soil-keeper.png',   // D-10 «Хранитель почвы»
'./assets/ach-month-sage.png',    // D-11 «Знаток месяца»
'./assets/ach-florist.png',       // 3.76: стикеры цветоводства
'./assets/ach-continuous-bloom.png',
'./assets/ach-bulb-master.png',   // 3.84: фикс расширения (было без .png)
'./gb.webp'
];
self.addEventListener('install', (e) => {
e.waitUntil((async () => {
const cache = await caches.open(CACHE);
await Promise.allSettled(CRITICAL.map(u => cache.add(u)));
await Promise.allSettled(NON_CRITICAL.map(u => cache.add(u)));   // 3.27.4: стикеры/фон готовы ДО активации
if (!self.registration.active) await self.skipWaiting();
})());
});
self.addEventListener('activate', (e) => {
e.waitUntil((async () => {
const keys = await caches.keys();
await Promise.all(keys.filter(k => k !== CACHE && k !== 'sg-art-v1').map(k => caches.delete(k)));   // 3.27.4: страничный арт-кэш не трогаем
await self.clients.claim();
const clients = await self.clients.matchAll();
clients.forEach(c => c.postMessage('SW_ACTIVATED'));
})());
});
self.addEventListener('message', (e) => {
if (e.data === 'SKIP_WAITING') self.skipWaiting();
});
// 3.24: клик по уведомлению напоминания → открыть приложение на Календаре
self.addEventListener('notificationclick', (e) => {
e.notification.close();
const page = (e.notification.data && e.notification.data.goto) || 'calendar';
e.waitUntil((async () => {
const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
for (const c of list){
if (c.url && c.url.indexOf(self.location.origin) === 0){
await c.focus();
try { c.postMessage({ type: 'SG_OPEN', page: page }); } catch(_){}
return;
}
}
return clients.openWindow('./?page=' + page);
})());
});
self.addEventListener('fetch', (e) => {
const req = e.request;
if (req.method !== 'GET') return;
const url = new URL(req.url);
if (!/^https?:$/.test(url.protocol)) return;   // 3.18.1: chrome-extension и прочие схемы не обслуживаем
// Навигация: сеть → фолбэк на закэшированный index.html
if (req.mode === 'navigate') {
e.respondWith((async () => {
try {
const net = await fetch(req);
const cache = await caches.open(CACHE);
cache.put('./index.html', net.clone());
return net;
} catch (err) {
const cached = (await cache.match('./index.html')) || (await cache.match('./'));
if (cached) return cached;
return new Response('Офлайн: страница ещё не закэширована. Откройте приложение один раз при сети.', {
status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
});
}
})());
return;
}
const isFont = /(^|.)fonts.googleapis.com$/.test(url.hostname) || /(^|.)fonts.gstatic.com$/.test(url.hostname);
// Same-origin и шрифты: stale-while-revalidate
if (url.origin === self.location.origin || isFont) {
e.respondWith((async () => {
const cache = await caches.open(CACHE);
const cached = await cache.match(req);
const refresh = fetch(req).then(net => {
if (net && net.ok) cache.put(req, net.clone());
return net;
}).catch(() => cached);
return cached || refresh;
})());
return;
}
// Внешние API: network-first с фолбэком на кэш
e.respondWith((async () => {
const cache = await caches.open(CACHE);
try {
const net = await fetch(req);
if (net && net.ok) cache.put(req, net.clone());
return net;
} catch (err) {
const cached = await cache.match(req);
if (cached) return cached;
throw err;
}
})());
});