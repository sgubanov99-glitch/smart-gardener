// src/core/flowerStats.js — аналитический блок «Цветник» (ревизия 3.77)
// KPI по клумбам, полоса непрерывности цветения IV–X (та же семантика, что у бейджа continuous_bloom: месяцы 4–10),
// подсказка по месяцам-пробелам, построчный статус клумб (цветёт/ожидание/сезон закрыт), исполненность ухода сезона
// (задачи flowerTasks с датами <= сегодня по объектам flowerbed: посев/высадка/луковицы/deadhead/обрезка/укрытие/выкопка)
import { todayISO } from './dates.js';

const MN = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
function norm(s){ return String(s||'').trim().toLowerCase(); }
const CARE_RE = /рассаду|луковицы|отцветшие|Укрыть многолетник|Формирующая обрезка|Обрезка стеблей|Выкопать|Посеять в грунт|клубни\/корневища/i;

export function createFlowerStats(ctx){
  // ctx: { getScheme, getPlantsAll, fullCalendar }
  function injectCss(){
    if (document.getElementById('sg-flowerstats-css')) return;
    const st = document.createElement('style');
    st.id = 'sg-flowerstats-css';
    st.textContent =
      '.fl-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}' +
      '.fl-kpi{background:rgba(138,155,110,.10);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column}' +
      '.fl-kpi b{font:700 18px Manrope,sans-serif;color:var(--ink)}' +
      '.fl-kpi span{font:500 11px Manrope,sans-serif;color:var(--ink-soft-2)}' +
      '.fl-strip{display:flex;gap:4px;margin:6px 0}' +
      '.fl-m{flex:1;text-align:center;font:600 10px Manrope,sans-serif;color:var(--ink-soft-2);background:rgba(138,155,110,.08);border-radius:6px;padding:4px 0}' +
      '.fl-m.fl-on{background:rgba(215,149,172,.35);color:var(--ink)}' +
      '.fl-hint{font:500 12px/1.5 Manrope,sans-serif;color:var(--ink-soft-2);background:#FBF7EA;border:1px solid rgba(138,155,110,.45);border-radius:10px;padding:8px 10px;margin:6px 0}' +
      '.fl-rows{display:flex;flex-direction:column;gap:4px}' +
      '.fl-row{display:flex;gap:8px;align-items:baseline;font:500 12px Manrope,sans-serif;color:var(--ink-soft-2)}' +
      '.fl-name{flex:1;color:var(--ink)}' +
      '.fl-bloom{min-width:64px;text-align:right}' +
      '.fl-st{min-width:92px;text-align:right}' +
      '.fl-st-on{color:#B85C77;font-weight:700}' +
      '@media (max-width:900px){.fl-grid{grid-template-columns:repeat(2,1fr)}}';
    document.head.appendChild(st);
  }
  function flowerObjects(){ return (ctx.getScheme().objects||[]).filter(o=>o.type==='flowerbed'); }
  function plantOf(culture){ return ctx.getPlantsAll().find(p=>norm(p.name)===norm(culture)) || null; }
  function bloomOf(o){ const p = plantOf(o.culture); return p && p.flower_tasks && Array.isArray(p.flower_tasks.bloom) ? p.flower_tasks.bloom : null; }
  function coverage(){
    const cov = new Set();
    flowerObjects().forEach(o=>{ const b = bloomOf(o); if (b) for (let m=b[0]; m<=b[1]; m++) cov.add(m); });
    return cov;
  }
  function gaps(){ const cov = coverage(); return [4,5,6,7,8,9,10].filter(m=>!cov.has(m)); }
  function careStats(){
    const scheme = ctx.getScheme();
    const today = todayISO();
    const ids = new Set(flowerObjects().map(o=>String(o.id)));
    const bd = ctx.fullCalendar() || {};
    let total = 0, done = 0;
    Object.keys(bd).forEach(d=>{
      if (d > today) return;
      (bd[d]||[]).forEach(t=>{
        if (!ids.has(String(t.bed_id)) || !CARE_RE.test(t.name)) return;
        total++;
        if ((scheme.completedTasks||{})[t.date+'|'+t.bed_id+'|'+t.name]) done++;
      });
    });
    return { total, done, pct: total ? Math.round(done*100/total) : null };
  }
  function appendSection(){
    const body = document.getElementById('screen-analytics-body');
    if (!body) return;
    const old = body.querySelector('#flowerSection'); if (old) old.remove();
    const objs = flowerObjects();
    if (!objs.length) return;   // 3.77: блок появляется только при наличии клумб
    injectCss();
    const month = new Date().getMonth()+1;
    const cov = coverage();
    const planted = objs.filter(o=>o.culture);
    const bloomingNow = planted.filter(o=>{ const b = bloomOf(o); return b && month>=b[0] && month<=b[1]; });
    const bulbs = new Set(planted.map(o=>norm(o.culture)).filter(c=>{ const p = plantOf(c); return !!(p && p.flower_tasks && p.flower_tasks.bulb_plant_month); }));
    const perennials = new Set(planted.map(o=>norm(o.culture)).filter(c=>{ const p = plantOf(c); return !!(p && p.flower_tasks && p.flower_tasks.perennial); }));
    const care = careStats();
    const gp = gaps();
    const strip = [4,5,6,7,8,9,10].map(m=>'<span class="fl-m' + (cov.has(m)?' fl-on':'') + '" title="' + MN[m-1] + '">' + MN[m-1] + '</span>').join('');
    const hint = gp.length
      ? 'Непрерывное цветение: не закрыты месяцы ' + gp.map(m=>MN[m-1]).join(', ') + '. Подберите культуры с цветением в эти месяцы (июнь: хоста, пион, ирис, астильба, роза).'
      : 'Непрерывное цветение достигнуто: апрель–октябрь без пауз ✓';
    const rows = planted.map(o=>{
      const b = bloomOf(o);
      const st = b ? (month>=b[0]&&month<=b[1] ? 'цветёт' : (month<b[0] ? 'ожидание' : 'сезон закрыт')) : '—';
      return '<div class="fl-row"><span class="fl-name">' + o.culture + ' · ' + o.name + '</span>' +
        '<span class="fl-bloom">' + (b ? MN[b[0]-1]+'–'+MN[b[1]-1] : '—') + '</span>' +
        '<span class="fl-st' + (st==='цветёт'?' fl-st-on':'') + '">' + st + '</span></div>';
    }).join('');
    body.insertAdjacentHTML('beforeend',
      '<div class="an-section" id="flowerSection"><h3><svg class="ic-site"><use href="#si-bloom"/></svg> Цветник</h3>' +
      '<div class="fl-grid">' +
      '<div class="fl-kpi"><b>' + objs.length + '</b><span>клумб</span></div>' +
      '<div class="fl-kpi"><b>' + planted.length + '</b><span>с культурой</span></div>' +
      '<div class="fl-kpi"><b>' + bloomingNow.length + '</b><span>цветёт сейчас</span></div>' +
      '<div class="fl-kpi"><b>' + bulbs.size + '</b><span>луковичных</span></div>' +
      '<div class="fl-kpi"><b>' + perennials.size + '</b><span>многолетников</span></div>' +
      '<div class="fl-kpi"><b>' + (care.pct==null?'—':care.pct+'%') + '</b><span>уход сезона' + (care.total?' ('+care.done+'/'+care.total+')':'') + '</span></div>' +
      '</div>' +
      '<div class="fl-strip">' + strip + '</div>' +
      '<div class="fl-hint">' + hint + '</div>' +
      (rows ? '<div class="fl-rows">' + rows + '</div>' : '') +
      '</div>');
  }
  return { appendSection, coverage, gaps, careStats };
}