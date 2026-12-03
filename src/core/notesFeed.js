// src/core/notesFeed.js — лента «Последние заметки» Обзора (вынесено из main.js при дроблении, ревизия 3.46)
// 3.20/3.26: фильтры по типу/объекту, дозация по 8, авто-группа «Авто»; 3.43.9: тип «Укос» (mowing)
// Фабрика createNotesFeed(ctx): зависимости передаются явно, глобалов main.js нет
export const NOTE_FEED_TYPES = {
  watering:    { label: 'Полив',     icon: 'si-water' },
  fertilizing: { label: 'Подкормка', icon: 'si-fertilize' },
  pruning:     { label: 'Обрезка',   icon: 'si-prune' },
  treatment:   { label: 'Обработка', icon: 'si-warning' },
  harvest:     { label: 'Сбор',      icon: 'si-basket' },
  mowing:      { label: 'Укос',      icon: 'si-prune' },
  house:       { label: 'Постройка', icon: 'si-house' },
  other:       { label: 'Другое',    icon: 'si-leaf' },
  planting:    { label: 'Посадка',   icon: 'si-planting' },
  phase:       { label: 'Фаза',      icon: 'si-growth' }
};
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
export function createNotesFeed(ctx){
  // ctx: { getScheme, openObject, renderHomeBody }
  let nfType = null;
  let nfObjId = null;
  let nfLimit = 8;
  function reset(){ nfType = null; nfObjId = null; nfLimit = 8; }
  function state(){ return { nfType, nfObjId, nfLimit }; }
  function notesFeedHTML(){
    const scheme = ctx.getScheme();
    const all = [];
    (scheme.objects||[]).forEach(o=>{
      (o.notes||[]).forEach(n=>{
        all.push({ objId:o.id, objName:o.name, date:n.date||'', id:n.id||0, type:n.type, text:n.text||'', auto:!!n.auto,
                   grp: (n.type==='planting'||n.type==='phase') ? 'auto' : (n.type||'other') });
      });
    });
    if (!all.length) return '';
    all.sort((a,b)=> b.date.localeCompare(a.date) || (b.id - a.id) || (b.objId - a.objId));
    const typeCounts = new Map(); all.forEach(it=> typeCounts.set(it.grp, (typeCounts.get(it.grp)||0)+1));
    const objCounts  = new Map(); all.forEach(it=> objCounts.set(it.objId, (objCounts.get(it.objId)||0)+1));
    const topObjs = Array.from(objCounts.entries()).sort((a,b)=> b[1]-a[1]).slice(0,5);
    const chipT = (val,label,act)=> '<button type="button" class="nf-chip' + (act?' nf-chip-on':'') + '" data-nff="' + val + '">' + label + '</button>';
    const chipO = (val,label,act)=> '<button type="button" class="nf-chip' + (act?' nf-chip-on':'') + '" data-nfo="' + val + '">' + esc(label) + '</button>';
    let chipsT = chipT('', 'Все', !nfType);
    if (typeCounts.has('auto')) chipsT += chipT('auto', 'Авто', nfType==='auto');
    ['watering','fertilizing','pruning','treatment','harvest','mowing','house','other'].forEach(t=>{ if (typeCounts.has(t)) chipsT += chipT(t, NOTE_FEED_TYPES[t].label, nfType===t); });
    let chipsO = chipO('', 'Все объекты', !nfObjId);
    topObjs.forEach(([id])=>{ const o = scheme.objects.find(x=>x.id===id); if (o) chipsO += chipO(String(id), o.name, nfObjId===id); });
    const filtered = all.filter(it=> (!nfType || it.grp===nfType) && (!nfObjId || it.objId===nfObjId));
    const rows = filtered.slice(0, nfLimit).map(it=>{
      const t = NOTE_FEED_TYPES[it.type] || NOTE_FEED_TYPES.other;
      const txt = it.text.length > 80 ? it.text.slice(0, 80) + '…' : it.text;
      const d = it.date ? it.date.slice(8,10) + '.' + it.date.slice(5,7) : '';
      return '<button type="button" class="nf-row' + (it.auto ? ' nf-auto' : '') + '" data-obj="' + it.objId + '">' +
        '<svg class="ic-site"><use href="#' + t.icon + '"/></svg>' +
        '<span class="nf-date">' + d + '</span>' +
        '<span class="nf-obj">' + esc(it.objName) + '</span>' +
        '<span class="nf-type">' + t.label + '</span>' +
        '<span class="nf-text">' + esc(txt) + '</span>' +
        '</button>';
    }).join('');
    const left = filtered.length - Math.min(nfLimit, filtered.length);
    const more = left > 0
      ? '<button type="button" class="nf-more" data-nfmore="1">Показать ещё ' + Math.min(8, left) + ' (осталось ' + left + ')</button>'
      : (filtered.length > 8 ? '<button type="button" class="nf-more" data-nfmore="0">Свернуть</button>' : '');
    const empty = filtered.length ? '' :
      '<div class="nf-empty">Нет заметок с выбранными фильтрами <button type="button" class="nf-chip" data-nff="" data-nfo="">Сбросить</button></div>';
    return '<div class="nf-card">' +
      '<div class="nf-head"><span class="nf-title">Последние заметки</span><span class="nf-count">' + filtered.length + ' из ' + all.length + '</span></div>' +
      '<div class="nf-chips">' + chipsT + '</div>' +
      '<div class="nf-chips">' + chipsO + '</div>' +
      (rows || empty) + more + '</div>';
  }
  function init(){
    document.addEventListener('click', (e)=>{   // тап по строке → Схема с выделенным объектом
      const row = e.target.closest('.nf-row[data-obj]');
      if (!row) return;
      ctx.openObject(parseInt(row.dataset.obj, 10));
    });
    document.addEventListener('click', (e)=>{   // фильтры/дозагрузка/сброс
      const ct = e.target.closest('[data-nff]');
      const co = e.target.closest('[data-nfo]');
      const cm = e.target.closest('[data-nfmore]');
      if (!ct && !co && !cm) return;
      if (ct){ nfType = ct.dataset.nff || null; nfLimit = 8; }
      if (co){ nfObjId = co.dataset.nfo ? parseInt(co.dataset.nfo, 10) : null; nfLimit = 8; }
      if (cm){ nfLimit = (cm.dataset.nfmore === '1') ? nfLimit + 8 : 8; }
      ctx.renderHomeBody();
    });
  }
  return { notesFeedHTML, init, reset, state };
}