// src/core/pwaUi.js — PWA: установка, офлайн-бейдж, регистрация SW, launch-параметры и launchQueue
// (вынесено из main.js при дроблении, ревизия 3.70; поведение 2.175/2.178 сохранено 1:1)
// install: beforeinstallprompt откладывается, кнопка #installAppBtn видна только при наличии deferredInstall;
//      клик без промпта → подсказка iOS/HTTPS; appinstalled скрывает кнопку и даёт тост
// offline: #offlineBadge по navigator.onLine + тосты на offline/online
// SW: регистрация sw.js на window.load (requestIdleCallback/1500 мс фолбэк), updatefound+installed при живом
//      controller → confirm и SKIP_WAITING; controllerchange → reload; message SG_OPEN → showScreen; reg.update() каждый час
// launch: ?page=scheme|plants|calendar|chat|stats|home|analytics → showScreen/setStatsTab (setTimeout 0) с очисткой URL;
//      ?mod=1 → флаг модератора; ?text/?title/?url → тост «Получено из «Поделиться»» + очистка URL
// launchQueue: первый файл → JSON плана → confirm → applyScheme
export function createPwaUi(ctx){
  // ctx: { showToast, closeSheets, showScreen, setStatsTab, setModeratorFlag, applyScheme }
  let deferredInstall = null;

  function updateInstallUI(){
    const b = document.getElementById('installAppBtn');
    if (b) b.style.display = deferredInstall ? '' : 'none';
  }
  function setOfflineBadge(offline){
    const b = document.getElementById('offlineBadge');
    if (b) b.classList.toggle('hidden', !offline);
  }
  function registerSw(){
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', ()=>{
      const start = async ()=>{
        try {
          const hadController = !!navigator.serviceWorker.controller;
          const reg = await navigator.serviceWorker.register('sw.js');
          reg.addEventListener('updatefound', ()=>{
            const nw = reg.installing; if (!nw) return;
            nw.addEventListener('statechange', ()=>{
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                if (confirm('Доступна новая версия приложения. Обновить сейчас?')) {
                  navigator.serviceWorker.controller.postMessage('SKIP_WAITING');
                }
              }
            });
          });
          navigator.serviceWorker.addEventListener('controllerchange', ()=>{ if (hadController) location.reload(); });
          navigator.serviceWorker.addEventListener('message', (e)=>{
            const d = e.data;
            if (d && d.type === 'SG_OPEN' && d.page) ctx.showScreen('screen-' + d.page);
          });
          setInterval(()=>{ reg.update(); }, 60*60*1000);
        } catch(e){ console.warn('SW register:', e); }
      };
      if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 4000 });
      else setTimeout(start, 1500);
    });
  }
  function handleLaunchParams(){
    try {
      const url = new URL(location.href);
      const pageRaw = url.searchParams.get('page');
      const page = (pageRaw === 'home' || pageRaw === 'analytics') ? 'stats' : pageRaw;
      if (page && ['scheme','plants','calendar','chat','stats'].includes(page)) {
        setTimeout(()=>{ ctx.showScreen('screen-'+page); if (page==='stats') ctx.setStatsTab(pageRaw === 'analytics' ? 'analytics' : 'overview'); }, 0);
        url.searchParams.delete('page');
        window.history.replaceState(null, '', url.toString());
      }
      const mod = url.searchParams.get('mod');
      if (mod === '1'){ ctx.setModeratorFlag(); }
      if (mod === '1' || mod === '0'){ url.searchParams.delete('mod'); window.history.replaceState(null, '', url.toString()); }
      const sharedText = url.searchParams.get('text') || url.searchParams.get('title');
      const sharedUrl  = url.searchParams.get('url');
      if (sharedText || sharedUrl) {
        const preview = String(sharedText || sharedUrl).slice(0, 80);
        setTimeout(()=>ctx.showToast('Получено из «Поделиться»: ' + preview), 800);
        ['text','title','url'].forEach(k=>url.searchParams.delete(k));
        window.history.replaceState(null, '', url.toString());
      }
    } catch(e){}
  }
  function init(){
    const installBtn = document.getElementById('installAppBtn');
    window.addEventListener('beforeinstallprompt', (e)=>{ e.preventDefault(); deferredInstall = e; updateInstallUI(); });
    window.addEventListener('appinstalled', ()=>{ deferredInstall = null; updateInstallUI(); ctx.showToast('Приложение установлено ✓'); });
    if (installBtn) installBtn.addEventListener('click', async ()=>{
      ctx.closeSheets();
      if (deferredInstall){
        deferredInstall.prompt();
        const r = await deferredInstall.userChoice;
        deferredInstall = null; updateInstallUI();
        if (r && r.outcome === 'accepted') ctx.showToast('Устанавливаем…');
      } else {
        const ios = /iphone|ipad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        ctx.showToast(ios ? 'iOS: Поделиться → «На экран «Домой»»' : 'Браузер пока не предлагает установку — откройте по HTTPS и повторите позже');
      }
    });
    updateInstallUI();
    setOfflineBadge(!navigator.onLine);
    window.addEventListener('offline', ()=>{ setOfflineBadge(true); ctx.showToast('Нет сети — приложение работает офлайн'); });
    window.addEventListener('online', ()=>{ setOfflineBadge(false); ctx.showToast('Снова в сети'); });
    registerSw();
    handleLaunchParams();
    if ('launchQueue' in window) {
      window.launchQueue.setConsumer(async (params) => {
        if (!params.files || !params.files.length) return;
        try {
          const file = await params.files[0].getFile();
          const text = await file.text();
          const data = JSON.parse(text);
          const s = (data && data.scheme) ? data.scheme : data;
          if (!s || !Array.isArray(s.objects)) { ctx.showToast('Файл не похож на план участка'); return; }
          if (confirm('Импортировать полученный план участка? Текущее состояние будет заменено.')) {
            ctx.applyScheme(s);
            ctx.showToast('План импортирован из «Поделиться» ✓');
          }
        } catch(e){ ctx.showToast('Не удалось прочитать общий файл'); }
      });
    }
  }
  return { init, updateInstallUI, setOfflineBadge };
}