// src/core/varieties.js — топ-3 сорта культуры по региону (ревизия 3.80 поверх 3.73.2)
// 3.80: РАСШИРЕНИЕ НА ВСЕ КУЛЬТУРЫ, КРОМЕ СИДЕРАТОВ И КОМПАНЬОНОВ:
//      гард specialPlantKind вынесен также в top3/trackShown (блок не появится, даже если ключ случайно попадёт в данные);
//      нормализация при загрузке: ключи pool/rank — trim+lower, name/desc — trim (защита от пробельных рассинхронов в json);
//      byNorm-карта pool/rank для быстрого поиска + сохранён префиксный фолбэк ('лук' ↔ 'лук репчатый');
//      региональный фолбэк: rank[region] → rank.base → порядок пула, ограничение топ-3;
//      coverage() для selftest и приёмки данных (число ключей, sidComp=0, orphan-ключи против plants.json)
// 3.73.2: блок сортов ПОКАЗЫВАЕТСЯ ТОЛЬКО в модалке культуры (в карточках каталога его нет);
//      оформление — рамка в стиле справки сидератов (.varieties-info), CSS инжектится модулем;
//      кнопок «Добавить на схему» у сортов нет (добавление культуры — штатная кнопка модалки);
//      цель Метрики variety_note_shown — первый показ блока по паре регион+культура за сессию
export function createVarieties(ctx){
  // ctx: { getRegion, normName, trackGoal, specialPlantKind, getPlantsAll? }
  let data = null;
  let pool = {};   // 3.80: нормализовано: key -> [{name, desc}]
  let rank = {};   // 3.80: нормализовано: regionId -> key -> [имена сортов]
  let loadPromise = null;
  const shownInSession = new Set();
  function normKey(s){ return String(s||'').trim().toLowerCase(); }
  function cleanList(list){
    return (Array.isArray(list) ? list : [])
      .map(v => ({ name: String((v && v.name) || '').trim(), desc: String((v && v.desc) || '').trim() }))
      .filter(v => v.name);
  }
  async function load(){
    if (data) return data;
    if (loadPromise) return loadPromise;
    loadPromise = (async ()=>{
      try {
        const res = await fetch('data/varieties.json', { cache: 'no-store' });
        if (res.ok) data = await res.json();
      } catch(e){ console.warn('varieties.json не загрузился', e); }
      if (!data) data = { pool:{}, rank:{} };
      pool = {}; rank = {};   // 3.80: нормализация при загрузке
      Object.entries(data.pool || {}).forEach(([k, list])=>{
        const key = normKey(k);
        if (key) pool[key] = cleanList(list);
      });
      Object.entries(data.rank || {}).forEach(([rid, byCulture])=>{
        const r = {};
        Object.entries(byCulture || {}).forEach(([k, names])=>{
          const key = normKey(k);
          if (key) r[key] = (Array.isArray(names) ? names : []).map(n => String(n).trim());
        });
        rank[normKey(rid)] = r;
      });
      return data;
    })();
    return loadPromise;
  }
  function injectCss(){
    if (document.getElementById('sg-varieties-css')) return;
    const st = document.createElement('style');
    st.id = 'sg-varieties-css';
    st.textContent =
      '.varieties-info{margin:12px 0;padding:12px 14px;background:#FBF7EA;border:1px solid rgba(138,155,110,.45);border-radius:12px;font:600 13px/1.5 Manrope,sans-serif;color:var(--ink-soft-2)}' +
      '.varieties-info .vr-head{display:flex;align-items:center;gap:6px;font:700 14px Manrope,sans-serif;color:var(--olive-dark);margin-bottom:6px}' +
      '.varieties-info .vr-head .ic-site{width:18px;height:18px}' +
      '.varieties-info .vr-sub{font:500 11.5px/1.45 Manrope,sans-serif;color:var(--ink-soft-2);margin:0 0 8px}' +
      '.varieties-info .vr-item{margin:0 0 6px;overflow-wrap:anywhere}' +
      '.varieties-info .vr-item b{color:var(--ink)}';
    document.head.appendChild(st);
  }
  function resolveKey(cultureName){   // 3.73.2 + 3.80: точное norm-совпадение, затем префиксный фолбэк в обе стороны
    const key = normKey(cultureName);
    if (!key || !Object.keys(pool).length) return null;
    if (pool[key]) return key;
    const keys = Object.keys(pool);
    return keys.find(k => k.startsWith(key + ' ')) || keys.find(k => key.startsWith(k + ' ')) || null;
  }
  function top3(regionId, cultureName){
    if (ctx.specialPlantKind && ctx.specialPlantKind(cultureName)) return null;   // 3.80: сидераты/компаньоны — никогда
    const k = resolveKey(cultureName);
    if (!k) return null;
    const list = pool[k] || [];
    const regionRank = rank[normKey(regionId)] || null;
    const baseRank = rank['base'] || null;
    const order = (regionRank && regionRank[k]) || (baseRank && baseRank[k]) || null;
    const ordered = order
      ? order.map(n => list.find(v => v.name === n || normKey(v.name) === normKey(n))).filter(Boolean)
      : list;   // 3.80: без rank — порядок пула как ранг по умолчанию
    return ordered.slice(0, 3);
  }
  function trackShown(cultureName){
    const region = ctx.getRegion();
    const k = resolveKey(cultureName);
    if (!region || !k) return;
    const sig = region.id + '|' + k;
    if (shownInSession.has(sig)) return;
    shownInSession.add(sig);
    ctx.trackGoal('variety_note_shown', { region: region.id, culture: k });
  }
  function renderHTML(cultureName){   // единственный режим: блок-рамка в модалке культуры
    if (ctx.specialPlantKind && ctx.specialPlantKind(cultureName)) return '';   // компаньоны/сидераты — свои справки
    const region = ctx.getRegion();
    if (!region) return '';
    const list = top3(region.id, cultureName);
    if (!list || !list.length) return '';
    injectCss();
    trackShown(cultureName);
    const items = list.map(v => '<div class="vr-item"><b>' + v.name + '</b> — ' + v.desc + '</div>').join('');
    return '<div class="varieties-info">' +
      '<div class="vr-head"><svg class="ic-site"><use href="#si-sprout"/></svg> Популярные сорта для региона «' + region.name + '»</div>' +
      '<div class="vr-sub">Выбор редакции на основе опыта садоводов региона.</div>' +
      items +
      '</div>';
  }
  function coverage(){   // 3.80: приёмка данных и selftest
    const keys = Object.keys(pool);
    const sidComp = keys.filter(k => ctx.specialPlantKind && ctx.specialPlantKind(k)).length;
    const plants = (ctx.getPlantsAll && ctx.getPlantsAll()) || null;
    let orphan = [];
    if (plants){
      const pn = new Set(plants.map(p => normKey(p.name)));
      orphan = keys.filter(k => !pn.has(k) && !keys.some(k2 => k2 !== k && (k.startsWith(k2 + ' ') || k2.startsWith(k + ' '))));
    }
    return { count: keys.length, sidComp, orphan };
  }
  return { load, top3, renderHTML, trackShown, resolveKey, coverage };
}