// src/core/seasonEvents.js — СЕЗОННЫЕ ВЕХИ (арт D-5): планировщик по региону, карточка Обзора, шеринг, уведомление в день вехи
// (вынесено из main.js при дроблении, ревизия 3.44); поведение 3.37 сохранено 1:1, включая QA-режим ?ev=<id>
// 3.49: добавлен withEventChecks(base) — уведомление в день вехи через ctx.remindOnce (заменяет patchReminderChecksForEvents из main.js);
//      frostToDate экспортируется для расчётов компаньонов/сидератов в main.js
export function frostToDate(str, year){
  if (!str) return null;
  const p = String(str).split('-');
  const pad = n=>String(n).padStart(2,'0');
  if (p.length === 3) return year + '-' + pad(p[1]) + '-' + pad(p[2]);
  if (p.length === 2) return year + '-' + pad(p[0]) + '-' + pad(p[1]);
  return null;
}
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
import { todayISO, addDaysISO2, daysBetweenISO } from './dates.js';

export function createSeasonEvents(ctx){
  // ctx: { getScheme, getRegion, adviceFor, fmtQuestDate, trackGoal, showToast,
  //        remindersWanted, notificationsReady, remindOnce }   // 3.49: напоминательная тройка для withEventChecks
  const EVENT_ART = {
    snowmelt:'assets/event-snowmelt.webp',
    last_frost:'assets/event-last-frost.webp',
    transplant:'assets/event-seedling-planting.webp',
    heat_peak:'assets/event-heat-peak.webp',
    first_frost:'assets/event-first-frost.webp',
    first_snow:'assets/event-first-snow.webp'
  };
  const EVENT_TITLE = {
    snowmelt:'Снеготаяние', last_frost:'Последний заморозок', transplant:'Высадка рассады',
    heat_peak:'Пик жары', first_frost:'Первый заморозок', first_snow:'Первый снег'
  };
  function seasonEventsFor(region, year){
    const SB = (typeof window.__sgSeasonBounds === 'function') ? window.__sgSeasonBounds(year) : { startMonth:4, endMonth:10 };
    const pad = n=>String(n).padStart(2,'0');
    const out = [];
    const sm = Math.max(1, (SB.startMonth || 4) - 1);
    out.push({ id:'snowmelt', date: year + '-' + pad(sm) + '-15' });
    const lf = frostToDate(region && region.frostLast, year);
    if (lf) out.push({ id:'last_frost', date: lf });
    if (lf) out.push({ id:'transplant', date: addDaysISO2(lf, 8) });
    out.push({ id:'heat_peak', date: (['ural','sib'].includes(region && region.id)) ? year + '-08-01' : year + '-07-15' });
    const ff = frostToDate(region && region.frostFirst, year);
    if (ff) out.push({ id:'first_frost', date: ff });
    if (ff) out.push({ id:'first_snow', date: addDaysISO2(ff, 25) });
    return out.map(e=>Object.assign(e, { title: EVENT_TITLE[e.id], img: EVENT_ART[e.id] }));
  }
  function todaysEvent(){
    const today = todayISO();
    const year = Number(today.slice(0,4));
    const list = seasonEventsFor(ctx.getRegion(), year);
    try {   // QA-режим: ?ev=snowmelt и т.д. подменяет дату вехи на сегодня
      const f = new URL(location.href).searchParams.get('ev');
      if (f && EVENT_ART[f]){
        const e = list.find(x=>x.id===f);
        if (e) return Object.assign({}, e, { date: today });
      }
    } catch(e){}
    return list.find(e=>{ const d = daysBetweenISO(e.date, today); return d >= -1 && d <= 1; }) || null;   // окно ±1 день
  }
  function injectCss(){
    if (document.getElementById('sg-ev-css')) return;
    const st = document.createElement('style');
    st.id = 'sg-ev-css';
    st.textContent =
      '.ev-card{border-radius:var(--radius);box-shadow:var(--shadow-s);margin:0 0 14px;background-size:cover;background-position:center;min-height:210px;display:flex;align-items:flex-end;overflow:hidden}' +
      '.ev-scrim{width:100%;background:linear-gradient(180deg,rgba(255,253,246,0) 0%,rgba(255,253,246,.90) 46%,rgba(255,253,246,.97) 100%);padding:14px 16px}' +
      '.ev-title{font-family:Neucha,cursive;font-size:27px;color:var(--olive-dark)}' +
      '.ev-date{font:700 12px Manrope,sans-serif;color:var(--ink-soft-2);margin:2px 0 6px}' +
      '.ev-adv{font:600 13px/1.45 Manrope,sans-serif;color:var(--ink-soft-2);margin-bottom:10px}' +
      '.ev-actions{display:flex;gap:8px;flex-wrap:wrap}' +
      '@media (max-width:900px){.ev-card{min-height:180px}.ev-title{font-size:23px}}';
    document.head.appendChild(st);
  }
  function eventCardHTML(){
    const ev = todaysEvent();
    if (!ev) return '';
    try {   // цель shown — один раз на веху в год
      const y = todayISO().slice(0,4);
      const flag = 'sg-ev-shown-' + y + '-' + ev.id;
      if (localStorage.getItem(flag) !== '1'){ localStorage.setItem(flag, '1'); ctx.trackGoal('season_event_shown', { id: ev.id }); }
    } catch(e){}
    const region = ctx.getRegion();
    const adv = ctx.adviceFor(region, new Date(ev.date + 'T00:00:00').getMonth());
    return '<div class="ev-card" style="background-image:url(\'' + ev.img + '\')">' +
      '<div class="ev-scrim">' +
        '<div class="ev-title">' + ev.title + '</div>' +
        '<div class="ev-date">' + ctx.fmtQuestDate(ev.date) + ' · ' + esc(region.name) + '</div>' +
        '<div class="ev-adv">' + esc(adv) + '</div>' +
        '<div class="ev-actions">' +
          '<button type="button" class="btn btn-olive" data-goto="screen-calendar" data-ev-open="' + ev.id + '">Открыть Календарь</button>' +
          '<button type="button" class="btn" data-ev-share="' + ev.id + '">Поделиться вехой</button>' +
        '</div>' +
      '</div></div>';
  }
  async function shareEventImage(id){   // явное действие пользователя = подтверждение отправки
    try {
      ctx.showToast('Готовим веху…');
      const res = await fetch(EVENT_ART[id]);
      if (!res.ok) throw new Error('fetch ' + res.status);
      const blob = await res.blob();
      const filename = (((ctx.getScheme().plotName||'').trim() || 'мой-участок').replace(/[\/:*?"<>|]/g,'').replace(/\s+/g,'-')) + '-veha-' + id + '.webp';
      const file = new File([blob], filename, { type: blob.type || 'image/webp' });
      if (navigator.canShare && navigator.canShare({ files:[file] })){
        try {
          await navigator.share({ files:[file], title:'Умный садовод — ' + EVENT_TITLE[id] });
          ctx.trackGoal('season_event_share', { id, via:'share' });
          ctx.showToast('Веха отправлена ✓');
          return;
        } catch(e){
          if (e && e.name === 'AbortError'){ ctx.trackGoal('season_event_share', { id, via:'cancelled' }); ctx.showToast('Отправка отменена'); return; }
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 1000);
      ctx.trackGoal('season_event_share', { id, via:'download' });
      ctx.showToast('Веха сохранена ✓');
    } catch(e){ console.warn('shareEventImage:', e); ctx.showToast('Не удалось загрузить картинку вехи'); }
  }
  function initClicks(){
    document.addEventListener('click', (e)=>{
      const op = e.target.closest('[data-ev-open]');
      if (op){ ctx.trackGoal('season_event_open', { id: op.dataset.evOpen }); return; }
      const sh = e.target.closest('[data-ev-share]');
      if (sh){ shareEventImage(sh.dataset.evShare); }
    });
  }
  function withEventChecks(baseRunChecks){   // 3.49: уведомление в день вехи поверх брифинг-обёртки, respects тумблер «Напоминания»
    return function(){
      baseRunChecks();
      if (!ctx.remindersWanted() || !ctx.notificationsReady()) return;
      const ev = todaysEvent();
      if (!ev) return;
      const adv = String(ctx.adviceFor(ctx.getRegion(), new Date(ev.date + 'T00:00:00').getMonth())||'').split('. ')[0];
      ctx.remindOnce('event-' + ev.id, 'Умный садовод: ' + ev.title, 'Сегодня сезонная веха в вашем регионе. ' + adv + '.');
    };
  }
  return { EVENT_ART, EVENT_TITLE, seasonEventsFor, todaysEvent, eventCardHTML, shareEventImage, initClicks, injectCss, withEventChecks };
}