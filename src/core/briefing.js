// src/core/briefing.js — утренний брифинг 7–10 (вынесено из main.js при дроблении, ревизия 3.45)
// 3.33: согласие, праймер, отправка; 3.33.2: праймер до 3 раз, раз в день, со 2-го дня квеста
// Фабрика createBriefing(ctx): зависимости передаются явно, глобалов main.js нет
export function createBriefing(ctx){
  // ctx: { notificationsReady, trackGoal, showToast, todayISO, daysBetweenISO,
  //        questData, questCheck, tasksToday, weatherLabel, adviceFirstPhrase }
  function briefingWanted(){ try { return localStorage.getItem('sg-briefing') === '1'; } catch(e){ return false; } }
  function briefingPrimed(){ try { return localStorage.getItem('sg-briefing-primed') === '1'; } catch(e){ return false; } }
  function setBriefing(on){ try { localStorage.setItem('sg-briefing', on ? '1' : '0'); } catch(e){} ctx.questCheck(); syncBriefingToggle(); }
  function syncBriefingToggle(){ const t = document.getElementById('briefingToggle'); if (t) t.checked = briefingWanted() && ctx.notificationsReady(); }
  function remindOnceForce(kind, title, body){
    if (!ctx.notificationsReady()) return;
    const opts = { body, icon: 'assets/icon-192.png', badge: 'assets/icon-192.png', tag: 'sg-' + kind, data: { goto: 'calendar' }, requireInteraction: false };
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.ready){
        navigator.serviceWorker.ready.then(reg => reg.showNotification(title, opts)).catch(()=>{ try { new Notification(title, opts); } catch(e){} });
      } else { new Notification(title, opts); }
    } catch(e){}
  }
  function primingCount(){ try { return parseInt(localStorage.getItem('sg-briefing-primed-count') || '0', 10) || 0; } catch(e){ return 0; } }
  function showBriefingPriming(){
    try {
      localStorage.setItem('sg-briefing-primed-count', String(primingCount() + 1));
      localStorage.setItem('sg-briefing-primed-last', ctx.todayISO());
    } catch(e){}
    ctx.trackGoal('priming_shown');
    const ov = document.createElement('div');
    ov.className = 'overlay'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true'); ov.setAttribute('aria-label','Утренний брифинг');
    ov.innerHTML = '<div class="modal" style="max-width:440px;text-align:center">' +
      '<div style="display:flex;justify-content:center"><img id="brfImg" src="assets/briefing-priming.png" alt="" style="width:168px;height:168px;object-fit:contain" /></div>' +
      '<h2 style="font-family:Neucha,cursive;font-size:28px;color:var(--olive-dark);margin:8px 0">Утренний брифинг</h2>' +
      '<p style="font:600 14px Manrope,sans-serif;color:var(--ink-soft-2);line-height:1.5;margin:0 0 14px">Раз в утро (7:00–10:00) приложение напомнит: сколько задач на сегодня, какая погода в вашем регионе и что советует Советчик. Уведомления локальные — данные не покидают устройство.</p>' +
      '<div class="modal-actions" style="justify-content:center"><button type="button" class="btn btn-olive" id="brfYes">Включить брифинг</button><button type="button" class="btn" id="brfNo">Позже</button></div>' +
      '</div>';
    document.body.appendChild(ov);
    const brfImg = ov.querySelector('#brfImg');
    if (brfImg) brfImg.onerror = ()=>{ brfImg.outerHTML = '<svg class="ic-site" style="width:64px;height:64px"><use href="#si-sun"></use></svg>'; };
    ov.querySelector('#brfYes').addEventListener('click', ()=>{
      ov.remove();
      if (!('Notification' in window)) { ctx.showToast('Браузер не поддерживает уведомления'); return; }
      Notification.requestPermission().then(p=>{
        ctx.trackGoal('briefing_optin', { result: p });
        if (p === 'granted'){ setBriefing(true); ctx.showToast('Утренний брифинг включён ✓'); }
        else { setBriefing(false); ctx.showToast('Браузер заблокировал уведомления'); }
      });
    });
    ov.querySelector('#brfNo').addEventListener('click', ()=>{ ov.remove(); ctx.trackGoal('briefing_optin', { result:'deferred' }); });
  }
  function scheduleBriefingPriming(){
    if (briefingWanted() || ctx.notificationsReady()) return;
    if (primingCount() >= 3) return;
    const d = ctx.questData();
    if (!d.started) return;
    if (ctx.daysBetweenISO(d.started, ctx.todayISO()) < 1) return;
    const last = localStorage.getItem('sg-briefing-primed-last') || '';
    if (last === ctx.todayISO()) return;
    setTimeout(showBriefingPriming, 2500);
  }
  function init(){   // тумблер в Меню перед «Напоминания о задачах» — без правок index.html
    const rem = document.getElementById('remindersToggle'); if (!rem) return;
    const lab = rem.closest('label'); if (!lab) return;
    const wrap = document.createElement('label');
    wrap.className = 'm-switch'; wrap.dataset.tip = 'Утром 7–10: задачи на сегодня, погода и совет месяца';
    wrap.innerHTML = '<span class="mi"><svg class="ic-site"><use href="#si-sun"/></svg></span>Утренний брифинг<input type="checkbox" id="briefingToggle" />';
    lab.insertAdjacentElement('beforebegin', wrap);
    wrap.querySelector('#briefingToggle').addEventListener('change', (e)=>{
      if (e.target.checked){
        if (!('Notification' in window)){ e.target.checked = false; ctx.showToast('Браузер не поддерживает уведомления'); return; }
        if (!ctx.notificationsReady()){
          Notification.requestPermission().then(p=>{
            ctx.trackGoal('briefing_optin', { result: p });
            if (p === 'granted'){ setBriefing(true); ctx.showToast('Утренний брифинг включён ✓'); }
            else { e.target.checked = false; setBriefing(false); ctx.showToast('Браузер заблокировал уведомления'); }
          });
          return;
        }
        setBriefing(true); ctx.showToast('Утренний брифинг включён ✓');
      } else { setBriefing(false); ctx.showToast('Утренний брифинг выключен'); }
    });
    syncBriefingToggle();
  }
  function withBriefingChecks(baseRunChecks){   // обёртка почасового чекера вместо патча в main.js
    return function(){
      baseRunChecks();
      if (!briefingWanted() || !ctx.notificationsReady()) return;
      const h = new Date().getHours();
      if (h < 7 || h >= 11) return;
      const today = ctx.todayISO();
      let n = 0;
      try { n = ctx.tasksToday(); } catch(e){}
      const wLabel = ctx.weatherLabel() || 'обычная';
      const adv = ctx.adviceFirstPhrase();
      try {
        const flag = 'sg-rem-briefing-' + today;
        if (!localStorage.getItem(flag)){
          localStorage.setItem(flag, '1');
          remindOnceForce('briefing', 'Умный садовод: утренний брифинг', 'Сегодня задач: ' + n + '. Погода: ' + wLabel + '. ' + adv + '.');
          ctx.trackGoal('briefing_sent', { tasks: n });
        }
      } catch(e){}
    };
  }
  return { briefingWanted, briefingPrimed, setBriefing, syncBriefingToggle, remindOnceForce, primingCount, showBriefingPriming, scheduleBriefingPriming, init, withBriefingChecks };
}