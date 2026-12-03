// src/core/gbPrivacy.js — Книга отзывов: согласие с Политикой v1.1 + модераторские метрики
// (вынесено из main.js при дроблении, ревизия 3.56; поведение 3.29.2/3.52/3.21 сохранено 1:1)
// 3.29.2: гейт отправки (чекбокс согласия перехватывает клик .gb-send в capture), журнал согласий sg-gb-consents
// 3.52: версионированное согласие — GB_POLICY_VERSION + session-ключ sg-gb-consent-ok-<ver> (новая редакция = новый запрос)
// 3.21: режим модератора (5 тапов по .gb-title за 2.5 с), панель метрик [data-gbm]: filter/json/csv/copy через ui/gbMetrics.js
import { computeMetrics, renderMetricsBox, exportGbJSON, exportGbCSV, copyGbSummary } from '../ui/gbMetrics.js';
import { todayISO } from './dates.js';

export const GB_POLICY_VERSION = 'v1.1';   // 3.52: актуальная редакция Политики конфиденциальности

export function createGbPrivacy(ctx){
  // ctx: { getGuestbookView, trackGoal, showToast }
  let gbModSession = false;
  let gbmFilterOn = false;

  function consentSessionKey(){ return 'sg-gb-consent-ok-' + GB_POLICY_VERSION; }
  function logConsent(){
    try {
      const arr = JSON.parse(localStorage.getItem('sg-gb-consents') || '[]');
      arr.push({ at: new Date().toISOString(), policy: GB_POLICY_VERSION, scope: 'moderation_reply' });
      localStorage.setItem('sg-gb-consents', JSON.stringify(arr.slice(-500)));
      sessionStorage.setItem(consentSessionKey(), '1');
    } catch(e){}
  }
  function injectConsent(){
    const panel = document.getElementById('gbPanel'); if (!panel) return;
    const send = panel.querySelector('.gb-send'); if (!send) return;
    if (!panel.querySelector('#gbConsentRow')){
      const row = document.createElement('label');
      row.className = 'gb-consent'; row.id = 'gbConsentRow';
      row.innerHTML = '<input type="checkbox" id="gbConsent" />' +
        'Согласен с <a href="privacy.html" target="_blank" rel="noopener">Политикой конфиденциальности</a> (редакция v1.1 от 17.11.2026) и даю согласие на обработку персональных данных (имя, e-mail, текст обращения, IP-адрес) в целях модерации и ответа на обращение.';
      send.insertAdjacentElement('beforebegin', row);
      const box = row.querySelector('#gbConsent');
      try { if (sessionStorage.getItem(consentSessionKey()) === '1' && box) box.checked = true; } catch(e){}
    }
    const note = panel.querySelector('.gb-note');
    if (note && !note.dataset.a0){
      note.dataset.a0 = '1';
      note.textContent += ' Отправляя сообщение, вы соглашаетесь с Политикой конфиденциальности; до введения серверной синхронизации данные хранятся на вашем устройстве.';
    }
  }
  function moderatorWanted(){ return gbModSession; }
  function setModerator(on){
    gbModSession = !!on;
    try { localStorage.removeItem('sg-gb-mod'); } catch(_){}
    injectMetrics();
  }
  function getEntries(){
    const gv = ctx.getGuestbookView();
    try { if (gv && typeof gv.getEntries === 'function') { const e = gv.getEntries(); if (Array.isArray(e)) return e; } } catch(e){}
    const keys = ['sg-gb-cache','sg-guestbook','sg-gb-entries','sg-guestbook-entries','guestbook'];
    for (const k of keys){
      try {
        const raw = localStorage.getItem(k); if (!raw) continue;
        const data = JSON.parse(raw);
        const arr = Array.isArray(data) ? data
          : (Array.isArray(data.entries) ? data.entries
          : (Array.isArray(data.messages) ? data.messages
          : (Array.isArray(data.items) ? data.items
          : (Array.isArray(data.list) ? data.list : null))));
        if (arr) return arr;
      } catch(e){}
    }
    return [];
  }
  function applyFilter(panel, on){
    panel.querySelectorAll('.gb-entry').forEach(en=>{
      if (!on){ en.style.display = ''; return; }
      const st = en.querySelector('.gb-status');
      const keep = st && (st.classList.contains('waiting') || st.classList.contains('queued'));
      en.style.display = keep ? '' : 'none';
    });
  }
  function injectMetrics(){
    const panel = document.getElementById('gbPanel'); if (!panel) return;
    const old = panel.querySelector('#gbMetricsBox');
    if (!moderatorWanted()){ if (old) old.remove(); applyFilter(panel, false); gbmFilterOn = false; return; }
    const m = computeMetrics(getEntries(), todayISO());
    let box = old;
    if (!box){ box = document.createElement('div'); box.id = 'gbMetricsBox'; panel.prepend(box); }
    box.innerHTML = renderMetricsBox(m, gbmFilterOn);
  }
  function init(){
    const panel = document.getElementById('gbPanel');
    if (panel && window.MutationObserver){   // дозапись строки согласия при перерисовках панели
      let raf = 0;
      new MutationObserver(()=>{ if (raf) return; raf = requestAnimationFrame(()=>{ raf = 0; injectConsent(); }); }).observe(panel, { childList:true, subtree:true });
      let raf2 = 0;   // дозапись панели метрик в режиме модератора
      new MutationObserver(()=>{ if (raf2) return; raf2 = requestAnimationFrame(()=>{ raf2 = 0; if (moderatorWanted() && !panel.querySelector('#gbMetricsBox')) injectMetrics(); }); }).observe(panel, { childList:true, subtree:false });
      panel.addEventListener('click', async (e)=>{   // действия модератора: filter/json/csv/copy
        const btn = e.target.closest('[data-gbm]'); if (!btn) return;
        const act = btn.dataset.gbm;
        const entries = getEntries();
        const m = computeMetrics(entries, todayISO());
        if (act === 'filter'){ gbmFilterOn = !gbmFilterOn; applyFilter(panel, gbmFilterOn); injectMetrics(); }
        if (act === 'json'){ exportGbJSON(entries, m); ctx.trackGoal('gb_moderator_export', { kind:'json' }); ctx.showToast('JSON со сводкой сохранён ✓'); }
        if (act === 'csv'){ exportGbCSV(entries, m); ctx.trackGoal('gb_moderator_export', { kind:'csv' }); ctx.showToast('CSV сохранён ✓'); }
        if (act === 'copy'){ const ok = await copyGbSummary(m); ctx.trackGoal('gb_moderator_export', { kind:'copy' }); ctx.showToast(ok ? 'Сводка скопирована ✓' : 'Не удалось скопировать — используйте JSON'); }
      });
    }
    document.addEventListener('click', (e)=>{   // гейт согласия: без галочки отправка блокируется
      const send = e.target.closest('.gb-send');
      if (!send) return;
      const box = document.getElementById('gbConsent');
      if (!box || !box.checked){
        e.stopPropagation(); e.preventDefault();
        ctx.showToast('Для отправки отметьте согласие с Политикой конфиденциальности');
        if (box) box.focus();
        return;
      }
      logConsent();
    }, true);
    let taps = 0, t0 = 0;   // жест модератора: 5 тапов по заголовку за 2.5 с
    document.addEventListener('click', (e)=>{
      if (!e.target.closest('.gb-title')) return;
      const now = Date.now();
      if (now - t0 > 2500){ taps = 0; t0 = now; }
      taps++;
      if (taps >= 5){
        taps = 0;
        const on = !moderatorWanted();
        setModerator(on);
        ctx.showToast(on ? 'Режим модератора включён (до перезагрузки)' : 'Режим модератора выключен');
      }
    });
  }
  return { consentSessionKey, logConsent, injectConsent, moderatorWanted, setModerator, getEntries, injectMetrics, init };
}