// src/ui/historyUi.js — модалка «История ревизий», закрытие оверлеев (Escape/pointerdown), hintBar
// (вынесено из main.js при дроблении, ревизия 3.62; поведение 1:1)
// История: рендер списка из CHANGELOG + текущая версия APP_VERSION, закрытие крестиком и кликом по оверлею;
// Escape закрывает compatOverlay/historyOverlay/schemeSettingsOverlay; pointerdown по фону закрывает history/compat;
// hintBar: closeHintBtn удаляет планку и ставит sg-hints-seen=1; при флаге планка скрывается на старте
import { APP_VERSION, CHANGELOG } from '../core/changelog.js';

export function createHistoryUi(){
  function openHistory(){
    const modal = document.getElementById('historyModal'); if (!modal) return;
    let html = '<div class="modal-head"><h2>История ревизий</h2><button type="button" class="m-close" id="historyClose">✕</button></div><p class="m-row">Текущая версия: <b>v' + APP_VERSION + '</b></p>';
    html += CHANGELOG.map(e=>{ const notes=(e.notes||[]).filter(Boolean).map(n=>'<li>'+n+'</li>').join(''); return '<div class="history-item"><div class="history-head">v'+e.v+' · '+e.date+' — <b>'+e.title+'</b></div><ul>'+notes+'</ul></div>'; }).join('');
    modal.innerHTML = html;
    const ov = document.getElementById('historyOverlay'); if (ov) ov.classList.remove('hidden');
    const hc = modal.querySelector('#historyClose'); if (hc) hc.addEventListener('click', ()=>{ const o = document.getElementById('historyOverlay'); if (o) o.classList.add('hidden'); });
  }
  function closeOverlay(id){
    const el = document.getElementById(id);
    if (el && !el.classList.contains('hidden')) el.classList.add('hidden');
  }
  function init(){
    const hb = document.getElementById('historyBtn');
    if (hb) hb.addEventListener('click', openHistory);
    const ho = document.getElementById('historyOverlay');
    if (ho) ho.addEventListener('pointerdown', (e)=>{ if (e.target === ho) ho.classList.add('hidden'); });
    const co = document.getElementById('compatOverlay');
    if (co) co.addEventListener('pointerdown', (e)=>{ if (e.target === co) co.classList.add('hidden'); });
    document.addEventListener('keydown', (e)=>{
      if (e.key !== 'Escape') return;
      ['compatOverlay','historyOverlay','schemeSettingsOverlay'].forEach(closeOverlay);
    });
    const chb = document.getElementById('closeHintBtn');
    if (chb) chb.addEventListener('click', ()=>{ const h = document.getElementById('hintBar'); if (h) h.remove(); try { localStorage.setItem('sg-hints-seen','1'); } catch(e){} });
    try { if (localStorage.getItem('sg-hints-seen')==='1') { const h = document.getElementById('hintBar'); if (h) h.classList.add('hidden'); } } catch(e){}
  }
  return { openHistory, closeOverlay, init };
}