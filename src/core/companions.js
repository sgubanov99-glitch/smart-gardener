// src/core/companions.js — КОМПАНЬОНЫ: правила/плашки/факты/задачи/значки/каталог (вынесено из main.js, ревизия 3.50)
// 3.35.x: атрибут грядки/теплицы (obj.companion, greenhouseBedCompanions[i], companion_yield_kg, companion_sown_at,
//      companion_cut_at); пары компаньон↔культура; si-companion; чип и фильтр каталога
// 3.41: плашка-рекомендация (причина из compatibility.rules, норма ≈N раст., срок по региону), «Назначить/Как сеять?/Позже»
// 3.43.9/3.44.1: факт-кнопки «Посев — отметить факт», срезка = запись урожая; задачи посева/срезки в Календаре
//      (план: годы y и y+1; факт: дата факта, вне окна minD); значок на объекте (top:24/right:2), гаснет при срезе
// Фабрика createCompanions(ctx): все связи с main.js — через явный контекст
import { plantingRef } from './planting.js';
import { frostToDate } from './seasonEvents.js';
import { QUIZ_MONTHS, QUIZ_MONTHS_LOW } from './quiz.js';
import { fmtQuestDate } from './quest.js';
import { todayISO, addDaysISO2 } from './dates.js';

export const COMPANIONS = ['бархатцы','настурция','календула'];
export const COMPANION_COLOR = { 'бархатцы':'#E8A05C', 'настурция':'#D97E6A', 'календула':'#F0DC9E' };   // для постера
function normName(s){ return String(s||'').trim().toLowerCase(); }
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }

export function createCompanions(ctx){
  // ctx: { getScheme, getStore, getRegion, getPlantsAll, getPlanting, getCompat, getCompatRulesRaw,
  //        getSiderates, getFilters, getSelectedObj, injectSiderateRow, annotateSiderateCards, ensureSiderateChip,
  //        commit, trackGoal, showToast, tsypaSay, unlock, gamify, autoNote, prune, refreshCalendar, refreshAnalytics }
  let compRowSig = '';

  function companionRule(culture, companion){
    const a = normName(culture), b = normName(companion);
    if (!a || !b) return null;
    const match = (r)=>{
      const ra = normName(r.crop_a != null ? r.crop_a : (r.a != null ? r.a : r[0]));
      const rb = normName(r.crop_b != null ? r.crop_b : (r.b != null ? r.b : r[1]));
      return (ra===a && rb===b) || (ra===b && rb===a);
    };
    const pools = [];
    const compat = ctx.getCompat();
    if (Array.isArray(compat.rules) && compat.rules.length) pools.push(compat.rules);
    if (ctx.getCompatRulesRaw().length) pools.push(ctx.getCompatRulesRaw());
    const gb = [];
    (compat.good||[]).forEach(x=>gb.push(Object.assign({ relation:'good' }, x)));
    (compat.bad||[]).forEach(x=>gb.push(Object.assign({ relation:'bad' }, x)));
    pools.push(gb);
    for (const pool of pools){
      const hit = pool.find(match);
      if (hit) return hit;
    }
    return null;
  }
  function countAssigned(){
    let n = 0;
    (ctx.getScheme().objects||[]).forEach(o=>{
      if (o.type==='bed' && o.companion) n++;
      if (o.type==='greenhouse') (o.greenhouseBedCompanions||[]).forEach(c=>{ if (c) n++; });
    });
    return n;
  }
  function companionRecsFor(culture){
    if (!culture) return [];
    const out = [];
    COMPANIONS.forEach(c=>{
      const rule = companionRule(culture, c);
      if (rule && rule.relation === 'good') out.push({ comp: c, reason: rule.reason || 'хорошая пара' });
    });
    return out;
  }
  function companionSowInfo(region, companion, obj, bedIndex, yearOpt, sowOverride){
    const ref = plantingRef(ctx.getPlanting(), companion);
    const spacing = (ref && ref.spacing_cm) || 20;
    let w = obj.w||0, l = obj.l||0;
    const isGh = (obj.type==='greenhouse' && bedIndex!=null && bedIndex>=0);
    if (isGh){ w = w/(obj.greenhouseBedCount||1); }
    const count = Math.max(2, Math.round(2*Math.max(w,l)*100/spacing));
    const p = ctx.getPlantsAll().find(x=>normName(x.name)===normName(companion));
    const st = String((p && (p.sowing_timing||p.sowing))||'').toLowerCase();
    let mi = QUIZ_MONTHS_LOW.findIndex(mm=> st.includes(mm));
    if (mi < 0) mi = 4;
    const year = yearOpt || Number(todayISO().slice(0,4));
    const base = year + '-' + String(mi+1).padStart(2,'0') + '-15';
    let date = sowOverride || base;
    if (!sowOverride && !isGh && region && region.frostLast){
      const lf = frostToDate(region.frostLast, year);
      if (lf){ const lf8 = addDaysISO2(lf, 8); if (lf8 > base) date = lf8; }
    }
    return { count, spacing, month: mi, date, place: isGh ? 'теплица' : 'открытый грунт' };
  }
  function compSowTaskName(o, comp, info, bedIndex){
    return 'Посеять компаньона: ' + comp + ' вдоль края «' + o.name + '»' + (bedIndex!=null ? ', грядка ' + (bedIndex+1) : '') + ' (≈' + info.count + ' раст., через ' + info.spacing + ' см)';
  }
  function compCutTaskName(o, comp, bedIndex){
    return 'Срезать компаньона: ' + comp + ' вдоль края «' + o.name + '»' + (bedIndex!=null ? ', грядка ' + (bedIndex+1) : '') + ' и оставить мульчой';
  }
  function compHintHTML(obj, bedIndex, culture){
    if (!culture || obj.companionHintDismissed === culture) return '';
    const recs = companionRecsFor(culture);
    if (!recs.length) return '';
    const region = ctx.getRegion();
    const items = recs.slice(0,2).map(r=>{
      const info = companionSowInfo(region, r.comp, obj, bedIndex);
      return '<div class="comp-hint-item">' +
        '<b>' + r.comp + '</b> — ' + esc(r.reason) + '. Норма: ≈' + info.count + ' раст. (через ' + info.spacing + ' см вдоль двух длинных сторон); посев: ' +
        (info.place === 'теплица' ? 'в теплице с ' + QUIZ_MONTHS[info.month] : 'в грунт после последнего заморозка, ≈' + fmtQuestDate(info.date)) + '.' +
        '<div class="comp-hint-actions">' +
          '<button type="button" class="btn btn-olive" data-comp-assign="' + r.comp + '" data-bed="' + bedIndex + '">Назначить: ' + r.comp + '</button>' +
          '<button type="button" class="btn" data-comp-how="1">Как сеять?</button>' +
        '</div>' +
        '<div class="comp-how hidden">' +
          '1) Сейте по краю гряды на глубину 1–2 см, через ' + info.spacing + ' см с двух длинных сторон.<br>' +
          '2) После всходов проредите до 25–30 см.<br>' +
          '3) Держите компаньонов по краю — они не должны затенять культуру.<br>' +
          '4) В конце сезона срежьте и оставьте мульчой.' +
        '</div>' +
      '</div>';
    }).join('');
    return '<div class="comp-hint">' +
      '<div class="comp-hint-title"><svg class="ic-site" style="vertical-align:-3px"><use href="#si-companion"/></svg> Рекомендуем компаньона</div>' +
      items +
      '<div class="comp-hint-later"><button type="button" class="nf-chip" data-comp-later="1">Позже</button></div>' +
      '</div>';
  }
  function injectHintCss(){
    if (document.getElementById('sg-comphint-css')) return;
    const st = document.createElement('style');
    st.id = 'sg-comphint-css';
    st.textContent =
      '.comp-hint{background:#FBF7EA;border:1px solid rgba(138,155,110,.45);border-radius:12px;padding:10px 12px;margin:8px 0 2px}' +
      '.comp-hint-title{font:700 12.5px Manrope,sans-serif;color:var(--olive-dark);margin-bottom:6px}' +
      '.comp-hint-item{font:600 12.5px/1.5 Manrope,sans-serif;color:var(--ink-soft-2);margin-bottom:8px}' +
      '.comp-hint-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}' +
      '.comp-hint-actions .btn{padding:6px 10px;font-size:12.5px}' +
      '.comp-how{font:500 12px/1.55 Manrope,sans-serif;color:var(--ink-soft-2);background:rgba(255,255,255,.7);border-radius:10px;padding:8px 10px;margin-top:6px}' +
      '.comp-hint-later{margin-top:2px}' +
      '.comp-benefit{font:600 11px/1.4 Manrope,sans-serif;color:var(--ink-soft-2);margin-top:6px}';
    document.head.appendChild(st);
  }
  function injectBadgeCss(){
    const old = document.getElementById('sg-compobj-css'); if (old) old.remove();
    const st = document.createElement('style'); st.id = 'sg-compobj-css';
    st.textContent =
      '.comp-obj-badge{position:absolute;top:24px;right:2px;width:18px;height:18px;border-radius:50%;background:rgba(255,253,246,.95);box-shadow:0 1px 3px rgba(63,62,58,.28);display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:4}' +
      '.comp-obj-badge svg{width:14px;height:14px}';
    document.head.appendChild(st);
  }
  function annotateCards(){
    const body = document.getElementById('screen-plants-body');
    if (!body) return;
    const rules = (ctx.getCompatRulesRaw() && ctx.getCompatRulesRaw().length) ? ctx.getCompatRulesRaw() : (ctx.getCompat().rules||[]);
    body.querySelectorAll('.plant-card').forEach(card=>{
      const name = ((card.querySelector('.plant-name')||{}).textContent||'').trim().toLowerCase();
      if (!COMPANIONS.includes(name)) return;
      card.dataset.compCard = '1';
      if (card.querySelector('.comp-benefit')) return;
      const helps = [];
      rules.forEach(r=>{
        if (r.relation !== 'good') return;
        const a = normName(r.crop_a||''), b = normName(r.crop_b||'');
        if (a === name) helps.push(r.crop_b); else if (b === name) helps.push(r.crop_a);
      });
      const d = document.createElement('div');
      d.className = 'comp-benefit';
      d.textContent = 'Компаньон: защищает ' + (helps.slice(0,3).join(', ') || 'культуры') + ' · назначайте в настройках грядки';
      card.appendChild(d);
    });
  }
  function ensureChip(){
    const bar = document.querySelector('#screen-plants-body .plants-type-filter');
    if (!bar || bar.querySelector('[data-comp-filter]')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'plants-type-btn' + (ctx.getFilters().compOn ? ' active' : '');
    b.dataset.compFilter = '1';
    b.innerHTML = '<svg class="ic-site"><use href="#si-companion"/></svg> Компаньоны';
    bar.appendChild(b);
  }
  function applyViewFilter(){
    const body = document.getElementById('screen-plants-body');
    if (!body) return;
    const { compOn, sidOn } = ctx.getFilters();
    const sidNames = (ctx.getSiderates()||[]).map(normName);
    body.querySelectorAll('.plant-card').forEach(card=>{
      const name = ((card.querySelector('.plant-name')||{}).textContent || '').trim().toLowerCase();
      const isComp = card.dataset.compCard === '1' || COMPANIONS.includes(name);
      const isSid  = card.dataset.sidCard === '1' || sidNames.includes(name);
      card.style.display = ((!compOn || isComp) && (!sidOn || isSid)) ? '' : 'none';
    });
  }
  function compControls(obj, bedIndex, culture, current){
    const plate = (!current) ? compHintHTML(obj, bedIndex, culture) : '';
    const cur = String(current||'').trim().toLowerCase();
    const compIcon = '<svg class="ic-site" style="vertical-align:-3px"><use href="#si-companion"/></svg> ';
    const label = bedIndex < 0 ? compIcon + 'Компаньон вдоль края грядки' : compIcon + 'Компаньон грядки ' + (bedIndex+1) + ' (' + culture + ')';
    const opts = [''].concat(COMPANIONS).map(c=>{
      const rule = (c && culture) ? companionRule(culture, c) : null;
      const bad = !!(rule && rule.relation === 'bad');
      const txt = c === '' ? '— без компаньона —' : (bad ? c + ' — плохая пара с ' + culture : c);
      return '<option value="' + c + '"' + (cur === c ? ' selected' : '') + (bad ? ' disabled' : '') + '>' + txt + '</option>';
    }).join('');
    const ruleNow = (culture && cur) ? companionRule(culture, cur) : null;
    const hint = (ruleNow && ruleNow.relation === 'good')
      ? '<div class="an-kpi-sub"><svg class="ic-site" style="vertical-align:-3px"><use href="#si-companion"/></svg> ' + (current||cur) + ' + ' + culture + ': ' + (ruleNow.reason || 'хорошая пара') + '</div>'
      : (ruleNow && ruleNow.relation === 'bad')
        ? '<div class="an-kpi-sub" style="color:#C0392B">⚠ ' + (current||cur) + ' + ' + culture + ': ' + (ruleNow.reason || 'плохая пара') + ' — выберите другого компаньона</div>'
        : '';
    const sownAt = bedIndex < 0 ? obj.companion_sown_at : (obj.greenhouseBedCompanionSownAt||[])[bedIndex];
    const factLine = (culture && cur)
      ? (sownAt ? '<div class="an-kpi-sub">Посев компаньона отмечен: ' + fmtQuestDate(sownAt) + ' ✓</div>'
                : '<div class="an-kpi-sub"><button type="button" class="btn" data-comp-sown="1" data-bed="' + bedIndex + '" style="padding:6px 10px;font-size:12.5px">Посев — отметить факт</button></div>')
      : '';
    return plate + '<div style="margin:6px 0 2px">' +
      '<b style="font:700 12px Manrope,sans-serif;color:var(--ink-soft);display:block;margin-bottom:4px">' + label + ':</b>' +
      '<select class="comp-select" data-bed="' + bedIndex + '" style="border:none;border-radius:10px;padding:8px 10px;font:600 13.5px Manrope,sans-serif;background:#fff;box-shadow:var(--shadow-s);color:var(--ink);min-width:200px">' + opts + '</select>' +
      hint + factLine + '</div>';
  }
  function compRowHTML(obj){
    if (!obj) return '';
    if (obj.type === 'bed') return compControls(obj, -1, obj.culture, obj.companion||'');
    if (obj.type === 'greenhouse'){
      return (obj.greenhouseBedCultures||[]).map((c,i)=> c ? compControls(obj, i, c, (obj.greenhouseBedCompanions||[])[i]||'') : '').join('');
    }
    return '';
  }
  function injectRow(){
    const box = document.getElementById('opExtra');
    if (!box) return;
    const obj = ctx.getSelectedObj();
    const sig = obj ? (obj.id + '|' + obj.type + '|' + (obj.companion||'') + '|' + (obj.greenhouseBedCompanions||[]).join(',') + '|' + (obj.companion_yield_kg==null?'':obj.companion_yield_kg) + '|' + (obj.companion_sown_at||'') + '|' + (obj.companion_cut_at||'')) : '';
    const row0 = box.querySelector('#compRow');
    if (sig === compRowSig && row0) return;
    compRowSig = sig;
    let row = row0;
    if (!obj || (obj.type!=='bed' && obj.type!=='greenhouse')){ if (row) row.remove(); return; }
    if (!row){ row = document.createElement('div'); row.id='compRow'; box.appendChild(row); }
    row.innerHTML = compRowHTML(obj) +
      (obj.type==='bed'
        ? '<label style="display:block;margin-top:6px;font:600 12px Manrope,sans-serif;color:var(--ink-soft)">Срезка компаньона, кг <input id="compYield" type="number" step="0.1" min="0" value="' + (obj.companion_yield_kg==null?'':obj.companion_yield_kg) + '" style="width:90px"></label>'
        : '');
    if (row.querySelector('.comp-hint')){
      try {
        const KEY = 'sg-comp-hint-seen';
        const seen = JSON.parse(localStorage.getItem(KEY) || '[]');
        if (!seen.includes(obj.id)){
          seen.push(obj.id); localStorage.setItem(KEY, JSON.stringify(seen.slice(-200)));
          ctx.trackGoal('companion_hint_shown', { culture: obj.culture || '' });
          const first = (companionRecsFor(obj.culture)[0] || {}).comp || 'бархатцы';
          ctx.tsypaSay('Кстати: для культуры «' + (obj.culture||'') + '» рекомендую компаньона ' + first + ' по краю грядки — защищает от вредителей и привлекает опылителей. Назначь его в настройках грядки, а норму посева и задачу в Календарь я посчитаю сама!', 10000);
        }
      } catch(e2){}
    }
  }
  function decorateBadges(){
    const box = document.getElementById('plotBox'); if (!box) return;
    box.querySelectorAll('.obj[data-id]').forEach(el=>{
      const o = ctx.getScheme().objects.find(x=>x.id===Number(el.dataset.id));
      let comp = null;
      if (o && o.type==='bed' && o.companion && !o.companion_cut_at) comp = o.companion;
      if (o && o.type==='greenhouse'){
        const comps = o.greenhouseBedCompanions||[], cuts = o.greenhouseBedCompanionCutAt||[];
        if (comps.some((c,i)=> c && !cuts[i])) comp = comps.find(Boolean);
      }
      const have = el.querySelector('.comp-obj-badge');
      if (!comp){ if (have) have.remove(); return; }
      if (have) return;
      const b = document.createElement('span');
      b.className = 'comp-obj-badge'; b.title = 'Компаньон: ' + comp;
      b.innerHTML = '<svg class="ic-site"><use href="#si-companion"/></svg>';
      el.appendChild(b);
    });
  }
  function rerender(){ compRowSig = ''; injectRow(); decorateBadges(); }
  function healMarks(o){   // компаньонская часть healFactMarks (3.43.9/3.44.1)
    const store = ctx.getStore();
    const heal = (comp, bid, sownAt, cutAt, bedIndex)=>{
      if (!comp) return;
      if (sownAt){
        const info = companionSowInfo(ctx.getRegion(), comp, o, bedIndex, Number(sownAt.slice(0,4)), sownAt);
        const k = sownAt + '|' + bid + '|' + compSowTaskName(o, comp, info, bedIndex);
        if (!store[k]) store[k] = { at: sownAt };
      }
      if (cutAt){
        const k = cutAt + '|' + bid + '|' + compCutTaskName(o, comp, bedIndex);
        if (!store[k]) store[k] = { at: cutAt };
      }
    };
    if (o.type==='bed' && o.companion) heal(o.companion, o.id, o.companion_sown_at, o.companion_cut_at, null);
    if (o.type==='greenhouse') (o.greenhouseBedCompanions||[]).forEach((c,i)=> heal(c, o.id + '-gh' + i, (o.greenhouseBedCompanionSownAt||[])[i], (o.greenhouseBedCompanionCutAt||[])[i], i));
  }
  function addSowingTasks(bd, objects, region){   // 3.44.1: факт-задачи вне окна minD; план — два года
    if (!objects || !objects.length) return bd;
    const today = todayISO();
    const minD = addDaysISO2(today, -7), maxD = addDaysISO2(today, 400);
    const year = Number(today.slice(0,4));
    const push = (date, bedId, name, cat, crop, allowPast)=>{
      if (!date || date > maxD) return;
      if (date < minD && !allowPast) return;
      const arr = bd[date] || (bd[date] = []);
      if (!arr.some(t=>t.bed_id===bedId && t.name===name)) arr.push({ date, bed_id: bedId, name, category: cat, crop: crop||null, priority:'medium' });
    };
    objects.forEach(o=>{
      const handle = (comp, bedIndex, sownAt, cutAt)=>{
        if (!comp) return;
        const info = companionSowInfo(region, comp, o, bedIndex, sownAt ? Number(sownAt.slice(0,4)) : year, sownAt||null);
        const bid = bedIndex!=null ? o.id + '-gh' + bedIndex : o.id;
        push(info.date, bid, compSowTaskName(o, comp, info, bedIndex), 'planting', comp, !!sownAt);
        push(cutAt || addDaysISO2(info.date, 100), bid, compCutTaskName(o, comp, bedIndex), 'care', comp, !!cutAt);
      };
      if (o.type==='bed' && o.companion){
        if (o.companion_sown_at) handle(o.companion, null, o.companion_sown_at, o.companion_cut_at);
        else { handle(o.companion, null, year === year ? null : null, null); handle(o.companion, null, year+1 === year+1 ? null : null, null); }
      }
      if (o.type==='greenhouse'){
        (o.greenhouseBedCompanions||[]).forEach((comp,i)=>{
          if (!comp) return;
          const sAt = (o.greenhouseBedCompanionSownAt||[])[i], cAt = (o.greenhouseBedCompanionCutAt||[])[i];
          if (sAt) handle(comp, i, sAt, cAt);
          else handle(comp, i, null, null);
        });
      }
    });
    return bd;
  }
  function onClick(e){
    const as = e.target.closest('[data-comp-assign]');
    if (as){
      const obj = ctx.getSelectedObj(); if (!obj) return;
      const bed = parseInt(as.dataset.bed, 10);
      const valRaw = as.dataset.compAssign;
      const disp = (ctx.getPlantsAll().find(p=>normName(p.name)===valRaw)||{}).name || valRaw;
      if (obj.type === 'bed'){ obj.companion = disp || null; }
      else { const arr = obj.greenhouseBedCompanions = obj.greenhouseBedCompanions || []; arr[bed] = disp || null; }
      ctx.commit();
      ctx.trackGoal('companion_assigned', { via:'hint', companion: valRaw });
      ctx.unlock();
      rerender();
      ctx.refreshAnalytics();
      return;
    }
    const cs = e.target.closest('[data-comp-sown]');
    if (cs){
      const obj = ctx.getSelectedObj(); if (!obj) return;
      const bed = parseInt(cs.dataset.bed, 10);
      const isGh = obj.type === 'greenhouse' && bed >= 0;
      const comp = isGh ? (obj.greenhouseBedCompanions||[])[bed] : obj.companion;
      if (!comp) return;
      const today = todayISO();
      if (isGh){ const arr = obj.greenhouseBedCompanionSownAt = obj.greenhouseBedCompanionSownAt || []; arr[bed] = today; }
      else obj.companion_sown_at = today;
      const bid = isGh ? obj.id + '-gh' + bed : obj.id;
      ctx.prune(bid, 'Посеять компаньона:');
      const info = companionSowInfo(ctx.getRegion(), comp, obj, isGh ? bed : -1, Number(today.slice(0,4)), today);
      const key = today + '|' + bid + '|' + compSowTaskName(obj, comp, info, isGh ? bed : null);
      ctx.getStore()[key] = { at: today };
      ctx.commit();
      ctx.autoNote(key);
      ctx.gamify(1);
      ctx.trackGoal('companion_sown_done', { via:'fact', companion: comp });
      rerender();
      ctx.refreshCalendar();
      ctx.showToast('Посев компаньона отмечен: задача в Календаре закрыта, запись в журнале ✓');
      return;
    }
    const how = e.target.closest('[data-comp-how]');
    if (how){
      const item = how.closest('.comp-hint-item');
      const d = item && item.querySelector('.comp-how');
      if (d) d.classList.toggle('hidden');
      return;
    }
    const lt = e.target.closest('[data-comp-later]');
    if (lt){
      const obj = ctx.getSelectedObj(); if (!obj) return;
      obj.companionHintDismissed = obj.culture || '';
      ctx.commit();
      ctx.trackGoal('companion_hint_deferred', { culture: obj.culture || '' });
      rerender();
    }
  }
  function onChange(e){
    const sel = e.target.closest('.comp-select');
    if (sel){
      const obj = ctx.getSelectedObj();
      if (!obj) return;
      const bed = parseInt(sel.dataset.bed, 10);
      const valRaw = sel.value || '';
      const disp = valRaw ? ((ctx.getPlantsAll().find(p=>normName(p.name)===valRaw) || {}).name || valRaw) : '';
      if (obj.type === 'bed'){ obj.companion = disp || null; }
      else { const arr = obj.greenhouseBedCompanions = obj.greenhouseBedCompanions || []; arr[bed] = disp || null; }
      ctx.commit();
      ctx.trackGoal('companion_set', { companion: valRaw || 'none' });
      ctx.unlock();
      rerender();
      ctx.refreshAnalytics();
      return;
    }
    if (e.target.id !== 'compYield') return;
    const obj = ctx.getSelectedObj();
    if (!obj) return;
    obj.companion_yield_kg = (e.target.value === '') ? null : Number(e.target.value);
    if (obj.companion_yield_kg != null && obj.companion && !obj.companion_cut_at){
      const today = todayISO();
      obj.companion_cut_at = today;
      ctx.prune(obj.id, 'Срезать компаньона:');
      const key = today + '|' + obj.id + '|' + compCutTaskName(obj, obj.companion, null);
      ctx.getStore()[key] = { at: today };
      ctx.autoNote(key);
      ctx.refreshCalendar();
    }
    ctx.commit();
    decorateBadges();
    ctx.refreshAnalytics();
  }
  function init(){
    injectHintCss();
    injectBadgeCss();
    annotateCards(); ctx.annotateSiderateCards();
    ensureChip(); ctx.ensureSiderateChip();
    applyViewFilter();
    injectRow(); ctx.injectSiderateRow();
    const box = document.getElementById('opExtra');
    if (box && window.MutationObserver){
      let raf = 0;
      new MutationObserver(()=>{ if (raf) return; raf = requestAnimationFrame(()=>{ raf = 0; injectRow(); ctx.injectSiderateRow(); }); }).observe(box, { childList:true, subtree:true });
    }
    const pbody = document.getElementById('screen-plants-body');
    if (pbody && window.MutationObserver){
      let raf2 = 0;
      new MutationObserver(()=>{ if (raf2) return; raf2 = requestAnimationFrame(()=>{ raf2 = 0; annotateCards(); ctx.annotateSiderateCards(); ensureChip(); ctx.ensureSiderateChip(); applyViewFilter(); }); }).observe(pbody, { childList:true, subtree:true });
    }
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
  }
  return { COMPANIONS, COMPANION_COLOR, companionRule, countAssigned, companionRecsFor, companionSowInfo,
           compSowTaskName, compCutTaskName, addSowingTasks, annotateCards, ensureChip, applyViewFilter,
           injectRow, decorateBadges, healMarks, init };
}