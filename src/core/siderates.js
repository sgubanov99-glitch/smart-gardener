// src/core/siderates.js — СИДЕРАЦИЯ + спец-карточки (вынесено из main.js при дроблении, ревизия 3.51)
// 3.42: obj.siderate={culture}; плашка-рекомендация (июль–октябрь), select с блокировкой той же семьи,
//      задачи посев+укос в buildCalendarW (озимые — весной), чип/аннотации каталога, бейдж «Хранитель почвы»
// 3.43.4: взаимоисключение культура⊕сидерат, миграция, SID_DESC-справка в модалке
// 3.43.7/3.43.6: граница модалки (spModalRoot/spHeadings), справка сидерата у CTA, скрытие «Добавить на схему»
// 3.43.8/3.43.9/3.44.1/3.45.1: перекат слота посева, sownAt/mownAt-факты, heal/prune, значок гаснет после укоса,
//      факт-задачи вне окна minD
// Фабрика createSiderates(ctx): все связи с main.js — через явный контекст
import { plantingRef } from './planting.js';
import { frostToDate } from './seasonEvents.js';
import { familyOf } from './compatibility.js';
import { PHASE_ORDER } from './phaseMachine.js';
import { QUIZ_MONTHS, QUIZ_MONTHS_LOW } from './quiz.js';
import { fmtQuestDate } from './quest.js';
import { todayISO, addDaysISO2 } from './dates.js';

export const SIDERATES = ['горчица белая','фацелия','редька масличная','овёс','рожь озимая','вика озимая'];
const SID_FAMILY_AVOID = {
  brassicaceae:'капустные (капуста, редис, редька, дайкон, репа)',
  poaceae:'злаковые (кукуруза, просо, сорго)',
  fabaceae:'бобовые (горох, фасоль, бобы)',
  hydrophyllaceae:null
};
const SID_DESC = {
  'горчица белая':'Быстро всходит и набирает зелёную массу за 4–6 недель; подавляет сорняки, отпугивает проволочника и нематоду, разрыхляет почву корнями.',
  'фацелия':'Универсальный сидерат и медонос; не родственна овощным культурам, поэтому подходит после любых из них; улучшает структуру почвы и привлекает опылителей.',
  'редька масличная':'Мощный стержневой корень пробивает плотные слои и выносит питание вверх; холодостойка, даёт много массы даже при позднем посеве.',
  'овёс':'Кустится и глушит сорняки, обогащает почву органикой и калием; при осеннем посеве зимует под снегом.',
  'рожь озимая':'Самая морозостойкая злаковая: сеют под зиму, весной даёт дружную массу и сильно подавляет сорняки и патогены.',
  'вика озимая':'Бобовый сидерат: фиксирует азот из воздуха и копит его в корнях; сеют под зиму, весной заделывают перед посадкой культур.'
};
const SPECIAL_ASSIGN_NOTE = {
  comp: 'Компаньон не сажают отдельной грядкой: назначьте его в настройках грядки или теплицы.',
  sid:  'Сидерат не сажают как основную культуру: назначьте его на свободную грядку в настройках объекта — задачи посева и укоса появятся в Календаре.'
};
function normName(s){ return String(s||'').trim().toLowerCase(); }
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
function sidIconId(){ return document.getElementById('si-siderate') ? 'si-siderate' : 'si-leaf'; }

export function createSiderates(ctx){
  // ctx: { getScheme, getStore, getRegion, getPlantsAll, getPlanting, getPhases, getCompat, getCompanions,
  //        getSelectedObj, cropIconHTML, applyViewFilter, prune, commit, trackGoal, showToast, tsypaSay,
  //        unlock, gamify, autoNote, refreshCalendar, refreshAnalytics }
  let sidRowSig = '';

  function familyOfSafe(c){ try { return familyOf(ctx.getCompat(), c) || null; } catch(e){ return null; } }
  function siderateSafeFor(culture, siderate){
    if (!culture) return true;
    const f1 = familyOfSafe(culture), f2 = familyOfSafe(siderate);
    return !(f1 && f2 && f1 === f2);
  }
  function isBedFinished(o){
    if (o.type === 'greenhouse') return !(o.greenhouseBedCultures||[]).some(Boolean);
    if (!o.culture) return true;
    const pd = ctx.getPhases()[o.culture] || ctx.getPhases()[String(o.culture).toLowerCase()];
    if (!pd || !o.phase) return false;
    const order = PHASE_ORDER.filter(ph=>pd[ph]);
    return !!order.length && o.phase === order[order.length-1];
  }
  function siderateRecsFor(culture, monthIdx){
    return SIDERATES.filter(s=>{
      const p = ctx.getPlantsAll().find(x=>normName(x.name)===normName(s));
      const st = String((p && (p.sowing_timing||p.sowing))||'').toLowerCase();
      return st.includes(QUIZ_MONTHS_LOW[monthIdx]) && siderateSafeFor(culture, s);
    });
  }
  function sowInfo(region, siderate, obj, yearOpt, sowOverride, mowOverride){
    const ref = plantingRef(ctx.getPlanting(), siderate) || {};
    const spacing = ref.spacing_cm || 15;
    const norm = ref.norm_g_m2 || 4;
    const area = Math.max(0.5, (obj.w||0)*(obj.l||0));
    const grams = Math.max(5, Math.round(area*norm));
    const p = ctx.getPlantsAll().find(x=>normName(x.name)===normName(siderate));
    const st = String((p && (p.sowing_timing||p.sowing))||'').toLowerCase();
    const months = [];
    QUIZ_MONTHS_LOW.forEach((mm,i)=>{ if (st.includes(mm)) months.push(i+1); });
    if (!months.length) months.push(8);
    const year = yearOpt || Number(todayISO().slice(0,4));
    const minD = addDaysISO2(todayISO(), -7);
    let sow = sowOverride || (year + '-' + String(months[0]).padStart(2,'0') + '-20');
    if (!sowOverride && sow < minD){   // перекат на ближайший будущий слот окна посева
      let found = '';
      for (const y of [year, year+1]){
        for (const m of months){
          const d = y + '-' + String(m).padStart(2,'0') + '-20';
          if (d >= minD){ found = d; break; }
        }
        if (found) break;
      }
      if (found) sow = found;
    }
    const winterHardy = !!ref.winter_hardy;
    const mowDays = ref.mow_days || 45;
    const sowYear = Number(sow.slice(0,4));
    let mow = mowOverride || addDaysISO2(sow, mowDays);
    if (!mowOverride){
      if (winterHardy){
        const SBn = (typeof window.__sgSeasonBounds === 'function') ? window.__sgSeasonBounds(sowYear+1) : { startMonth:4 };
        const sm = Math.max(1, (SBn.startMonth||4) - 1);
        mow = addDaysISO2((sowYear+1) + '-' + String(sm).padStart(2,'0') + '-15', 7);
      } else if (region && region.frostFirst){
        const ff = frostToDate(region.frostFirst, sowYear);
        if (ff){ const lim = addDaysISO2(ff, -3); if (lim < mow) mow = lim; if (mow < sow) mow = addDaysISO2(sow, 20); }
      }
    }
    return { spacing, grams, sow, mow, winterHardy, area: Math.round(area*10)/10 };
  }
  function sidSowTaskName(o, s, info){ return 'Посеять сидерат: ' + s + ' на «' + o.name + '» (≈' + info.grams + ' г на ' + info.area + ' м²)'; }
  function sidMowTaskName(o, s, info){ return (info.winterHardy ? 'Скосить озимый сидерат: ' : 'Скосить сидерат: ') + s + ' на «' + o.name + '»' + (info.winterHardy ? ' и заделать в почву' : ' до цветения и оставить мульчой'); }

  function healMarks(o){   // факт-метки посева/укоса к датам задач Календаря
    const store = ctx.getStore();
    if (o.siderate && o.siderate.culture && o.siderate.sownAt){
      const year = Number(todayISO().slice(0,4));
      const info = sowInfo(ctx.getRegion(), o.siderate.culture, o, year, o.siderate.sownAt, o.siderate.mownAt||null);
      const kSow = info.sow + '|' + o.id + '|' + sidSowTaskName(o, o.siderate.culture, info);
      if (!store[kSow]) store[kSow] = { at: o.siderate.sownAt };
      if (o.siderate.mownAt){
        const kMow = info.mow + '|' + o.id + '|' + sidMowTaskName(o, o.siderate.culture, info);
        if (!store[kMow]) store[kMow] = { at: o.siderate.mownAt };
      }
    }
  }
  function migrateCultures(){   // грядки, куда сидерат попал «культурой» → конвертация с сохранением факта
    const sidNames = SIDERATES.map(normName);
    let moved = 0;
    (ctx.getScheme().objects||[]).forEach(o=>{
      if ((o.type==='bed' || o.type==='greenhouse') && o.culture && sidNames.includes(normName(o.culture))){
        const disp = (ctx.getPlantsAll().find(p=>normName(p.name)===normName(o.culture))||{}).name || o.culture;
        o.siderate = { culture: disp, sownAt: o.plantingDate || todayISO() };
        o.culture = null; o.phase = null; o.phase_history = null; o.planted_count = null;
        moved++;
      }
      if (o.type==='greenhouse'){
        (o.greenhouseBedCultures||[]).forEach((c,i)=>{
          if (c && sidNames.includes(normName(c))){
            o.greenhouseBedCultures[i] = null;
            if (!o.siderate) o.siderate = { culture: (ctx.getPlantsAll().find(p=>normName(p.name)===normName(c))||{}).name || c, sownAt: (o.greenhouseBedPlantingDates||[])[i] || todayISO() };
            moved++;
          }
        });
      }
    });
    return moved;
  }
  function assignSiderate(obj, culture){
    if (!obj) return false;
    if (obj.type === 'greenhouse'){
      if ((obj.greenhouseBedCultures||[]).some(Boolean)){ ctx.showToast('Сидерат на теплицу — после освобождения всех грядок'); return false; }
    } else if (obj.culture){
      if (!isBedFinished(obj)){ ctx.showToast('Грядка занята культурой «' + obj.culture + '»: сидерат сеют после уборки'); return false; }
      const year = Number(todayISO().slice(0,4));
      obj.history = Array.isArray(obj.history) ? obj.history : [];
      if (!obj.history.some(h=>h.year === year && h.culture === obj.culture)) obj.history.push({ year, culture: obj.culture });
      obj.culture = null; obj.phase = null; obj.phase_history = null;
      ctx.showToast('Культура списана в историю севооборота — грядка свободна под сидерат');
    }
    const disp = (ctx.getPlantsAll().find(p=>normName(p.name)===normName(culture))||{}).name || culture;
    obj.siderate = { culture: disp };
    return true;
  }
  function reconcileExclusion(obj){
    if (!obj || !obj.culture || !obj.siderate || !obj.siderate.culture) return;
    const sid = obj.siderate.culture;
    obj.siderate = null;
    ctx.showToast('Сидерат «' + sid + '» снят: грядка занята культурой «' + obj.culture + '»');
    sidRowSig = ''; injectRow(); decorateBadges();
    ctx.commit();
  }

  function sidHintHTML(obj){
    const m = new Date().getMonth();
    if (!(m>=6 && m<=9)) return '';
    if (obj.siderate && obj.siderate.culture) return '';
    if (!isBedFinished(obj)) return '';
    if (obj.siderateHintDismissed === m) return '';
    const recs = siderateRecsFor(obj.culture || null, m).slice(0,2);
    if (!recs.length) return '';
    const region = ctx.getRegion();
    const items = recs.map(s=>{
      const info = sowInfo(region, s, obj);
      return '<div class="comp-hint-item"><b>' + s + '</b> — сидерат: оздоравливает почву, глушит сорняки, даёт органику. Норма ≈' + info.grams + ' г на грядку (' + info.area + ' м²), посев до ' + fmtQuestDate(addDaysISO2(info.sow, 25)) + '.' +
        '<div class="comp-hint-actions"><button type="button" class="btn btn-olive" data-sid-assign="' + s + '">Назначить: ' + s + '</button><button type="button" class="btn" data-sid-how="1">Как сеять?</button></div>' +
        '<div class="comp-how hidden">1) Разрыхлите почву на 5 см и выровняйте.<br>2) Посейте рядками через ' + info.spacing + ' см или вразброс, норма ' + info.grams + ' г.<br>3) Заделайте граблями и прикатайте.<br>4) ' + (info.winterHardy ? 'Осенью не косите — оставьте под снег до весны.' : 'Скосите до цветения (≈' + fmtQuestDate(info.mow) + ') и оставьте мульчой.') + '</div></div>';
    }).join('');
    return '<div class="comp-hint"><div class="comp-hint-title"><svg class="ic-site" style="vertical-align:-3px"><use href="#' + sidIconId() + '"/></svg> Грядка свободна — засевайте сидератом</div>' + items +
      '<div class="comp-hint-later"><button type="button" class="nf-chip" data-sid-later="1">Позже</button></div></div>';
  }
  function siderateControls(obj){
    const cur = (obj.siderate && obj.siderate.culture) || '';
    const busy = (obj.type === 'greenhouse')
      ? (obj.greenhouseBedCultures||[]).some(Boolean)
      : (!!obj.culture && !isBedFinished(obj));
    const finishedCulture = (obj.type === 'bed') && obj.culture && isBedFinished(obj);
    const opts = [''].concat(SIDERATES).map(s=>{
      const conflict = s && !siderateSafeFor(obj.culture, s);
      const txt = s === '' ? '— без сидерата —' : (conflict ? s + ' — та же семья, что ' + obj.culture : s);
      return '<option value="' + s + '"' + (normName(cur)===normName(s) ? ' selected' : '') + ((conflict || busy) ? ' disabled' : '') + '>' + txt + '</option>';
    }).join('');
    const info = cur ? sowInfo(ctx.getRegion(), cur, obj, Number(todayISO().slice(0,4)), obj.siderate.sownAt||null, obj.siderate.mownAt||null) : null;
    const line = busy
      ? '<div class="an-kpi-sub">Грядка занята культурой «' + esc(obj.culture) + '» — сидерат можно сеять после уборки и списания культуры.</div>'
      : (finishedCulture
        ? '<div class="an-kpi-sub">Культура «' + esc(obj.culture) + '» завершена: при назначении сидерата она уйдёт в историю севооборота.</div>'
        : (info ? '<div class="an-kpi-sub">Посев ≈' + fmtQuestDate(info.sow) + ' (норма ' + info.grams + ' г); укос: ' + (info.winterHardy ? 'весной, после снеготаяния' : fmtQuestDate(info.mow) + ', до цветения') + '.</div>' : ''));
    const fact = cur
      ? (obj.siderate.sownAt
        ? '<div class="an-kpi-sub">Посев отмечен: ' + fmtQuestDate(obj.siderate.sownAt) + ' ✓' +
          (obj.siderate.mownAt
            ? ' · Укос отмечен: ' + fmtQuestDate(obj.siderate.mownAt) + ' ✓'
            : ' · <button type="button" class="btn" data-sid-mown="1" style="padding:6px 10px;font-size:12.5px">Укос — отметить факт</button>') +
          '</div>'
        : '<div class="an-kpi-sub"><button type="button" class="btn" data-sid-sown="1" style="padding:6px 10px;font-size:12.5px">Я посеял(а) — отметить факт</button> · задача в Календаре встанет на дату посева и будет отмечена, запись уйдёт в журнал объекта</div>')
      : '';
    return '<div style="margin:6px 0 2px"><b style="font:700 12px Manrope,sans-serif;color:var(--ink-soft);display:block;margin-bottom:4px"><svg class="ic-site" style="vertical-align:-3px"><use href="#' + sidIconId() + '"/></svg> Сидерат (зелёное удобрение):</b>' +
      '<select class="sid-select"' + (busy ? ' disabled' : '') + ' style="border:none;border-radius:10px;padding:8px 10px;font:600 13.5px Manrope,sans-serif;background:#fff;box-shadow:var(--shadow-s);color:var(--ink);min-width:200px' + (busy ? ';opacity:.55' : '') + '">' + opts + '</select>' + line + fact + '</div>';
  }
  function injectRow(){
    const box = document.getElementById('opExtra');
    if (!box) return;
    const obj = ctx.getSelectedObj();
    const sig = obj ? (obj.id + '|' + ((obj.siderate&&obj.siderate.culture)||'') + '|' + ((obj.siderate&&obj.siderate.sownAt)||'') + '|' + ((obj.siderate&&obj.siderate.mownAt)||'') + '|' + (obj.siderateHintDismissed==null?'':obj.siderateHintDismissed) + '|' + (obj.culture||'') + '|' + (obj.phase||'')) : '';
    const row0 = box.querySelector('#sidRow');
    if (sig === sidRowSig && row0) return;
    sidRowSig = sig;
    let row = row0;
    if (!obj || (obj.type !== 'bed' && obj.type !== 'greenhouse')){ if (row) row.remove(); return; }
    if (!row){ row = document.createElement('div'); row.id = 'sidRow'; box.appendChild(row); }
    row.innerHTML = sidHintHTML(obj) + siderateControls(obj);
    if (row.querySelector('.comp-hint')){
      try {
        const KEY = 'sg-sid-hint-seen';
        const seen = JSON.parse(localStorage.getItem(KEY) || '[]');
        if (!seen.includes(obj.id)){
          seen.push(obj.id); localStorage.setItem(KEY, JSON.stringify(seen.slice(-200)));
          ctx.trackGoal('siderate_hint_shown', { culture: obj.culture || 'free' });
          ctx.tsypaSay('Кстати: грядка «' + obj.name + '» свободна до весны — засеяли бы горчицей или фацелией: они полечат почву и не пустят сорняки. Норму посева я уже посчитала в настройках грядки!', 10000);
        }
      } catch(e2){}
    }
  }

  function addTasks(bd, objects, region){   // факт-задачи вне окна minD (3.45.1)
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
      if ((o.type !== 'bed' && o.type !== 'greenhouse') || !o.siderate || !o.siderate.culture) return;
      const s = o.siderate.culture;
      const info = sowInfo(region, s, o, year, o.siderate.sownAt||null, o.siderate.mownAt||null);
      push(info.sow, o.id, sidSowTaskName(o, s, info), 'planting', s, !!o.siderate.sownAt);
      push(info.mow, o.id, sidMowTaskName(o, s, info), 'care', s, !!o.siderate.mownAt);
    });
    return bd;
  }
  function ensureChip(){
    const bar = document.querySelector('#screen-plants-body .plants-type-filter');
    if (!bar || bar.querySelector('[data-sid-filter]')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'plants-type-btn';
    b.dataset.sidFilter = '1';
    b.innerHTML = '<svg class="ic-site"><use href="#' + sidIconId() + '"/></svg> Сидераты';
    bar.appendChild(b);
  }
  function siderateCardInfo(name){
    const avoid = SID_FAMILY_AVOID[familyOfSafe(name)] || null;
    const ref = plantingRef(ctx.getPlanting(), name) || {};
    const mow = ref.winter_hardy
      ? 'весной, после отрастания (озимый сидерат зимует под снегом)'
      : (ref.mow_days ? 'через ~' + ref.mow_days + ' дней, до цветения; оставьте мульчой или заделайте в почву'
                      : 'до цветения; оставьте мульчой или заделайте в почву');
    return { avoid, mow };
  }
  function sidModalInfoHTML(name){
    const i = siderateCardInfo(name);
    const p = ctx.getPlantsAll().find(x=>normName(x.name)===name);
    const ref = plantingRef(ctx.getPlanting(), name) || {};
    const sow = (p && (p.sowing_timing||p.sowing)) || '—';
    const norm = ref.norm_g_m2 ? ref.norm_g_m2 + ' г/м²' : '—';
    const desc = SID_DESC[name] || '';
    return '<div class="sid-modal-info">' +
      '<div class="sid-modal-head"><svg class="ic-site"><use href="#' + sidIconId() + '"/></svg><span>Сидерат — зелёное удобрение</span></div>' +
      (desc ? '<div style="font:500 12.5px/1.55 Manrope,sans-serif;color:var(--ink-soft-2);margin:0 0 8px">' + esc(desc) + '</div>' : '') +
      '<div class="sid-modal-row"><span class="sid-modal-label">Посев</span><span class="sid-modal-text">' + esc(sow) + '; норма высева ' + esc(norm) + '.</span></div>' +
      '<div class="sid-modal-row"><span class="sid-modal-label">Совместимость</span><span class="sid-modal-text">' +
        (i.avoid ? '⚠ Не сейте после: ' + esc(i.avoid) + ' — то же семейство.' : '✔ Универсальна: подходит после любых культур.') + '</span></div>' +
      '<div class="sid-modal-row"><span class="sid-modal-label">Время укоса</span><span class="sid-modal-text">' + esc(i.mow) + '.</span></div>' +
      '<div class="sid-modal-note">Сидерат не сажают как основную культуру: назначьте его на свободную грядку в настройках объекта — задачи посева и укоса появятся в Календаре.</div>' +
    '</div>';
  }
  function annotateCards(){
    const body = document.getElementById('screen-plants-body');
    if (!body) return;
    const sidNames = SIDERATES.map(normName);
    body.querySelectorAll('.plant-card').forEach(card=>{
      const nameEl = card.querySelector('.plant-name');
      const raw = ((nameEl||{}).textContent||'').trim();
      const name = raw.toLowerCase();
      if (!sidNames.includes(name)) return;
      card.dataset.sidCard = '1';
      card.querySelectorAll('.sid-details, .sid-modal-info').forEach(n=>n.remove());
      const pretty = raw.charAt(0).toUpperCase() + raw.slice(1);
      if (nameEl && raw !== pretty) nameEl.textContent = pretty;
      if (card.querySelector('.sid-benefit')) return;
      const d = document.createElement('div');
      d.className = 'sid-benefit comp-benefit';
      d.textContent = 'Сидерат: оздоравливает почву и глушит сорняки · сейте после уборки культуры';
      card.appendChild(d);
    });
  }

  /* --- 3.43.7: граница модалки + справка сидерата у CTA --- */
  function spModalRoot(btn){
    let root = null;
    for (let n = btn.parentElement; n && n !== document.body; n = n.parentElement){
      if (n.querySelector && n.querySelector('.plant-card')) break;
      root = n;
      if (n.matches && n.matches('.modal, .overlay, [role="dialog"], .plant-modal, #plantModal, .plant-detail')) break;
    }
    if (!root) root = btn.closest('.modal, .overlay, [role="dialog"], .plant-modal, .plant-detail') || btn.parentElement;
    return root;
  }
  function spHeadings(root){
    if (!root) return [];
    return Array.from(root.querySelectorAll('.plant-name, .plant-title, h1, h2, h3, h4'))
      .filter(el => !el.closest('.plant-card'));
  }
  function specialPlantKind(name){
    const n = normName(name);
    if (SIDERATES.map(normName).includes(n)) return 'sid';
    if ((ctx.getCompanions()||[]).includes(n)) return 'comp';
    return null;
  }
  function spScanKind(root){
    if (!root) return null;
    for (const el of spHeadings(root)){
      const k = specialPlantKind(el.textContent);
      if (k) return k;
    }
    return null;
  }
  function spScanSiderate(root){
    if (!root) return null;
    const sidNames = SIDERATES.map(normName);
    for (const el of spHeadings(root)){
      const t = normName(el.textContent);
      const m = sidNames.find(s=> t === s || t.indexOf(s) === 0);
      if (m) return m;
    }
    return null;
  }
  function spEachModalHostWithoutCta(fn){
    Array.from(document.querySelectorAll('.modal, .overlay, [role="dialog"], .plant-modal, .plant-detail')).forEach(h=>{
      if (h.classList.contains('hidden')) return;
      const r = h.getBoundingClientRect(); if (!r.width || !r.height) return;
      if (h.querySelector('.plant-card')) return;
      if (h.querySelector('.modal, .overlay, [role="dialog"], .plant-modal, .plant-detail')) return;
      if (Array.from(h.querySelectorAll('button')).some(b=>/добавить\s+на\s+схему/i.test(b.textContent||''))) return;
      fn(h);
    });
  }
  function injectSiderateModalInfo(){
    const roots = new Set();
    Array.from(document.querySelectorAll('button')).forEach(btn=>{
      if (!/добавить\s+на\s+схему/i.test(btn.textContent||'')) return;
      if (btn.closest('.plant-card')) return;
      const r = spModalRoot(btn);
      if (r) roots.add(r);
    });
    roots.forEach(root=>{
      const name = spScanSiderate(root);
      const existing = root.querySelector('.sid-modal-info');
      if (!name){ if (existing) existing.remove(); return; }
      const nameEl = spHeadings(root).find(el=> normName(el.textContent).indexOf(name) === 0);
      if (nameEl){
        const raw = (nameEl.textContent||'').trim();
        const pretty = name.charAt(0).toUpperCase() + name.slice(1);
        if (normName(raw) === name && raw !== pretty) nameEl.textContent = pretty;
      }
      if (!existing){
        const btn = Array.from(root.querySelectorAll('button')).find(b=>/добавить\s+на\s+схему/i.test(b.textContent||''));
        if (btn) btn.insertAdjacentHTML('beforebegin', sidModalInfoHTML(name));
        else root.insertAdjacentHTML('beforeend', sidModalInfoHTML(name));
      }
    });
    spEachModalHostWithoutCta(host=>{
      const name = spScanSiderate(host);
      const existing = host.querySelector('.sid-modal-info');
      if (!name){ if (existing) existing.remove(); return; }
      if (!existing) host.insertAdjacentHTML('beforeend', sidModalInfoHTML(name));
    });
  }
  function hideAssignCta(){
    const ctas = Array.from(document.querySelectorAll('button')).filter(b=>{
      if (!/добавить\s+на\s+схему/i.test(b.textContent||'')) return false;
      if (b.closest('.plant-card')) return false;
      return true;
    });
    ctas.forEach(btn=>{
      const row = btn.parentElement;
      if (row) Array.from(row.children).forEach(ch=>{
        if (ch.classList && ch.classList.contains('sp-assign-note')) ch.remove();
      });
      const root = spModalRoot(btn);
      const kind = spScanKind(root);
      if (!kind){
        if (btn.style.display) btn.style.display = '';
        if (root) root.querySelectorAll('.sp-assign-note').forEach(n=>n.remove());
        return;
      }
      btn.style.display = 'none';
      btn.setAttribute('aria-hidden', 'true');
      if (root && !root.querySelector('.sp-assign-note')){
        const note = document.createElement('div');
        note.className = 'sp-assign-note';
        note.textContent = SPECIAL_ASSIGN_NOTE[kind];
        root.appendChild(note);
      }
    });
    spEachModalHostWithoutCta(host=>{
      const kind = spScanKind(host);
      if (!kind){ host.querySelectorAll('.sp-assign-note').forEach(n=>n.remove()); return; }
      if (!host.querySelector('.sp-assign-note')){
        const note = document.createElement('div');
        note.className = 'sp-assign-note';
        note.textContent = SPECIAL_ASSIGN_NOTE[kind];
        host.appendChild(note);
      }
    });
  }

  function decorateBadges(){
    const box = document.getElementById('plotBox'); if (!box) return;
    box.querySelectorAll('.obj[data-id]').forEach(el=>{
      const o = ctx.getScheme().objects.find(x=>x.id===Number(el.dataset.id));
      const sid = o && o.siderate && o.siderate.culture && !o.siderate.mownAt;   // укос закрыл цикл
      const have = el.querySelector('.sid-obj-badge');
      if (!sid){ if (have) have.remove(); return; }
      if (have) return;
      const b = document.createElement('span');
      b.className = 'sid-obj-badge'; b.title = 'Сидерат: ' + sid;
      let icon = ''; try { icon = ctx.cropIconHTML(sid, 14); } catch(e){}
      b.innerHTML = icon || ('<svg class="ic-site"><use href="#' + sidIconId() + '"/></svg>');
      el.appendChild(b);
    });
  }

  function onClick(e){
    const sa = e.target.closest('[data-sid-assign]');
    if (sa){
      const obj = ctx.getSelectedObj(); if (!obj) return;
      if (!assignSiderate(obj, sa.dataset.sidAssign)) return;
      ctx.commit();
      ctx.trackGoal('siderate_assigned', { via:'hint', culture: sa.dataset.sidAssign });
      ctx.unlock();
      sidRowSig = ''; injectRow(); decorateBadges();
      ctx.refreshAnalytics();
      return;
    }
    const sw = e.target.closest('[data-sid-sown]');
    if (sw){
      const obj = ctx.getSelectedObj(); if (!obj || !obj.siderate || !obj.siderate.culture) return;
      const s = obj.siderate.culture;
      obj.siderate.sownAt = todayISO();
      ctx.prune(obj.id, 'Посеять сидерат:');
      const info = sowInfo(ctx.getRegion(), s, obj, Number(todayISO().slice(0,4)), obj.siderate.sownAt, obj.siderate.mownAt||null);
      const key = info.sow + '|' + obj.id + '|' + sidSowTaskName(obj, s, info);
      ctx.getStore()[key] = { at: todayISO() };
      ctx.commit();
      ctx.autoNote(key);
      ctx.gamify(1);
      ctx.trackGoal('siderate_sown_done', { via:'fact', culture: s });
      sidRowSig = ''; injectRow(); decorateBadges(); ctx.refreshCalendar();
      ctx.unlock();
      ctx.refreshAnalytics();
      ctx.showToast('Посев отмечен: задача в Календаре закрыта, запись в журнале объекта ✓');
      return;
    }
    const mw = e.target.closest('[data-sid-mown]');
    if (mw){
      const obj = ctx.getSelectedObj(); if (!obj || !obj.siderate || !obj.siderate.culture) return;
      const s = obj.siderate.culture;
      obj.siderate.mownAt = todayISO();
      ctx.prune(obj.id, 'Скосить');
      const info = sowInfo(ctx.getRegion(), s, obj, Number(todayISO().slice(0,4)), obj.siderate.sownAt||null, obj.siderate.mownAt);
      const key = info.mow + '|' + obj.id + '|' + sidMowTaskName(obj, s, info);
      ctx.getStore()[key] = { at: todayISO() };
      ctx.commit();
      ctx.autoNote(key);
      ctx.gamify(1);
      ctx.trackGoal('siderate_mow_done', { via:'fact', culture: s });
      sidRowSig = ''; injectRow(); decorateBadges(); ctx.refreshCalendar();
      ctx.unlock();
      ctx.refreshAnalytics();
      ctx.showToast('Укос отмечен: задача в Календаре закрыта, значок сидерата снят, запись в журнале ✓');
      return;
    }
    const sh = e.target.closest('[data-sid-how]');
    if (sh){ const item = sh.closest('.comp-hint-item'); const d = item && item.querySelector('.comp-how'); if (d) d.classList.toggle('hidden'); return; }
    const sl = e.target.closest('[data-sid-later]');
    if (sl){
      const obj = ctx.getSelectedObj(); if (!obj) return;
      obj.siderateHintDismissed = new Date().getMonth();
      ctx.commit();
      ctx.trackGoal('siderate_hint_deferred', { culture: obj.culture || 'free' });
      sidRowSig = ''; injectRow();
    }
  }
  function onChange(e){
    const sel = e.target.closest('.sid-select');
    if (!sel) return;
    const obj = ctx.getSelectedObj(); if (!obj) return;
    const v = sel.value || '';
    if (!v){ obj.siderate = null; }
    else if (!assignSiderate(obj, v)){ sidRowSig = ''; injectRow(); return; }
    ctx.commit();
    ctx.trackGoal('siderate_assigned', { via:'select', culture: v || 'none' });
    ctx.unlock();
    sidRowSig = ''; injectRow(); decorateBadges();
    ctx.refreshAnalytics();
  }

  function injectCss(){
    if (!document.getElementById('sg-sidobj-css')){
      const st = document.createElement('style'); st.id = 'sg-sidobj-css';
      st.textContent =
        '.sid-obj-badge{position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:50%;background:rgba(255,253,246,.95);box-shadow:0 1px 3px rgba(63,62,58,.28);display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:4}' +
        '.sid-obj-badge svg,.sid-obj-badge img{width:14px;height:14px}' +
        '.sid-details{margin-top:8px;font:600 11.5px/1.5 Manrope,sans-serif;color:var(--ink-soft-2)}';
      document.head.appendChild(st);
    }
    if (!document.getElementById('sg-sidmodal-css')){
      const st = document.createElement('style'); st.id = 'sg-sidmodal-css';
      st.textContent =
        '.plant-card .sid-benefit,.plant-card .comp-benefit{min-width:0;max-width:100%;overflow-wrap:anywhere}' +
        '.sid-modal-info{margin:12px 0;padding:12px 14px;background:#FBF7EA;border:1px solid rgba(138,155,110,.45);border-radius:12px;font:600 13px/1.5 Manrope,sans-serif;color:var(--ink-soft-2)}' +
        '.sid-modal-head{display:flex;align-items:center;gap:6px;font:700 14px Manrope,sans-serif;color:var(--olive-dark);margin-bottom:8px}' +
        '.sid-modal-head .ic-site{width:18px;height:18px}' +
        '.sid-modal-row{display:flex;gap:8px;margin:0 0 6px}' +
        '.sid-modal-label{flex:0 0 110px;font-weight:700;color:var(--ink-soft)}' +
        '.sid-modal-text{flex:1;min-width:0;overflow-wrap:anywhere}' +
        '.sid-modal-note{margin-top:6px;font:500 12px/1.5 Manrope,sans-serif;color:var(--ink-soft-2)}';
      document.head.appendChild(st);
    }
    const oldCss = document.getElementById('sg-spcta-css'); if (oldCss) oldCss.remove();
    const st2 = document.createElement('style'); st2.id = 'sg-spcta-css';
    st2.textContent = '.sp-assign-note{margin:10px 0 0;font:500 12px/1.5 Manrope,sans-serif;color:var(--ink-soft-2)}';
    document.head.appendChild(st2);
  }
  function init(){
    injectCss();
    annotateCards(); ensureChip(); injectRow(); decorateBadges();
    const box = document.getElementById('opExtra');
    if (box && window.MutationObserver){
      let raf = 0;
      new MutationObserver(()=>{ if (raf) return; raf = requestAnimationFrame(()=>{ raf = 0; injectRow(); }); }).observe(box, { childList:true, subtree:true });
    }
    const pbody = document.getElementById('screen-plants-body');
    if (pbody && window.MutationObserver){
      let raf2 = 0;
      new MutationObserver(()=>{ if (raf2) return; raf2 = requestAnimationFrame(()=>{ raf2 = 0; annotateCards(); ensureChip(); ctx.applyViewFilter(); }); }).observe(pbody, { childList:true, subtree:true });
    }
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    if (!window.__sidModalInfoInit){
      window.__sidModalInfoInit = true;
      let raf3 = 0;
      const schedule = ()=>{ if (raf3) return; raf3 = requestAnimationFrame(()=>{ raf3 = 0; injectSiderateModalInfo(); }); };
      if (window.MutationObserver) new MutationObserver(schedule).observe(document.body, { childList:true, subtree:true });
      document.addEventListener('click', (e)=>{
        if (e.target.closest('.plant-card')){ setTimeout(injectSiderateModalInfo, 60); setTimeout(injectSiderateModalInfo, 250); }
      });
    }
    if (!window.__spCtaInit){
      window.__spCtaInit = true;
      let raf4 = 0;
      const schedule2 = ()=>{ if (raf4) return; raf4 = requestAnimationFrame(()=>{ raf4 = 0; hideAssignCta(); }); };
      if (window.MutationObserver) new MutationObserver(schedule2).observe(document.body, { childList:true, subtree:true });
      document.addEventListener('click', (e)=>{
        if (e.target.closest('.plant-card')){ setTimeout(hideAssignCta, 60); setTimeout(hideAssignCta, 250); }
      });
    }
    injectSiderateModalInfo();
    hideAssignCta();
  }
  return { SIDERATES, sidIconId, isBedFinished, sowInfo, sidSowTaskName, sidMowTaskName, healMarks, migrateCultures,
           assignSiderate, reconcileExclusion, injectRow, ensureChip, annotateCards, addTasks, decorateBadges,
           modalInject: injectSiderateModalInfo, spModalRoot, spScanKind, spScanSiderate, hideAssignCta, init };
}