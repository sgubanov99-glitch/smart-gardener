// src/core/achievements.js — ДОСТИЖЕНИЯ: кастомные бейджи, контекст, разблокировка, попап, секция Аналитики
// (вынесено из main.js при дроблении, ревизия 3.54; поведение 3.17/3.18/3.35/3.33.2 сохранено 1:1)
// 3.74: бейдж «Цветовод» (клумба + 3 цветочные культуры); поля контекста flowerbedCount/flowerCultures —
//      цветочные культуры определяются по флагам plants.json (flower/decor/flower_tasks), культура-независимо
// 3.35: ACH_CUSTOM внешним реестром (gamification.js не трогаем); 3.39.1/3.43: week_sage/month_sage;
//      3.42: soil_keeper; 3.33.2: квест-бейдж «Первая неделя» в общей сетке; дедуп целей achGoalSent
import { ACHIEVEMENTS, checkAchievements, seasonProgress } from './gamification.js';
import { pairResult, familyOf } from './compatibility.js';
import { isRainExcused } from './weather.js';
import { fmtQuestDate } from './quest.js';
import { todayISO } from './dates.js';

export const ACH_CONGRATS = [
  'Ко-ко-ко! Вот это да! Достижение твоё — а я уже придумала, за что подарю следующее!',
  'Ура! Получилось! Хлопаю крыльями от восторга!',
  'Здорово! Участок в надёжных руках — и коллекция наград растёт!',
  'Куд-куд-ах! Настоящий праздник садовода! Горжусь тобой!',
  'Ого! Ещё один значок в коллекцию! Так держать — впереди самое интересное!'
];
const ACH_CUSTOM = [
  { id:'region_agronom',  title:'Региональный агроном', desc:'Выберите свой регион и посадите культуру из регионального списка', sticker:'assets/ach-region-agronom.png',  icon:'si-map',
    check:(ctx)=> !!ctx.regionId && ctx.plantedRegional },
  { id:'north_character', title:'Северный характер',    desc:'Запишите 5 кг и более фактического урожая в СЗ, Урале или Сибири',   sticker:'assets/ach-north-character.png', icon:'si-cold',
    check:(ctx)=> ctx.northActKg >= 5 },
  { id:'season_clean',    title:'Сезон без пропусков',  desc:'Закройте все задачи завершившегося сезона без просрочек',            sticker:'assets/ach-season-clean.png',    icon:'si-calendar',
    check:(ctx)=> !!ctx.seasonClean },
  { id:'good_neighbor',   title:'Добрый сосед',         desc:'Разместите рядом 3 и более пар культур с хорошей совместимостью',    sticker:'assets/ach-good-neighbor.png',     icon:'si-compatibility',
    check:(ctx)=> ctx.goodPairs >= 3 },
  { id:'week_sage',       title:'Знаток недели',        desc:'Ответьте верно на 7 вопросов Цыпы подряд (серия дней)',              sticker:'assets/ach-sage.png',               icon:'si-companion',
    check:(ctx)=> ctx.quizBest >= 7 },
  { id:'soil_keeper',     title:'Хранитель почвы',      desc:'Засейте сидератами 3 и более грядки после сбора урожая',             sticker:'assets/ach-soil-keeper.png',        icon:'si-leaf',
    check:(ctx)=> ctx.sideratesSown >= 3 },
  { id:'month_sage',      title:'Знаток месяца',        desc:'Ответьте верно на 30 вопросов Цыпы подряд (серия дней)',             sticker:'assets/ach-month-sage.png',         icon:'si-companion',
    check:(ctx)=> ctx.quizBest >= 30 },
  { id:'florist',         title:'Цветовод',             desc:'Создайте клумбу и посадите 3 и более цветочных культур',             sticker:'assets/ach-florist.png',            icon:'si-flowerbed',
    check:(ctx)=> ctx.flowerbedCount >= 1 && ctx.flowerCultures >= 3 },   // 3.74
  { id:'continuous_bloom', title:'Непрерывное цветение', desc:'Подберите культуры клумб так, чтобы цветение шло без пауз с апреля по октябрь', sticker:'assets/ach-continuous-bloom.png', icon:'si-bloom',
    check:(ctx)=> !!ctx.continuousBloom },   // 3.76
  { id:'bulb_master', title:'Мастер луковичных', desc:'Посадите на клумбах 3 и более различных луковичных культуры (тюльпан, нарцисс, гладиолус, георгин)', sticker:'assets/ach-bulb-master.png', icon:'si-planting',
    check:(ctx)=> ctx.bulbCultures >= 3 }   // 3.76
];
function normName(s){ return String(s||'').trim().toLowerCase(); }
function isFlowerPlant(p){ return !!(p && (p.flower || p.decor || (p.flower_tasks && typeof p.flower_tasks === 'object'))); }   // 3.74: флаги plants.json

export function createAchievements(ctx){
  // ctx: { getScheme, getCompat, getPlantsAll, fullCalendar, ensureProgress, lsGet,
  //        getQuizBest, getQuestData, trackGoal, vibrate, refreshAnalytics }
  const achQueue = [];
  const achGoalSent = new Set();   // дедуп achievement_unlock на сессию
  let achPopupBusy = false;

  function countGoodPairs(){
    let n = 0;
    const scheme = ctx.getScheme();
    const beds = (scheme.objects||[]).filter(o=>o.type==='bed' && o.culture);
    for(let i=0;i<beds.length;i++) for(let j=i+1;j<beds.length;j++){
      const dx = Math.max(0, Math.max(beds[i].x,beds[j].x) - Math.min(beds[i].x+beds[i].w, beds[j].x+beds[j].w));
      const dy = Math.max(0, Math.max(beds[i].y,beds[j].y) - Math.min(beds[i].y+beds[i].l, beds[j].y+beds[j].l));
      if (Math.sqrt(dx*dx+dy*dy) <= 1.5 && pairResult(ctx.getCompat(), beds[i].culture, beds[j].culture) === 'good') n++;
    }
    (scheme.objects||[]).forEach(o=>{
      if (o.type==='bed' && o.culture && o.companion && pairResult(ctx.getCompat(), o.companion, o.culture)==='good') n++;
      if (o.type==='greenhouse'){
        (o.greenhouseBedCultures||[]).forEach((c,i)=>{
          const comp=(o.greenhouseBedCompanions||[])[i];
          if (c && comp && pairResult(ctx.getCompat(), comp, c)==='good') n++;
        });
      }
    });
    return n;
  }
  function seasonCleanNow(){
    try {
      const SB = (typeof window.__sgSeasonBounds === 'function') ? window.__sgSeasonBounds(new Date().getFullYear()) : null;
      if (!SB) return false;
      const today = todayISO();
      const scheme = ctx.getScheme();
      if (today < SB.end || !(scheme.objects||[]).length) return false;
      const bd = ctx.fullCalendar() || {};
      const store = scheme.completedTasks || {};
      for (const d of Object.keys(bd)){
        if (d < SB.start || d > SB.end) continue;
        for (const t of bd[d]){
          const k = t.date+'|'+t.bed_id+'|'+t.name;
          if (!store[k] && !isRainExcused(scheme, t, t.date)) return false;
        }
      }
      return true;
    } catch(e){ return false; }
  }
  function ctxSnapshot(){   // единый снимок для базовых и кастомных бейджей
    const scheme = ctx.getScheme();
    const today = todayISO();
    const byDay = ctx.fullCalendar() || {};
    const sp = seasonProgress(byDay, scheme.completedTasks || {}, today);
    const pr = ctx.ensureProgress(scheme);
    const cultured = scheme.objects.filter(o => o.culture);
    const families = new Set(cultured.map(o => familyOf(ctx.getCompat(), o.culture)).filter(Boolean));
    const notes = scheme.objects.reduce((m,o)=> m + ((o.notes||[]).length), 0);
    const hasHarvest = scheme.objects.some(o => o.actual_yield_kg != null || (o.greenhouseBedYields||[]).some(v => v != null));
    return {
      today, seasonPct: sp.pct, month: new Date().getMonth()+1,
      culturedObjects: cultured.length, totalObjects: scheme.objects.length,
      notesCount: notes, hasHarvest, streakBest: pr.streak.best, metCount: pr.daily.metCount || 0,
      counters: pr.counters, challengesMet: pr.challengesMet || 0,
      tutorialSeen: ctx.lsGet('sg-tutorial-seen') === '1', demoSeen: ctx.lsGet('sg-demo-seen') === '1',
      familiesCount: families.size,
      regionId: scheme.regionId || null,
      plantedRegional: (scheme.objects||[]).some(o=>{
        if (!o.culture || !scheme.regionId) return false;
        const p = ctx.getPlantsAll().find(x=>normName(x.name)===normName(o.culture));
        return !!(p && Array.isArray(p.regions) && p.regions.includes(scheme.regionId));
      }),
      northActKg: (['nw','ural','sib'].includes(scheme.regionId||''))
        ? (scheme.objects||[]).reduce((s,o)=> s + (Number(o.actual_yield_kg)||0) + (o.greenhouseBedYields||[]).reduce((q,v)=>q+(Number(v)||0),0), 0)
        : 0,
      goodPairs: countGoodPairs(),
      seasonClean: seasonCleanNow(),
      quizBest: (ctx.getQuizBest() || 0),
      sideratesSown: (scheme.objects||[]).filter(o=> o.siderate && o.siderate.culture &&
        (!!o.siderate.sownAt || Object.keys(scheme.completedTasks||{}).some(k=>{ const p=k.split('|'); return p[1]===String(o.id) && p.slice(2).join('|').startsWith('Посеять сидерат'); }))
      ).length,
      flowerbedCount: (scheme.objects||[]).filter(o=>o.type==='flowerbed').length,   // 3.74
      flowerCultures: new Set((scheme.objects||[]).filter(o=>o.culture && ['flowerbed','bed','bush'].includes(o.type))
        .map(o=>normName(o.culture))
        .filter(c=> isFlowerPlant(ctx.getPlantsAll().find(x=>normName(x.name)===c)))
      ).size,   // 3.74: уникальные посаженные цветочные культуры
      continuousBloom: (()=>{   // 3.76: месяцы 4–10 закрыты окнами bloom посаженных цветочных культур
        const cov = new Set();
        (scheme.objects||[]).forEach(o=>{
          if (o.type !== 'flowerbed' || !o.culture) return;
          const p = ctx.getPlantsAll().find(x=>normName(x.name)===normName(o.culture));
          const b = p && p.flower_tasks && Array.isArray(p.flower_tasks.bloom) ? p.flower_tasks.bloom : null;
          if (b) for (let m = b[0]; m <= b[1]; m++) cov.add(m);
        });
        for (let m = 4; m <= 10; m++) if (!cov.has(m)) return false;
        return cov.size > 0;
      })(),
      bulbCultures: new Set((scheme.objects||[]).filter(o=>o.type==='flowerbed'&&o.culture)
        .map(o=>normName(o.culture))
        .filter(c=>{ const p = ctx.getPlantsAll().find(x=>normName(x.name)===c); return !!(p && p.flower_tasks && p.flower_tasks.bulb_plant_month); })
      ).size   // 3.76: различные луковичные на клумбах
    };
  }
  function showPopup(a){
    const ov = document.getElementById('achOverlay');
    if (!ov) { ctx.trackGoal('achievement_shown_fallback', { id: a.id }); return; }
    const img = ov.querySelector('#achImg');
    const ico = ov.querySelector('#achIconFallback');
    if (img){
      img.style.display = '';
      if (ico) ico.style.display = 'none';
      img.onerror = ()=>{ img.style.display = 'none'; if (ico) ico.style.display = 'flex'; };
      img.src = a.sticker;
    }
    ov.querySelector('#achTitle').textContent = a.title;
    ov.querySelector('#achDesc').textContent = a.desc;
    ov.querySelector('#achCongrats').textContent = ACH_CONGRATS[Math.floor(Math.random()*ACH_CONGRATS.length)];
    ov.classList.remove('hidden');
    achPopupBusy = true;
  }
  function closePopup(){
    const ov = document.getElementById('achOverlay');
    if (ov) ov.classList.add('hidden');
    achPopupBusy = false;
    const next = achQueue.shift();
    if (next) { setTimeout(()=>showPopup(next), 250); return; }
    ctx.refreshAnalytics();
  }
  function bindPopup(){
    const ov = document.getElementById('achOverlay');
    if (!ov) return;
    ov.querySelector('#achClose').addEventListener('click', closePopup);
    ov.addEventListener('pointerdown', (e)=>{ if (e.target === ov) closePopup(); });
  }
  function maybeUnlock(){
    const scheme = ctx.getScheme();
    const pr = ctx.ensureProgress(scheme);
    const unlocked = checkAchievements(pr, ctxSnapshot());
    unlocked.forEach(a => { if (!achGoalSent.has(a.id)){ achGoalSent.add(a.id); ctx.trackGoal('achievement_unlock', { id: a.id }); } });
    const snap = ctxSnapshot();
    ACH_CUSTOM.forEach(a=>{
      if (pr.achievements[a.id]) return;
      let ok = false; try { ok = !!a.check(snap, pr); } catch(e){ ok = false; }
      if (ok){
        pr.achievements[a.id] = todayISO();
        unlocked.push(a);
        if (!achGoalSent.has(a.id)){ achGoalSent.add(a.id); ctx.trackGoal('achievement_unlock', { id: a.id }); }
      }
    });
    if (!unlocked.length) return;
    unlocked.forEach(a => achQueue.push(a));
    ctx.vibrate([15,40,15]);
    if (window.__tsypa && window.__tsypa.celebrate) window.__tsypa.celebrate();
    if (!achPopupBusy){ const a = achQueue.shift(); if (a) showPopup(a); }
  }
  function appendSection(){
    const body = document.getElementById('screen-analytics-body');
    if (!body) return;
    const old = body.querySelector('#achSection'); if (old) old.remove();
    const pr = ctx.ensureProgress(ctx.getScheme());
    const ALL_ACH = ACHIEVEMENTS.concat(ACH_CUSTOM);
    let cards = ALL_ACH.map(a=>{
      const date = pr.achievements[a.id];
      const unlocked = !!date;
      const d = unlocked ? date.split('-') : null;
      return '<div class="ach-badge' + (unlocked ? '' : ' ach-locked') + '">' +
        '<img class="ach-img" src="' + a.sticker + '" alt="" onerror="this.classList.add(\'ach-missing\')" />' +
        '<span class="ach-icon-fallback"><svg class="ic-site" style="width:48px;height:48px"><use href="#' + a.icon + '"/></svg></span>' +
        '<span class="ach-title">' + a.title + '</span>' +
        (unlocked ? '<span class="ach-date">открыто ' + d[2] + '.' + d[1] + '.' + d[0] + '</span>'
                  : '<span class="ach-desc">' + a.desc + '</span>') +
        '</div>';
    }).join('');
    const qd = ctx.getQuestData();
    const questDone = !!(qd.celebrated && qd.celebratedAt);
    cards += '<div class="ach-badge' + (questDone ? '' : ' ach-locked') + '">' +
      '<img class="ach-img" src="assets/ach-first-week.png" alt="" onerror="this.classList.add(\'ach-missing\')" />' +
      '<span class="ach-icon-fallback"><svg class="ic-site" style="width:48px;height:48px"><use href="#si-calendar"/></svg></span>' +
      '<span class="ach-title">Первая неделя</span>' +
      (questDone ? '<span class="ach-date">открыто ' + fmtQuestDate(qd.celebratedAt) + '</span>'
                 : '<span class="ach-desc">Пройдите все 7 шагов квеста «Первая неделя» в Обзоре</span>') +
      '</div>';
    body.insertAdjacentHTML('beforeend',
      '<div class="an-section" id="achSection"><h3><svg class="ic-site"><use href="#si-basket"/></svg> Достижения</h3><div class="ach-grid">' + cards + '</div></div>');
  }
  return { ACH_CUSTOM, ctxSnapshot, countGoodPairs, seasonCleanNow, maybeUnlock, appendSection, bindPopup, closePopup };
}