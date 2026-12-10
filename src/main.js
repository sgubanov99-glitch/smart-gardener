// src/main.js — точка входа (ревизия 3.79.4)
// 3.84.30-42: мобильная шапка: титул в одну строку + подстрочник «версия · сезон» с сезонной точкой и лёгким сезонным тоном фона
// 3.84.8-29: мобильные правки ПОЭТАПНО (десктоп не трогает): инлайн-оверрайды с сохранением/восстановлением оригиналов
// 3.84.1-7: быстрый селектор региона на панели «Схема» (рядом с 3D и Настройками)
// 3.79.4: заголовок колонки «Посаженные цветы и декор» получает знак si-flower: use ищется подъёмом от
//      titleEl до 3 уровней с защитой «в скоупе нет кнопок строк» (titleEl — текстовый лист, svg лежит в обёртке)
// 3.79.3: KPI-плитка цветов клонируется целиком (предок лейбла с числовым листом), дубль лейбла устранён
// 3.79.2: столбец цветов = структурный клон столбца «Посаженные культуры» (стиль 1:1, строки-клоны с подменой)
// 3.79: ОБЗОР: столбец «Посаженные цветы и декор» (культура · клумба, окно цветения / «цветёт сейчас»)
//      и KPI-клон «N цветов и декора» рядом со счётчиком культур; кнопки «На схему» выделяют клумбу
// 3.78: чипы компаньонов/сидератов (data-comp-filter/data-sid-filter из модулей) переключают
//      внутренний фильтр так же, как кнопки типов; читаем .active ДО toggle-делегата в main,
//      чтобы повторный клик по активному чипу сбрасывал фильтр в «Все»
// 3.77: аналитический блок «Цветник»: KPI клумб, полоса непрерывности IV–X, подсказка по пробелам, статусы клумб,
//      исполненность ухода; строка непрерывности в панели клумбы; демо-кадр в пузыре Цыпы
// 3.74: Цветы/декор: данные с flower_tasks, core/flowerTasks.js в buildCalendarW,
//      категории каталога, группы Советчика, бейдж «Цветовод», гард добавления в клумбу
// 3.73: Топ-3 сорта по региону в примечании карточки культуры — core/varieties.js + data/varieties.json;
//      стартовый набор: 10 овощных культур × 3–4 сорта × региональные предпочтения; цели variety_note_shown / variety_added
// 3.72: ГИГИЕНА: setGbModerator-обёртка восстановлена (?mod=1); даты из core/dates.js; удалены мёртвые импорты
//      (phaseMachine/compatibility/weather/regions/gamification/shareSheet) и мёртвые объявления (achGoalSent,
//      onboardingSkip/Tracked, hapticsWanted-обёртка); ветка дробления закрыта: main.js — композиционный корень
// 3.71: самопроверка __sgSelfTest → core/selftest.js (installSelfTest с агрегатором getRefs)
// 3.70: PWA-обвязка → core/pwaUi.js; 3.69: демо-подсказки/авто-Цыпа → core/tsypaUi.js; 3.68: undo/redo UI → core/undoUi.js
// 3.67: навигация → core/navUi.js; 3.66: кнопки шапки → core/persistenceUi.js; 3.65: вибро/поощрения → core/feedback.js
// 3.64: мобильный каркас → ui/mobileShell.js; 3.63: авто-заметки → core/autoNotes.js; 3.62: история/оверлеи → ui/historyUi.js
// 3.61: настройки схемы → ui/settingsUi.js; 3.60: открытка → ui/shareCardPreview.js; 3.59: регион-UI → core/regionUi.js
// 3.58: онбординг → core/onboarding.js; 3.57: согласие v1.1/метрики → core/gbPrivacy.js; 3.56: Советчик → core/advisor.js
// 3.55: карточки Обзора → core/overviewCards.js; 3.54: достижения → core/achievements.js
// 3.53: консолидация; модули quest/briefing (3.45), notesFeed/shareSheet (3.46), quiz (3.48), seasonEvents/winterTasks/dates (3.49),
//      companions (3.50), siderates (3.51); согласие Политики v1.1 (3.52); факт-окна/значки/миграции (3.43.2–3.45.1)
import { createScheme, nextUniqueName } from './domain/scheme.js';
import { buildCalendar as buildCalendarBase, generateTasks } from './core/calendar.js';
import { PHASE_META } from './core/phaseMachine.js';                        // 3.72: в main нужна только метка фазы для Обзора
import { loadCompatibility } from './core/compatibility.js';                // 3.72: familyOf/pairResult живут в модуле достижений
import { loadPlants } from './domain/plant.js';
import { StorageService } from './storage/storage.js';
import { createBot } from './bot/bot.js';
import { SchemeView } from './ui/schemeView.js';
import { createCalendarView } from './ui/calendarView.js';
import { createPlantsView } from './ui/plantsView.js';
import { createChatView } from './ui/chatView.js';
import { createHomeView } from './ui/homeView.js';
import { createIsoView } from './ui/isoView.js';
import { createAnalyticsView } from './ui/analyticsView.js';
import { createTsypa } from './ui/tsypa.js';
import { createTutorialView } from './ui/tutorialView.js';
import { createGuestbookView } from './ui/guestbookView.js';
import { exportPosterPNG } from './core/exportPoster.js';
import { exportPrint } from './core/exportPrint.js';
import { exportShareCardPNG } from './core/shareCard.js';
import { createHistory } from './core/history.js';
import { createReminders } from './core/reminders.js';
import { WEATHER_MODES } from './core/weather.js';                          // 3.72: isRainExcused живёт в модуле достижений
import { APP_VERSION } from './core/changelog.js';
import { swapEmojiInTextNodes } from './ui/icons.js';
import { cropIconHTML } from './ui/ux.js';
import { plantingRef } from './core/planting.js';
import { ensureArtCache } from './core/artCache.js';
import { regionList, regionOf, seasonBounds } from './core/regions.js';     // 3.72: остальное — в regionUi/advisor
import { ensureProgress, dailyGoalState, ACHIEVEMENTS, checkAchievements } from './core/gamification.js';   // 3.72: остальное — в overviewCards/achievements
import { todayISO, addDaysISO2, daysBetweenISO } from './core/dates.js';    // 3.72: общие утилиты дат
import { createQuest, fmtQuestDate } from './core/quest.js';
import { createBriefing } from './core/briefing.js';
import { createQuiz } from './core/quiz.js';
import { createNotesFeed } from './core/notesFeed.js';
import { createSeasonEvents } from './core/seasonEvents.js';
import { addWinterTasks } from './core/winterTasks.js';
import { addFlowerTasks } from './core/flowerTasks.js';   // 3.74: задачи цветов/декор-кустарников
import { createFlowerStats } from './core/flowerStats.js';   // 3.77: аналитический блок «Цветник»
import { createCompanions, COMPANIONS } from './core/companions.js';
import { createSiderates, SIDERATES } from './core/siderates.js';
import { createAchievements, ACH_CONGRATS } from './core/achievements.js';
import { createOverviewCards } from './core/overviewCards.js';
import { createAdvisor } from './core/advisor.js';
import { createGbPrivacy, GB_POLICY_VERSION } from './core/gbPrivacy.js';
import { createOnboarding } from './core/onboarding.js';
import { createRegionUi } from './core/regionUi.js';
import { createShareCardPreview } from './ui/shareCardPreview.js';
import { createSettingsUi } from './ui/settingsUi.js';
import { createHistoryUi } from './ui/historyUi.js';
import { createAutoNotes } from './core/autoNotes.js';
import { createMobileShell } from './ui/mobileShell.js';
import { createFeedback } from './core/feedback.js';
import { createPersistenceUi } from './core/persistenceUi.js';
import { createNavUi } from './core/navUi.js';
import { createUndoUi } from './core/undoUi.js';
import { createTsypaUi } from './core/tsypaUi.js';
import { createPwaUi } from './core/pwaUi.js';
import { createVarieties } from './core/varieties.js';   // 3.73: топ-3 сорта по региону — модуль
import { installSelfTest } from './core/selftest.js';
/* --- утилиты --- */
function deepTrim(v){
  if (typeof v === 'string') return v.trim();
  if (Array.isArray(v)) return v.map(deepTrim);
  if (v && typeof v === 'object') { const r = {}; for (const [k, val] of Object.entries(v)) r[k.trim()] = deepTrim(val); return r; }
  return v;
}
function on(id, fn, ev){
  const el = document.getElementById(id);
  if (el) el.addEventListener(ev || 'click', fn); else console.warn('main.js: нет элемента #' + id);
  return el;
}
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
function showToast(msg){
  const t = document.getElementById('toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._tm); t._tm = setTimeout(()=>t.classList.remove('show'), 2400);
}
/* --- 3.22: цели Метрики --- */
const METRIKA_ID = 111974153;
let metricsDebugOn = null;
function metricsDebug(){
  if (metricsDebugOn !== null) return metricsDebugOn;
  let v = false;
  try { v = localStorage.getItem('sg-debug-metrics') === '1'; } catch(e){}
  try { v = v || new URL(location.href).searchParams.get('debug') === '1'; } catch(e){}
  metricsDebugOn = v; return v;
}
function trackGoal(name, params){
  try { if (window.ym) window.ym(METRIKA_ID, 'reachGoal', name, params || {}); } catch(e){}
  if (metricsDebug()) console.info('[metric]', name, params || '');
}
function trackStreak7(pr, today){
  if (pr.streak.count !== 7) return;
  try { if (localStorage.getItem('sg-metric-streak7') === today) return; localStorage.setItem('sg-metric-streak7', today); } catch(e){}
  trackGoal('streak_7', { best: pr.streak.best });
}
/* --- 3.23: просмотры экранов --- */
const SCREEN_TITLES = { 'screen-scheme':'Схема', 'screen-plants':'Растения', 'screen-calendar':'Календарь', 'screen-chat':'Чат', 'screen-stats':'Статистика' };
function trackScreen(id){
  const url = location.pathname + '?screen=' + String(id).replace('screen-','');
  try { if (window.ym) window.ym(METRIKA_ID, 'hit', url, { title: 'Умный садовод — ' + (SCREEN_TITLES[id] || '') }); } catch(e){}
  if (metricsDebug()) console.info('[metric] hit', url);
}
function resetMobileZoom(){
  try {
    const vv = window.visualViewport; if (vv && vv.scale <= 1.01) return;
    const m = document.querySelector('meta[name="viewport"]'); if (!m) return;
    const old = m.getAttribute('content') || '';
    if (/maximum-scale=1(\D|$)/.test(old)) return;
    m.setAttribute('content', old + ', maximum-scale=1');
    setTimeout(()=>{ m.setAttribute('content', old); }, 150);
  } catch(e){}
}
function resetViewOffset(){ try { if (window.scrollX !== 0) window.scrollTo(0, window.scrollY); resetMobileZoom(); } catch(e){} }
function isFormEl(el){ if (!el || !el.tagName) return false; const t = el.tagName.toLowerCase(); return t==='input'||t==='textarea'||t==='select'; }
document.addEventListener('focusout', (e)=>{ if (!isFormEl(e.target)) return; setTimeout(()=>{ if (!isFormEl(document.activeElement)) resetMobileZoom(); }, 250); });
document.addEventListener('change', (e)=>{ if (!isFormEl(e.target)) return; setTimeout(resetMobileZoom, 300); });
if (window.visualViewport) window.visualViewport.addEventListener('resize', ()=>{ if (!isFormEl(document.activeElement)) resetMobileZoom(); });
function recalcNextId(){ scheme.nextId = scheme.objects.reduce((m,o)=>Math.max(m, o.id||0), 0) + 1; }
/* --- ПК-режим / мобильная версия --- */
const mobileModeToggle = document.getElementById('mobileModeToggle');
function isTouch(){ return (navigator.maxTouchPoints || 0) > 0; }
function mobileModeWanted(){ try { return localStorage.getItem('sg-mobile-mode') !== '0'; } catch(e){ return true; } }
function applyMobileMode(){
  const wantMobile = mobileModeWanted();
  if (!wantMobile && isTouch()) {
    document.documentElement.classList.add('fd');
    const m = document.querySelector('meta[name="viewport"]');
    if (m) m.setAttribute('content', 'width=1024, user-scalable=yes');
  }
  if (mobileModeToggle) mobileModeToggle.checked = wantMobile;
  if (wantMobile && isTouch() && window.matchMedia && !window.matchMedia('(max-width:900px)').matches) {
    setTimeout(()=>showToast('Отключите «Версию для ПК» в меню браузера (⋮) один раз'), 1200);
  }
}
if (mobileModeToggle) mobileModeToggle.addEventListener('change', ()=>{ try { localStorage.setItem('sg-mobile-mode', mobileModeToggle.checked ? '1' : '0'); } catch(e){} location.reload(); });
on('fdExit', function(){ try { localStorage.setItem('sg-mobile-mode','1'); } catch(e){} location.reload(); });
applyMobileMode();
/* --- домен и данные --- */
const scheme = createScheme();
scheme.completedTasks = scheme.completedTasks || {};
ensureProgress(scheme);
const plants = deepTrim(await loadPlants());
try {
  const rawRes = await fetch('data/plants.json', { cache: 'no-store' });
  if (rawRes.ok){
    const raw = await rawRes.json();
    const srcByName = new Map((raw.plants || []).map(p => [String(p.name || '').trim().toLowerCase(), p]));
    let tagged = 0;
    plants.forEach(p => {
      const src = srcByName.get(String(p.name || '').trim().toLowerCase());
      if (src && Array.isArray(src.regions)){ p.regions = src.regions.map(x => String(x).trim()); tagged++; }
      if (src){   // 3.76.1: цветочные флаги переживают нормализацию loadPlants
        if (src.flower !== undefined) p.flower = !!src.flower;
        if (src.decor !== undefined) p.decor = !!src.decor;
        if (src.flower_tasks && typeof src.flower_tasks === 'object') p.flower_tasks = src.flower_tasks;
      }
    });
    console.info('[region] regions восстановлены из plants.json:', tagged, 'культур');
  }
} catch(e){ console.warn('regions re-attach:', e); }
const compat = await loadCompatibility();
let compatRulesRaw = [];
try {
  const crres = await fetch('data/compatibility.json', { cache: 'no-store' });
  if (crres.ok){ const cj = await crres.json(); compatRulesRaw = Array.isArray(cj.rules) ? cj.rules : []; }
} catch(e){ console.warn('compatibility.json rules re-attach:', e); }
let phases = {};
try { const res = await fetch('data/phases.json'); if (res.ok) phases = deepTrim(await res.json()); } catch(e){ console.warn('phases.json не загрузился', e); }
let planting = {};
try { const pres = await fetch('data/planting.json'); if (pres.ok) planting = deepTrim(await pres.json()); } catch(e){ console.warn('planting.json не загрузился', e); }
if (!planting || !Object.keys(planting).length) console.warn('main.js: planting.json пуст или не загружен — расчёт урожая будет недоступен');
setTimeout(()=>{ if (!planting || !Object.keys(planting).length) showToast('Внимание: справочник схем посадки не загружен — оценка урожая недоступна'); }, 1500);
let tutorialSlides = [];
try { const tres = await fetch('data/tutorial.json'); if (tres.ok) tutorialSlides = await tres.json(); } catch(e){ console.warn('tutorial.json не загрузился', e); }
let regionsData = null;
try { const rres = await fetch('data/regions.json'); if (rres.ok) regionsData = deepTrim(await rres.json()); } catch(e){ console.warn('regions.json не загрузился', e); }
const REGIONS_CANON = [
  { id:'base',  name:'Средняя полоса (Подмосковье)', city:'Москва',          lat:55.75, lon:37.62, frostLast:'05-15', frostFirst:'09-25', growthCoef:1.0,  startMonth:4, endMonth:10, tip:'Базовый климат средней полосы.' },
  { id:'nw',    name:'Северо-Запад',                 city:'Санкт-Петербург', lat:59.94, lon:30.31, frostLast:'06-05', frostFirst:'09-15', growthCoef:1.1,  startMonth:5, endMonth:9,  tip:'Прохладное лето, короткая весна.' },
  { id:'ural',  name:'Урал',                         city:'Екатеринбург',    lat:56.84, lon:60.65, frostLast:'06-10', frostFirst:'09-10', growthCoef:1.15, startMonth:5, endMonth:9,  tip:'Поздние заморозки, рискованное земледелие.' },
  { id:'sib',   name:'Сибирь',                       city:'Новосибирск',     lat:55.03, lon:82.92, frostLast:'06-15', frostFirst:'09-05', growthCoef:1.2,  startMonth:5, endMonth:9,  tip:'Короткое лето, сейте под укрытия.' },
  { id:'south', name:'Юг',                           city:'Краснодар',       lat:45.04, lon:38.98, frostLast:'04-15', frostFirst:'10-15', growthCoef:0.9,  startMonth:3, endMonth:11, tip:'Длинный тёплый сезон, возможен второй оборот.' }
];
function normalizeRegionsData(rd){
  const merge = (arr)=>{
    const byId = new Map((arr||[]).filter(r=>r&&r.id).map(r=>[r.id, r]));
    REGIONS_CANON.forEach(r=> byId.set(r.id, Object.assign({}, r, byId.get(r.id)||{})));
    return REGIONS_CANON.map(r=>byId.get(r.id));
  };
  if (Array.isArray(rd)) return merge(rd);
  if (rd && typeof rd === 'object'){ rd.regions = merge(rd.regions || rd.list || []); return rd; }
  return { regions: merge([]) };
}
regionsData = normalizeRegionsData(regionsData);
function regionListFull(){
  let list = []; try { list = regionList(regionsData) || []; } catch(e){}
  const byId = new Map(list.filter(r=>r&&r.id).map(r=>[r.id, r]));
  REGIONS_CANON.forEach(r=>{ if (!byId.has(r.id)) byId.set(r.id, r); });
  return REGIONS_CANON.map(r=>byId.get(r.id)).filter(Boolean);
}
window.__sgSeasonBounds = (year)=> seasonBounds(regionOf(regionsData, scheme), year || new Date().getFullYear());
let advicesData = null;
try { const ares = await fetch('data/advices.json'); if (ares.ok) advicesData = deepTrim(await ares.json()); } catch(e){ console.warn('advices.json не загрузился', e); }
const SEASON_ADVICE = {0:'Сезон закрыт: отдыхаем и планируем схемы участка. Ждём Вас в апреле!',1:'Сезон закрыт: перебираем семена и точим инструмент. Ждём Вас в апреле!',2:'Сезон закрыт: готовим рассадные ёмкости и грунт. Ждём Вас в апреле!',3:'Апрель: прогреваем грядки, сеем холодостойкие и высаживаем рассаду под плёнку; не спешим с теплолюбивыми.',4:'Май: после угрозы заморозков высаживаем рассаду в грунт и теплицу, мульчируем и ставим дуги для зелени.',5:'Июнь: полив утром/вечером, подкормки азотом, пасынкуем томаты и прореживаем всходы.',6:'Июль: полив участился, теплицу проветриваем днём; собираем первые овощи и ягоды.',7:'Август: полив стабильный, вечером проветриваем теплицу; массовый сбор и закладка компоста.',8:'Полив к сентябрю сокращаем: томатам хватит одного раза в 4–5 дней, а зелени хватит дождей. Теплицу вечером проветривайте — от конденсата берётся фитофтора.',9:'Октябрь: последний сбор, уборка ботвы и мойка теплицы; укрываем многолетники перед заморозками.',10:'Сезон закрыт: убираем ботву и моем теплицу. Ждём Вас в апреле!',11:'Сезон закрыт: укрываем многолетники и планируем посадки. Ждём Вас в апреле!'};
function adviceFor(region, monthIdx){
  const ov = advicesData && advicesData.overrides && region ? advicesData.overrides[region.id] : null;
  if (ov && ov[String(monthIdx)]) return ov[String(monthIdx)];
  if (advicesData && Array.isArray(advicesData.base) && advicesData.base[monthIdx]) return advicesData.base[monthIdx];
  return SEASON_ADVICE[monthIdx] || '';
}
const PLANTS_ALL = plants.slice();
window.__sgPlantsAll = PLANTS_ALL;   // 3.74: flowerTasks читает флаги flower_tasks без протаскивания ctx
const PHASES_BASE = JSON.parse(JSON.stringify(phases));
function regionNow(){ return regionOf(regionsData, scheme); }
window.__sgRegion = regionNow();
const REGION_ALIASES = { central:'base', middle:'base' };   // 3.84: легаси-id в plants.json и старых файлах планов
function normRegionId(id){ return REGION_ALIASES[String(id)] || String(id); }
function applyRegionToPlants(){
  const r = regionNow();
  const rid = normRegionId((r && r.id) || 'base');
  const visible = PLANTS_ALL.filter(p => !Array.isArray(p.regions) || p.regions.some(x => normRegionId(x) === rid));   // 3.84: алиас с обеих сторон
  plants.length = 0;
  visible.forEach(p => plants.push(p));
  console.info('[region] apply:', r.id, '→', plants.length + '/' + PLANTS_ALL.length + ' культур');
  return visible.length;
}
function applyRegionPhases(){
  const coef = Number(regionNow().growthCoef) || 1;
  Object.keys(phases).forEach(k => delete phases[k]);
  Object.entries(PHASES_BASE).forEach(([culture, ph]) => {
    const copy = {};
    Object.entries(ph).forEach(([phase, body]) => {
      const b = Object.assign({}, body);
      if (b.duration_days) b.duration_days = Math.max(1, Math.round(Number(b.duration_days) * coef));
      copy[phase] = b;
    });
    phases[culture] = copy;
  });
}
try { const iconsRes = await fetch('assets/icons.svg'); if (iconsRes.ok){ const t = await iconsRes.text(); if (t) document.body.insertAdjacentHTML('afterbegin', t); } } catch(e){ console.warn('icons.svg не загрузился', e); }
try { const siteRes = await fetch('assets/smart-gardener.svg'); if (siteRes.ok){ const t = await siteRes.text(); if (t) document.body.insertAdjacentHTML('afterbegin', t); } } catch(e){ console.warn('smart-gardener.svg не загрузился', e); }
/* --- сервисы и представления --- */
const storage = new StorageService();
const schemeView = new SchemeView({ scheme, plants, phases, nextUniqueName, compat, planting });
/* --- 3.75: паттерн клумбы (тайл flowerbed-tile.svg из пакета V3; селекторы как в живой разметке) --- */
(function injectFlowerbedCss(){
  if (document.getElementById('sg-flowerbed-css')) return;
  const st = document.createElement('style');
  st.id = 'sg-flowerbed-css';
  st.textContent =
    ':root{ --flowerbed-tile: url("assets/flowerbed-tile.svg"); }' +
    '.obj.o-flowerbed{ background-color: rgba(138,155,110,.18); }' +
    '.obj.o-flowerbed.o-empty{ background-image: var(--flowerbed-tile); background-size: 24px 24px; background-repeat: repeat; }' +
    '.obj.o-flowerbed:not(.o-empty){ background-color: rgba(215,149,172,.16); }' +          // 3.75.2: роза #D795AC, 16%
    '.obj.o-flowerbed:not(.o-empty).selected{ background-color: rgba(215,149,172,.32); }' + // 3.75.2: выделение 32%
    '.obj.o-flowerbed.selected{ background-color: rgba(138,155,110,.35); }';
  document.head.appendChild(st);
})();
const calendarView = createCalendarView({
  scheme, phases, plants, planting, buildCalendar: buildCalendarW,
  onChange: function(){ calendarView.render(); },
  onWeatherChange: function(modeId){ const m = WEATHER_MODES.find(x=>x.id===modeId); showToast(m ? `Погода: ${m.label}. ${m.hint}` : 'Погода обновлена'); if (window.__tsypa) window.__tsypa.refresh(); },
  onNotify: function(msg){ showToast(msg); }
});
schemeView.onPhaseChange = function(){ calendarView.render(); };
const bot = createBot({
  scheme, plants, phases, compat, generateTasks,
  onAdvancePhase: function(bedId, bedIndex, newPhase){ schemeView.advancePhaseForBed(bedId, bedIndex, newPhase); },
  onStateChanged: function(){ schemeView.render(); calendarView.render(); if (window.__tsypa) window.__tsypa.refresh(); }
});
const chatView = createChatView({ bot });
/* --- 3.73: топ-3 сорта культуры по региону — модуль core/varieties.js --- */
const varietiesApi = createVarieties({
  getRegion: regionNow,
  normName,
  trackGoal,
  getPlantsAll: ()=>PLANTS_ALL,   // 3.80: coverage() сверяет ключи данных со справочником
  specialPlantKind: (name)=>{   // тот же helper, что и в CTA-логике (3.43.6)
    const n = normName(name);
    if (SIDERATES.map(normName).includes(n)) return 'sid';
    if (COMPANIONS.includes(n)) return 'comp';
    return null;
  }
});
varietiesApi.load();   // prefetch; если не успеет — первый рендер карточки будет без блока
const plantsView = createPlantsView({
  plants, compat,
  varietiesApi,                                   // 3.73
  onAddToScheme: function(plantName, plantType){
    const t = String(plantType||'').toLowerCase();
    if (t.includes('компаньон')){
      showToast('Компаньоны не сажаются отдельной грядкой — назначьте их в настройках грядки или теплицы');
      return;
    }
    if (t.includes('сидерат') || SIDERATES.map(normName).includes(normName(plantName))){
      showToast('Сидерат не сажают как основную культуру: выберите грядку на схеме и назначьте его в настройках грядки — приложение посчитает норму, сроки посева и укоса');
      return;
    }
    if (t.includes('цветок') || t.includes('декор')){   // 3.74/3.76.1: цветы сажаются в клумбу (после компаньонского гарда)
      const before = scheme.objects.length;
      try { schemeView.addNewObjectForPlant(plantName, 'flowerbed'); } catch(e){}
      if (scheme.objects.length > before){
        trackGoal('add_to_scheme', { plant: plantName, via:'flowerbed' });
        showScreen('screen-scheme');
      } else {
        showToast('Клумбы подключаются в ревизии 3.75 (интеграция SchemeView); пока посадите цветок на обычную грядку — задачи цветов уже работают');
      }
      return;
    }
    trackGoal('add_to_scheme', { plant: plantName }); schemeView.addNewObjectForPlant(plantName, plantType); showScreen('screen-scheme');
  }
});
let compFilterOn = false;
let sidFilterOn = false;
if (plantsView && typeof plantsView.render === 'function'){
  const _plantsRender0 = plantsView.render.bind(plantsView);
  plantsView.render = function(){ applyRegionToPlants(); const r = _plantsRender0(); companionsApi.ensureChip(); sideratesApi.ensureChip(); companionsApi.annotateCards(); sideratesApi.annotateCards(); companionsApi.applyViewFilter(); return r; };   // 3.50/3.51: каталожные хуки из модулей
}
schemeView.onOpenPlantCard = function(plantName){
  trackGoal('open_plant_modal', { plant: plantName });
  showScreen('screen-plants');
  setTimeout(()=>{ if (plantsView.openPlantCard) plantsView.openPlantCard(plantName); }, 80);
};
const homeView = createHomeView({ scheme, phases, plants, planting, buildCalendar: buildCalendarW, onSelectObject: function(objId){ showScreen('screen-scheme'); schemeView.selectAndShow(objId); }, onGoToCalendar: function(){ showScreen('screen-calendar'); } });
const analyticsView = createAnalyticsView({ scheme, plants, phases, compat, buildCalendar: buildCalendarW, planting });
const notesApi = createNotesFeed({
  getScheme: ()=>scheme,
  openObject: (id)=>{ showScreen('screen-scheme'); schemeView.selectAndShow(id); },
  renderHomeBody: ()=>renderHomeBody()
});
notesApi.init();
/* --- Обзор: пересборка блоков (даты — из core/dates.js, 3.72) --- */
function taskKeyOf(t){ return t.date + '|' + t.bed_id + '|' + t.name; }
function rowPlanted(culture, objName, phase, objId){
  const pm = (phase && PHASE_META[phase]) || null;
  return '<div class="hm-row"><div class="hm-line">' + esc(culture) + ' · ' + esc(objName) + '</div>' +
    '<div class="hm-line hm-phase">' + (pm ? (pm.label) : 'фаза не указана') + '</div>' +
    '<button type="button" class="btn hm-btn" data-obj-id="' + objId + '">На схему</button></div>';
}
function plantedRowsHTML(){
  const rows = [];
  (scheme.objects||[]).forEach(o=>{
    if (o.type==='greenhouse') (o.greenhouseBedCultures||[]).forEach((c,i)=>{ if (c){ const ph=((o.greenhouseBedPhases||[])[i]||{}).phase; rows.push(rowPlanted(c, o.name+', грядка '+(i+1), ph, o.id)); } });
    else if (o.culture && ['bed','tree','bush'].includes(o.type)) rows.push(rowPlanted(o.culture, o.name, o.phase, o.id));
  });
  if (!rows.length) return '<div class="hm-line" style="color:var(--ink-soft)">Пока ничего не посажено — добавьте культуры на «Схеме».</div>';
  return rows.join('');
}
/* --- 3.79: цветы/декор в Обзоре: строки столбца и KPI-клон --- */
function isFlowerCulture(culture){
  const p = PLANTS_ALL.find(x=>normName(x.name)===normName(culture));
  return !!(p && (p.flower || p.decor || (p.flower_tasks && typeof p.flower_tasks === 'object')));
}
function flowerObjectsCount(){ return (scheme.objects||[]).filter(o=>o.culture && isFlowerCulture(o.culture)).length; }
/* --- 3.79.2: столбец цветов = структурный клон столбца «Посаженные культуры» (стиль 1:1) --- */
function leafEls(scope){ return Array.from(scope.querySelectorAll('*')).filter(el=>!el.querySelector('*')); }
function flowerRowsData(){
  const MN = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
  const out = [];
  (scheme.objects||[]).forEach(o=>{
    if (!o.culture || !isFlowerCulture(o.culture)) return;
    const p = PLANTS_ALL.find(x=>normName(x.name)===normName(o.culture));
    const b = p && p.flower_tasks && Array.isArray(p.flower_tasks.bloom) ? p.flower_tasks.bloom : null;
    const mNow = new Date().getMonth()+1;
    out.push({ culture:o.culture, objName:o.name, objId:o.id,
      chip: b ? (mNow>=b[0]&&mNow<=b[1] ? 'цветёт' : MN[b[0]-1]+'–'+MN[b[1]-1]) : null });
  });
  return out;
}
function cropIconId(culture){   // id символа crop-* из cropIconHTML (main уже импортирует его)
  try {
    const html = cropIconHTML(culture, 24);
    if (!html) return null;
    const d = document.createElement('div'); d.innerHTML = html;
    const u = d.querySelector('use');
    return u ? (u.getAttribute('href')||u.getAttribute('xlink:href')||'').replace('#','') : null;
  } catch(e){ return null; }
}
function buildFlowerColumn(pc, flowers){   // клон колонки + клоны строк с подменой содержимого
  if (!flowers.length) return null;
  const srcButtons = Array.from(pc.querySelectorAll('button[data-obj-id]'));
  if (!srcButtons.length) return null;
  const template = srcButtons[0].parentElement;
  const block = pc.cloneNode(true);
  block.id = 'hmFlowersBlock';
  const bt = findBlock(block, /Посаженные культуры/i);
  if (bt && bt.titleEl){   // 3.79.5: заголовок — текст без эмодзи + знак si-flower (гонка с swapEmojiInTextNodes)
    const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu;
    let done = false;
    bt.titleEl.childNodes.forEach(n=>{
      if (!done && n.nodeType === 3 && (n.textContent||'').trim()){
        n.textContent = n.textContent.replace(/Посаженные культуры/i, 'Посаженные цветы и декор').replace(EMOJI_RE, '').trim();
        done = true;
      }
    });
    if (!done) bt.titleEl.appendChild(document.createTextNode('Посаженные цветы и декор'));
    // эмодзи из соседних текстовых нод шапки убираем тоже: иначе наблюдатель 2.168 подставит
    // знак ростка уже ПОСЛЕ нашего клона
    const wrapEl = bt.titleEl.parentElement || bt.titleEl;
    wrapEl.childNodes.forEach(n=>{ if (n.nodeType === 3) n.textContent = (n.textContent||'').replace(EMOJI_RE, ''); });
    // знак: перекрашиваем существующий use (если иконка уже была знаком), иначе вставляем свой svg перед листом заголовка
    let tScope = bt.titleEl, doneIcon = false;
    for (let i = 0; i < 3 && tScope; i++){
      const u = tScope.querySelector('use');
      if (u && !tScope.querySelector('button[data-obj-id]')){
        u.setAttribute('href', '#si-flower');
        u.setAttribute('xlink:href', '#si-flower');
        doneIcon = true;
        break;
      }
      tScope = tScope.parentElement;
    }
    if (!doneIcon){
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'ic-site');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'display:inline-block;width:22px;height:22px;vertical-align:-4px;margin-right:6px';   // 3.79.6: inline-block на случай block-правил в CSS
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#si-flower');
      use.setAttribute('xlink:href', '#si-flower');
      svg.appendChild(use);
      bt.titleEl.insertBefore(svg, bt.titleEl.firstChild);   // 3.79.6: знак ВНУТРЬ заголовочного листа — одна строка с текстом, как у соседних заголовков
    }
  }
  const dstRows = Array.from(block.querySelectorAll('button[data-obj-id]')).map(b=>b.parentElement);
  const dstParent = dstRows[0] ? dstRows[0].parentElement : null;
  dstRows.forEach(r=>r.remove());
  if (!dstParent) return null;
  flowers.forEach(f=>{
    const r = template.cloneNode(true);
    if (r.querySelector('.hm-line')){   // мобильная разметка restyleHomeBlocks: две hm-line + кнопка
      const lines = r.querySelectorAll('.hm-line');
      if (lines[0]) lines[0].textContent = f.culture + ' · ' + f.objName;
      if (lines[1]) lines[1].textContent = f.chip || '—';
    } else {                            // десктопная разметка homeView: имя, объект, чип, кнопка
      const leaves = leafEls(r);
      const txt = leaves.map(l=>(l.textContent||'').trim());
      const btnIdx = txt.findIndex(t=>t==='На схему');
      if (btnIdx > 0) leaves[btnIdx-1].textContent = f.chip || '';   // чип фазы → окно цветения/«цветёт»
      if (btnIdx > 1) leaves[btnIdx-2].textContent = f.objName;     // подстрока объекта
      if (btnIdx > 2) leaves[btnIdx-3].textContent = f.culture;     // имя культуры
      if (!f.chip && btnIdx > 0){ const chipEl = leaves[btnIdx-1].closest('button,span,div'); if (chipEl && chipEl !== r) chipEl.style.display = 'none'; }
    }
    const id = cropIconId(f.culture);   // иконка культуры без своих подложек — как в исходной строке
    const useEl = r.querySelector('use');
    if (id && useEl){ useEl.setAttribute('href', '#'+id); useEl.setAttribute('xlink:href', '#'+id); }
    const btn = r.querySelector('button[data-obj-id]');
    if (btn) btn.dataset.objId = f.objId;
    dstParent.appendChild(r);
  });
  block.style.alignSelf = 'stretch';          // 3.79.2: колонки одной высоты в общей сетке
  block.style.minHeight = pc.offsetHeight + 'px';
  return block;
}
function insertFlowerBlock(){
  const root = document.getElementById('screen-home-body'); if (!root) return;
  const old = root.querySelector('#hmFlowersBlock'); if (old) old.remove();
  const planted = findBlock(root, /Посаженные культуры/i);
  const flowers = flowerRowsData();
  if (!planted || !planted.container || !flowers.length) return;
  const block = buildFlowerColumn(planted.container, flowers);
  if (!block) return;
  planted.container.parentElement.insertBefore(block, planted.container.nextSibling);
}
function patchHomeKpi(){   // 3.79.3: клонируем ВСЮ плитку KPI (предок лейбла с числовым листом), а не сам лейбл
  const root = document.getElementById('screen-home-body'); if (!root) return;
  root.querySelectorAll('[data-flower-kpi]').forEach(el=>el.remove());   // убирает и бракованный клон-лейбл из 3.79.2
  const n = flowerObjectsCount();
  if (!n) return;
  const cands = Array.from(root.querySelectorAll('*')).filter(el=>{
    const t = (el.textContent||'').trim();
    return /культу/i.test(t) && t.length <= 40 && !el.querySelector('div');
  });
  if (!cands.length) return;
  const label = cands.sort((a,b)=>a.textContent.length - b.textContent.length)[0];
  let tile = label.parentElement;   // closest('div') нельзя: лейбл сам может быть div
  for (let i=0; i<4 && tile; i++){
    if (leafEls(tile).some(l=>/^\d+$/.test((l.textContent||'').trim()))) break;   // нашли контейнер с числом = плитка
    tile = tile.parentElement;
  }
  if (!tile || !tile.parentElement) return;
  const clone = tile.cloneNode(true);
  clone.setAttribute('data-flower-kpi','1');
  leafEls(clone).forEach(l=>{
    const t = (l.textContent||'').trim();
    if (/культу/i.test(t)) l.textContent = 'цветов и декора';
    else if (/^\d+$/.test(t)) l.textContent = String(n);
  });
  tile.parentElement.insertBefore(clone, tile.nextSibling);
}
function tasksRowsHTML(){
  const today = todayISO(); const horizon = addDaysISO2(today, 7);
  let byDay = {};
  try { byDay = buildCalendarW(scheme.objects, phases, true, plants, planting, scheme.weather) || {}; } catch(e){}
  const rows = [];
  Object.keys(byDay).sort().forEach(d=>{
    if (d < today || d > horizon) return;
    (byDay[d]||[]).forEach(t=>{
      const key = taskKeyOf(t); const done = !!(scheme.completedTasks||{})[key];
      rows.push('<div class="hm-row' + (done?' hm-done':'') + '"><label class="hm-line hm-check"><input type="checkbox" data-task-key="' + esc(key) + '"' + (done?' checked':'') + ' /><span class="hm-task-text">' + esc(t.name||'') + (t.crop ? ' · '+esc(t.crop) : '') + ' · ' + d.slice(8,10)+'.'+d.slice(5,7) + '</span></label><button type="button" class="btn hm-btn" data-go-cal="1">К календарю</button></div>');
    });
  });
  if (!rows.length) return '<div class="hm-line" style="color:var(--ink-soft)">Задач на ближайшие 7 дней нет.</div>';
  return rows.join('');
}
function findBlock(root, re){
  const titleEl = Array.from(root.querySelectorAll('h1,h2,h3,h4,h5,h6,div,span,b,strong')).find(el => el.children.length === 0 && re.test((el.textContent||'').trim()));
  if (!titleEl) return null;
  let n = titleEl;
  for (let i=0;i<6 && n;i++){ n = n.parentElement; if (!n) break; if (n !== titleEl && (n.querySelector('button') || n.querySelector('ul,ol'))) return { container:n, titleEl }; }
  return { container: titleEl.parentElement, titleEl };
}
function restyleHomeBlocks(){
  const root = document.getElementById('screen-home-body'); if (!root) return;
  [ [/Посаженные культуры/i, plantedRowsHTML()], [/Задачи на ближайшие/i, tasksRowsHTML()] ].forEach(function(pair){
    const b = findBlock(root, pair[0]); if (!b) return;
    const c = b.container; c.removeAttribute('style'); c.classList.add('hm-block');
    b.titleEl.classList.add('hm-title'); b.titleEl.style.display='block'; b.titleEl.style.width='100%'; b.titleEl.style.whiteSpace='normal';
    const box = document.createElement('div'); box.className='hm-box'; box.innerHTML = pair[1];
    c.innerHTML=''; c.appendChild(b.titleEl); c.appendChild(box);
  });
}
function emptyHomeHTML(){
  return '<div class="empty-state"><div class="empty-state-icon"><svg class="ic-site" style="width:44px;height:44px"><use href="#si-house"/></svg></div><div class="empty-state-title">Участок пока пуст</div><div class="empty-state-text">Добавьте грядки, теплицы, деревья и кустарники на «Схеме» — и здесь появится обзор сезона.</div><button type="button" class="btn btn-olive empty-state-action" data-goto="screen-scheme">Перейти к Схеме</button><button type="button" class="btn empty-state-action" data-goto="screen-plants">Открыть Каталог растений</button><button type="button" class="btn empty-state-action" data-goto="screen-calendar">Посмотреть Календарь</button></div>';
}
function renderHomeBody(){
  updateStatsHead();
  const body = document.getElementById('screen-home-body');
  const isMob = window.matchMedia && window.matchMedia('(max-width:900px)').matches;
  if (!(scheme.objects||[]).length) { if (body) body.innerHTML = emptyHomeHTML(); return; }
  homeView.render();
  if (isMob) restyleHomeBlocks();
  insertFlowerBlock();   // 3.79: столбец цветов/декора после «Посаженные культуры»
  patchHomeKpi();        // 3.79: KPI-клон «N цветов и декора»
  if (body) body.insertAdjacentHTML('afterbegin', eventsApi.eventCardHTML() + quizApi.quizCardHTML() + questApi.questCardHTML() + overviewApi.weekendCardHTML() + overviewApi.gamifyCardHTML() + overviewApi.challengeCardHTML() + notesApi.notesFeedHTML());   // 3.55
}
/* --- 3.55: геймификация/задания — модуль core/overviewCards.js; обёртки сохраняют все точки вызова --- */
function gamifyTouch(n){ overviewApi.gamifyTouch(n); }
function challengeTouch(key){ overviewApi.challengeTouch(key); }
function scheduleGamifyRefresh(){ overviewApi.scheduleRefresh(); }
/* --- делегаты геймификации/целей (лента — в модуле notesFeed) --- */
document.addEventListener('change', (e)=>{
  const t = e.target;
  if (!t || t.type !== 'checkbox') return;
  const path = (typeof e.composedPath === 'function') ? e.composedPath() : [];
  const inHome = path.some(n => n && n.id === 'screen-home-body') || !!t.closest('#screen-home-body');
  if (inHome) return;
  const inCal = path.some(n => n && n.id === 'screen-calendar-body') || !!t.closest('#screen-calendar-body');
  if (inCal && t.checked) gamifyTouch(1);
});
document.addEventListener('click', (e)=>{ if (e.target.closest('#opNoteAdd')){ challengeTouch('note'); trackGoal('note_added', { kind:'manual' }); questApi.questCheck(); } });
document.addEventListener('click', (e)=>{ if (e.target.closest('#screen-calendar-body .m-cell')) trackGoal('click_calendar_day'); });
document.addEventListener('click', (e)=>{ if (e.target.closest('.plants-type-btn')) trackGoal('filter_tag'); });
document.addEventListener('click', (e)=>{ const b = e.target.closest('.gb-send'); if (b && !b.disabled) trackGoal('gb_message_sent'); });
document.addEventListener('click', (e)=>{   // 3.79: строки цветника → выделение объекта на схеме
  const b = e.target.closest('#screen-home-body .hm-btn[data-obj-id]');
  if (!b) return;
  showScreen('screen-scheme');
  schemeView.selectAndShow(Number(b.dataset.objId));
});
/* --- 3.54: достижения — модуль core/achievements.js; обёртки сохраняют все точки вызова в main --- */
function normName(s){ return String(s||'').trim().toLowerCase(); }   // остаётся в main: нужен plantsView-гарду и каталогу
const achApi = createAchievements({
  getScheme: ()=>scheme,
  getCompat: ()=>compat,
  getPlantsAll: ()=>PLANTS_ALL,
  fullCalendar: ()=>buildCalendarW(scheme.objects, phases, true, plants, planting, scheme.weather),
  ensureProgress,
  lsGet,
  getQuizBest: ()=> (quizApi.quizData().best || 0),
  getQuestData: ()=>questApi.questData(),
  trackGoal,
  vibrate,
  refreshAnalytics: ()=>{ const active = document.querySelector('.screen.active'); if (active && active.id === 'screen-stats' && statsTab === 'analytics') renderAnalytics(); }
});
achApi.bindPopup();
function maybeUnlockAchievements(){ achApi.maybeUnlock(); }
function achievementsCtx(){ return achApi.ctxSnapshot(); }
function countGoodPairs(){ return achApi.countGoodPairs(); }
function seasonCleanNow(){ return achApi.seasonCleanNow(); }
function appendAchievements(){ achApi.appendSection(); }
/* --- 3.77: аналитический блок «Цветник» — модуль core/flowerStats.js --- */
const flowerStatsApi = createFlowerStats({
  getScheme: ()=>scheme,
  getPlantsAll: ()=>PLANTS_ALL,
  fullCalendar: ()=>buildCalendarW(scheme.objects, phases, true, plants, planting, scheme.weather)
});
function appendFlowerSection(){ flowerStatsApi.appendSection(); }   // hoisted: вызывается из renderAnalytics
/* --- 3.9: шапка и подвкладки Статистики --- */
function updateStatsHead(){
  const hpn = document.getElementById('homePlotName');
  if (!hpn) return;
  const pn = (scheme.plotName||'').trim();
  hpn.innerHTML = pn ? '<svg class="ic-site" style="width:24px;height:24px"><use href="#si-house"/></svg> Участок «'+esc(pn)+'»' : '';
  hpn.style.display = pn ? '' : 'none';
  alignStatsRegionChip();   // 3.84.5: имя участка перерисовывается — пилюлю выравниваем следом
}

function alignStatsRegionChip(){   // 3.84.7: пилюля региона ВСЕГДА в строке имени участка: найти (селектор/текст),
  const name = document.getElementById('homePlotName');   // при отсутствии создать (база больше не скрыта), перенести в row, центрировать флексом
  if (!name) return;
  const row = name.parentElement;
  if (!row) return;
  const r = regionNow();
  if (!r) return;
  const nameText = (name.textContent || '').trim();
  let chip = row.querySelector('[class*="region" i], [id*="region" i], [class*="chip" i], [id*="chip" i]');
  if (!chip){
    chip = Array.from(row.querySelectorAll('span,div,b,i,strong')).find(el => {
      const t = (el.textContent || '').trim();
      return !!t && t !== nameText && (t === r.name || t.indexOf(r.name) === 0 || (r.city && t.indexOf(r.city) === 0));
    }) || null;
  }
  if (!chip){   // regionUi скрыл/не создал чип (база) — создаём сами в стиле прежней пилюли
    chip = document.createElement('span');
    chip.className = 'stats-region-chip';
    chip.style.cssText = 'background:rgba(138,155,110,.16);border-radius:999px;padding:5px 12px;font:600 12.5px Manrope,sans-serif;color:#6B6A64;white-space:nowrap';
    row.appendChild(chip);
  }
  if (chip.parentElement !== row) row.appendChild(chip);   // пилюля строго в строке имени, где бы её ни создал regionUi
  chip.hidden = false; chip.classList.remove('hidden');
  chip.style.display = 'inline-flex'; chip.style.alignItems = 'center';
  chip.style.position = 'static'; chip.style.top = 'auto'; chip.style.transform = 'none';   // гасим абсолютное позиционирование/смещения
  chip.style.margin = '0'; chip.style.alignSelf = 'center'; chip.style.verticalAlign = 'middle';
  const label = r.name || '';
  if ((chip.textContent || '').trim() !== label) chip.textContent = label;   // текст всегда актуального региона
  row.style.display = 'flex'; row.style.alignItems = 'center'; row.style.gap = '10px'; row.style.flexWrap = 'wrap';   // одна базовая линия имени и пилюли
  name.style.margin = '0';
}

function stripAnalyticsDupName(){
  const body = document.getElementById('screen-analytics-body');
  if (!body) return;
  let dup = body.querySelector('.an-plot-name');
  if (!dup){
    const pn = (scheme.plotName||'').trim();
    if (pn){
      const els = body.querySelectorAll('div,span,h2,h3,b,strong');
      for (const el of els){
        if (el.children.length) continue;
        const t = (el.textContent||'').trim();
        if (t === pn || t === 'Участок «'+pn+'»'){ dup = el; break; }
      }
    }
  }
  if (dup && body.contains(dup)) dup.remove();
}
function renderAnalytics(){ analyticsView.render(); stripAnalyticsDupName(); appendFlowerSection(); appendAchievements(); }   // 3.77: «Цветник» перед достижениями
let statsTab = 'overview';
function setStatsTab(tab){
  statsTab = (tab === 'analytics') ? 'analytics' : 'overview';
  document.querySelectorAll('.stats-tab').forEach(b=>b.classList.toggle('active', b.dataset.stats === statsTab));
  const ov = document.getElementById('statsOverview');
  const an = document.getElementById('statsAnalytics');
  if (ov) ov.classList.toggle('hidden', statsTab !== 'overview');
  if (an) an.classList.toggle('hidden', statsTab !== 'analytics');
  const stP = document.getElementById('statsStickerPuppy');
  const stC = document.getElementById('statsStickerCat');
  if (stP) stP.classList.toggle('hidden', statsTab !== 'overview');
  if (stC) stC.classList.toggle('hidden', statsTab !== 'analytics');
  renderStatsCurrent();
}
function renderStatsCurrent(){ if (statsTab === 'analytics') renderAnalytics(); else renderHomeBody(); alignStatsRegionChip(); }   // 3.84.7: и на Аналитике
document.addEventListener('click', (e)=>{ const t=e.target.closest('.stats-tab'); if (t) setStatsTab(t.dataset.stats); });
on('chatFab', function(){ showScreen('screen-chat'); });
/* --- undo/redo --- */
function refreshAfterHistory(){
  schemeView.render(); calendarView.render();
  const active = document.querySelector('.screen.active');
  if (active && active.id==='screen-stats') renderStatsCurrent();
  if (window.__tsypa) window.__tsypa.refresh();
}
function applySchemeState(parsed){
  Object.keys(scheme).forEach(k=>{ delete scheme[k]; });
  Object.assign(scheme, parsed);
  scheme.completedTasks = scheme.completedTasks || {};
  ensureProgress(scheme);
  recalcNextId();
  refreshAfterHistory();
}
const history = createHistory({ getState: ()=>scheme, applyState: applySchemeState, limit: 60 });
function updateHistoryButtons(){ const u=document.getElementById('undoBtn'), r=document.getElementById('redoBtn'); if (u) u.disabled=!history.canUndo(); if (r) r.disabled=!history.canRedo(); }
history.onStacksChange(updateHistoryButtons);
document.addEventListener('click', ()=>history.commit());
document.addEventListener('change', ()=>history.commit());
document.addEventListener('pointerup', ()=>history.commit(), { passive:true });
let __ict = null; document.addEventListener('input', ()=>{ clearTimeout(__ict); __ict = setTimeout(()=>history.commit(), 500); });
updateHistoryButtons();
/* --- 2.176: автосохранение --- */
const AUTOSAVE_KEY = 'sg-autosave';
const AUTOSAVE_DEBOUNCE = 5000;
let autosaveTimer = null;
let autosaveDirty = false;
function autosaveNow(){
  if (!autosaveDirty) return;
  try { localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ at: Date.now(), scheme })); autosaveDirty = false; } catch(e){}
}
function scheduleAutosave(){
  autosaveDirty = true;
  if (autosaveTimer) clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(autosaveNow, AUTOSAVE_DEBOUNCE);
}
document.addEventListener('visibilitychange', ()=>{ if (document.visibilityState === 'hidden') autosaveNow(); });
window.addEventListener('pagehide', autosaveNow);
window.addEventListener('beforeunload', autosaveNow);
const _historyCommit = history.commit.bind(history);
history.commit = function(){ const r = _historyCommit(); scheduleAutosave(); return r; };
function applyScheme(s){
  Object.keys(scheme).forEach(k=>{ delete scheme[k]; });
  Object.assign(scheme, s);
  scheme.completedTasks = scheme.completedTasks || {};
  ensureProgress(scheme);
  sideratesApi.migrateCultures();
  healFactMarks();
  notesApi.reset();
  recalcNextId();
  const set=(id,v)=>{ const el=document.getElementById(id); if (el) el.value=v; };
  set('plotW',scheme.widthM); set('plotL',scheme.lengthM); set('gridStep',String(scheme.gridStepM)); set('sunDir',scheme.sunDir||'S'); set('plotNameInput',scheme.plotName||'');
  syncRegionUI();
  window.__sgRegion = regionNow(); applyRegionToPlants(); applyRegionPhases();
  schemeView.render(); calendarView.render();
  if (window.__tsypa) window.__tsypa.refresh();
  if (typeof updateCompass === 'function') updateCompass();
  history.commit();
  maybeUnlockAchievements();
  questApi.questCheck();
}
function tryRestoreAutosave(){
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    const s = data && data.scheme;
    if (!s || !Array.isArray(s.objects) || !s.objects.length) return;
    if (scheme.objects.length) return;
    applyScheme(s);
    showToast('Восстановлено автосохранение (доступно отменить)');
  } catch(e){}
}
/* --- авто-подсказки и Цыпа --- */
const reminders = createReminders({ scheme, notify: m=>showToast(m), refreshTsypa: ()=>{ if (window.__tsypa) window.__tsypa.refresh(); } });
const tsypa = createTsypa({ scheme, phases, plants, buildCalendar: buildCalendarW, getReminders: ()=>reminders.list() });
window.__tsypa = tsypa; reminders.start();
function tsypaSay(text, ms){
  const el = document.getElementById('tsypa');
  if (!el) { showToast(text); return; }
  const b = el.querySelector('.tsypa-bubble');
  if (b) b.textContent = text;
  el.classList.remove('tsypa-quiet');
  el.style.display = '';
  clearTimeout(el._sayT);
  el._sayT = setTimeout(()=>{ if (window.__tsypa && window.__tsypa.refresh) window.__tsypa.refresh(); }, ms || 9000);
}
/* --- 3.69: демо-подсказки и режимы авто-Цыпы — модуль core/tsypaUi.js; обёртки сохраняют вызовы render-обёртки и navUi --- */
const tsypaUiApi = createTsypaUi({
  getScheme: ()=>scheme,
  isIsoOn: ()=>isoOn,
  getSelectedObjId: ()=>schemeView.selectedObjId,
  tsypaSay,
  showToast,
  refreshTsypa: ()=>{ if (window.__tsypa && window.__tsypa.refresh) window.__tsypa.refresh(); }
});
tsypaUiApi.init();
function demoHintHide(){ tsypaUiApi.hide(); }     // hoisted: navUi ctx + showScreen
function demoHintSync(){ tsypaUiApi.sync(); }     // hoisted: обёртка schemeView.render
/* --- 3.65: вибро-отклик и поощрения — модуль core/feedback.js; обёртка vibrate сохраняет все ctx.vibrate-вызовы модулей --- */
const feedbackApi = createFeedback({
  isTouch,
  showToast,
  trackGoal,
  commitHistory: ()=>history.commit(),
  gamifyTouch,
  refreshTsypa: ()=>{ if (window.__tsypa && window.__tsypa.refresh) window.__tsypa.refresh(); },
  celebrateTsypa: ()=>{ if (window.__tsypa && window.__tsypa.celebrate) window.__tsypa.celebrate(); }
});
feedbackApi.init();
function vibrate(pattern){ feedbackApi.vibrate(pattern); }          // hoisted: ctx.vibrate в overviewCards/achievements/quest
/* --- 3.24: локальные напоминания --- */
function remindersWanted(){ try { return localStorage.getItem('sg-reminders') === '1'; } catch(e){ return false; } }
function notificationsReady(){ return ('Notification' in window) && Notification.permission === 'granted'; }
function remindOnce(kind, title, body){
  if (!remindersWanted() || !notificationsReady()) return;
  const flag = 'sg-rem-' + kind + '-' + todayISO();
  try { if (localStorage.getItem(flag)) return; localStorage.setItem(flag, '1'); } catch(e){ return; }
  const opts = { body, icon: 'assets/icon-192.png', badge: 'assets/icon-192.png', tag: 'sg-' + kind, data: { goto: 'calendar' }, requireInteraction: false };
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.ready){
      navigator.serviceWorker.ready.then(reg => reg.showNotification(title, opts)).catch(()=>{ try { new Notification(title, opts); } catch(e){} });
    } else { new Notification(title, opts); }
  } catch(e){}
}
function runReminderChecks(){
  if (!remindersWanted() || !notificationsReady()) return;
  const today = todayISO();
  let overdue = 0;
  try {
    const byDay = buildCalendarW(scheme.objects, phases, true, plants, planting, scheme.weather) || {};
    Object.keys(byDay).forEach(d=>{
      if (d >= today) return;
      (byDay[d]||[]).forEach(t=>{ const key = t.date+'|'+t.bed_id+'|'+t.name; if (!(scheme.completedTasks||{})[key]) overdue++; });
    });
  } catch(e){}
  if (overdue > 0){
    remindOnce('overdue', 'Умный садовод: просроченные задачи', 'Накопилось ' + overdue + ' просроченных задач — загляните в Календарь, чтобы закрыть или перенести.');
  }
  const dg = dailyGoalState(ensureProgress(scheme), today);
  if (new Date().getHours() >= 18 && !dg.met && (scheme.objects||[]).length){
    remindOnce('daily', 'Умный садовод: цель дня', 'Цель дня ещё не закрыта (' + dg.done + '/' + dg.goal + '): 10 минут — и день засчитан в серию.');
  }
}
const remindersToggle = document.getElementById('remindersToggle');
function syncRemindersToggle(){ if (remindersToggle) remindersToggle.checked = remindersWanted() && notificationsReady(); }
if (remindersToggle) remindersToggle.addEventListener('change', ()=>{
  if (remindersToggle.checked){
    if (!('Notification' in window)){ showToast('Браузер не поддерживает уведомления'); remindersToggle.checked = false; return; }
    Notification.requestPermission().then(p=>{
      if (p === 'granted'){ try { localStorage.setItem('sg-reminders','1'); } catch(e){} showToast('Напоминания включены'); runReminderChecks(); }
      else { remindersToggle.checked = false; try { localStorage.setItem('sg-reminders','0'); } catch(e){} showToast('Браузер заблокировал уведомления — напоминания выключены'); }
    });
  } else {
    try { localStorage.setItem('sg-reminders','0'); } catch(e){}
    showToast('Напоминания выключены');
  }
});
syncRemindersToggle();
setInterval(runReminderChecks, 60*60*1000);
/* --- 3.40+3.45.1+3.49+3.53: обёртка Календаря (зима/компаньоны/сидераты/цветы — из модулей, план из scheme.objects) --- */
function buildCalendarW(objects, phasesArg, inc, plantsArg, plantingArg, weather){
  const all = (typeof scheme !== 'undefined' && scheme && Array.isArray(scheme.objects) && scheme.objects.length) ? scheme.objects : objects;
  const phaseObjects = all.filter(o => o.type !== 'flowerbed');   // 3.75.2: клумбы вне фазовой модели (пункт 4)
  const bd = buildCalendarBase(phaseObjects, phasesArg, inc, plantsArg, plantingArg, weather) || {};
  addWinterTasks(bd, all, regionNow());
  companionsApi.addSowingTasks(bd, all, regionNow());
  sideratesApi.addTasks(bd, all, regionNow());
  addFlowerTasks(bd, all, regionNow());
  return bd;
}
window.__sgSidTasks = function(){
  const bd = buildCalendarW(scheme.objects, phases, true, plants, planting, scheme.weather) || {};
  const out = [];
  Object.keys(bd).sort().forEach(d=> bd[d].forEach(t=>{
    if (/сидерат/i.test(t.name)) out.push({ date:d, bed:t.bed_id, name:t.name, done: !!(scheme.completedTasks||{})[d+'|'+t.bed_id+'|'+t.name] });
  }));
  return out;
};
window.__sgCompTasks = function(){
  const bd = buildCalendarW(scheme.objects, phases, true, plants, planting, scheme.weather) || {};
  const out = [];
  Object.keys(bd).sort().forEach(d=> bd[d].forEach(t=>{
    if (/компаньона/i.test(t.name)) out.push({ date:d, bed:t.bed_id, name:t.name, done: !!(scheme.completedTasks||{})[d+'|'+t.bed_id+'|'+t.name] });
  }));
  return out;
};
window.__sgFlowerTasks = function(){   // 3.74: диагностика цветочных задач
  const bd = buildCalendarW(scheme.objects, phases, true, plants, planting, scheme.weather) || {};
  const out = [];
  Object.keys(bd).sort().forEach(dt=> bd[dt].forEach(t=>{
    if (/рассаду|луковицы|отцветшие|Укрыть многолетник|Формирующая обрезка|Обрезка стеблей|Выкопать/i.test(t.name)) out.push({ date:dt, bed:t.bed_id, name:t.name });
  }));
  return out;
};
/* --- 3.45: инстанции квеста и брифинга --- */
const briefingApi = createBriefing({
  notificationsReady, trackGoal, showToast, todayISO, daysBetweenISO,
  questData: ()=>questApi.questData(),
  questCheck: ()=>questApi.questCheck(),
  tasksToday: ()=>{ try { const bd = buildCalendarW(scheme.objects, phases, true, plants, planting, scheme.weather) || {}; return (bd[todayISO()]||[]).length; } catch(e){ return 0; } },
  weatherLabel: ()=>{ const wm = (scheme.weather && scheme.weather.mode) || 'normal'; return ((WEATHER_MODES.find(x=>x.id===wm)||{}).label || 'обычная').toLowerCase(); },
  adviceFirstPhrase: ()=> String(adviceFor(regionNow(), new Date().getMonth())||'').split('. ')[0]
});
const questApi = createQuest({
  scheme, lsGet, todayISO, daysBetweenISO, vibrate, trackGoal, showToast,
  briefingWanted: ()=>briefingApi.briefingWanted(),
  ensureProgress, scheduleGamifyRefresh, ACH_CONGRATS
});
briefingApi.init();
runReminderChecks = briefingApi.withBriefingChecks(runReminderChecks);
/* --- 3.48: инстанс квиза (core/quiz.js) --- */
const quizApi = createQuiz({
  getRegion: regionNow,
  getPlants: ()=>plants,
  getScheme: ()=>scheme,
  getPhases: ()=>phases,
  getCompat: ()=>compat,
  getCompatRulesRaw: ()=>compatRulesRaw,
  getCompanions: ()=>COMPANIONS,
  regionList: ()=>regionList(regionsData),
  adviceFor,
  trackGoal,
  maybeUnlockAchievements,
  vibrate,
  tsypaSay,
  renderHomeBody
});
quizApi.init();
/* --- 3.49/3.53: инстанс сезонных вех (core/seasonEvents.js) + обёртка напоминаний вехи --- */
const eventsApi = createSeasonEvents({
  getScheme: ()=>scheme,
  getRegion: regionNow,
  adviceFor,
  fmtQuestDate,
  trackGoal,
  showToast,
  remindersWanted,
  notificationsReady,
  remindOnce
});
eventsApi.injectCss();
eventsApi.initClicks();
window.__sgEvents = ()=> eventsApi.seasonEventsFor(regionNow(), new Date().getFullYear());
window.__sgRemindNow = ()=> runReminderChecks();
runReminderChecks = eventsApi.withEventChecks(runReminderChecks);
/* --- 3.55: инстанс модуля карточек Обзора (core/overviewCards.js) --- */
const overviewApi = createOverviewCards({
  getScheme: ()=>scheme,
  fullCalendar: ()=>buildCalendarW(scheme.objects, phases, true, plants, planting, scheme.weather),
  ensureProgress,
  trackStreak7,
  vibrate,
  trackGoal,
  showToast,
  maybeUnlock: maybeUnlockAchievements,
  questCheck: ()=>questApi.questCheck(),
  isOverviewActive: ()=>{ const a = document.querySelector('.screen.active'); return !!(a && a.id === 'screen-stats' && statsTab === 'overview'); },
  refreshHome: ()=>renderHomeBody(),
  getRegion: regionNow,
  adviceFor
});
overviewApi.init();
/* --- 3.13: подписи FAB --- */
(function fabTips(){
  function showFabTip(btn, text, ms){
    if (!btn) return null;
    const old = document.querySelector('.fab-tip'); if (old) old.remove();
    const tip = document.createElement('div');
    tip.className = 'fab-tip'; tip.textContent = text;
    document.body.appendChild(tip);
    const r = btn.getBoundingClientRect();
    tip.style.left = (r.left + r.width / 2) + 'px';
    tip.style.top = (r.top - 8) + 'px';
    if (ms) setTimeout(()=>tip.remove(), ms);
    return tip;
  }
  let seen = false; try { seen = localStorage.getItem('sg-fab-tips-seen') === '1'; } catch(e){}
  if (!seen){
    setTimeout(()=>{
      showFabTip(document.getElementById('addFab'), 'Добавить объект на участок', 2600);
      setTimeout(()=>showFabTip(document.getElementById('chatFab'), 'Чат с садоводом: посадка словами', 2600), 2800);
      setTimeout(()=>{ try { localStorage.setItem('sg-fab-tips-seen','1'); } catch(e){} }, 5600);
    }, 1200);
  }
  ['#addFab','#chatFab','#undoFab','#redoFab'].forEach(sel=>{
    const btn = document.querySelector(sel); if (!btn) return;
    let t = 0, tip = null;
    btn.addEventListener('touchstart', ()=>{ t = setTimeout(()=>{ tip = showFabTip(btn, btn.getAttribute('aria-label') || '', 0); }, 450); }, { passive:true });
    const clear = ()=>{ clearTimeout(t); if (tip){ setTimeout(()=>tip.remove(), 900); tip = null; } };
    btn.addEventListener('touchend', clear);
    btn.addEventListener('touchcancel', clear);
    btn.addEventListener('touchmove', ()=>{ clearTimeout(t); }, { passive:true });
  });
})();
/* --- 3.25.2: пузырьковые подсказки меню --- */
(function menuTips(){
  const SEL = '#mMenuSheet [data-tip]';
  let tip = null, pressT = 0, swallow = false, longFired = false, hideT = 0;
  function hideTip(){ clearTimeout(hideT); if (tip){ tip.remove(); tip = null; } }
  function scheduleHide(ms){ clearTimeout(hideT); hideT = setTimeout(hideTip, ms); }
  function showTip(el){
    hideTip();
    tip = document.createElement('div');
    tip.className = 'fab-tip';
    tip.textContent = el.getAttribute('data-tip') || '';
    document.body.appendChild(tip);
    const r = el.getBoundingClientRect();
    const half = (tip.offsetWidth || 200) / 2;
    const cx = Math.max(half + 8, Math.min(window.innerWidth - half - 8, r.left + r.width / 2));
    tip.style.left = cx + 'px';
    if (r.top > 96){ tip.style.top = (r.top - 8) + 'px'; }
    else { tip.style.top = (r.bottom + 8) + 'px'; tip.classList.add('below'); }
  }
  document.addEventListener('pointerover', (e)=>{ if (e.pointerType !== 'mouse') return; const el = e.target.closest(SEL); if (el) showTip(el); });
  document.addEventListener('pointerout',  (e)=>{ if (e.pointerType !== 'mouse') return; if (e.target.closest(SEL)) hideTip(); });
  document.addEventListener('touchstart', (e)=>{
    const el = e.target.closest(SEL); if (!el) return;
    longFired = false; swallow = false; clearTimeout(pressT);
    pressT = setTimeout(()=>{ showTip(el); longFired = true; swallow = true; }, 450);
  }, { passive:true });
  document.addEventListener('touchmove', ()=>{ clearTimeout(pressT); if (!longFired) hideTip(); }, { passive:true });
  document.addEventListener('touchend', ()=>{ clearTimeout(pressT); if (longFired) scheduleHide(3000); else hideTip(); }, { passive:true });
  document.addEventListener('touchcancel', ()=>{ clearTimeout(pressT); if (longFired) scheduleHide(3000); else hideTip(); }, { passive:true });
  document.addEventListener('click', (e)=>{
    if (swallow){ swallow = false; longFired = false; e.stopPropagation(); e.preventDefault(); scheduleHide(3000); return; }
    if (e.target.closest(SEL) || !e.target.closest('#mMenuSheet')) hideTip();
  }, true);
  const panel = document.querySelector('#mMenuSheet .m-sheet-panel');
  if (panel) panel.addEventListener('scroll', hideTip, { passive:true });
  document.addEventListener('focusin',  (e)=>{ const el = e.target.closest(SEL); if (el) showTip(el); });
  document.addEventListener('focusout', (e)=>{ if (e.target.closest(SEL)) hideTip(); });
})();
/* --- 3.25.6: липкая пилюля «Закрыть» --- */
;(function initModalCloseBar(){
  function pinModalClose(modal){
    if (!modal) return;
    var btn = modal.querySelector('.modal-head .m-close');
    if (!btn) return;
    var bar = modal.querySelector('.modal-closebar');
    if (!bar){ bar = document.createElement('div'); bar.className = 'modal-closebar'; modal.appendChild(bar); }
    if (btn.parentElement !== bar) bar.appendChild(btn);
  }
  var ids = ['compatModal', 'historyModal'];
  for (var i = 0; i < ids.length; i++){
    (function(id){
      var modal = document.getElementById(id);
      if (!modal) return;
      pinModalClose(modal);
      if (window.MutationObserver){
        new MutationObserver(function(){ pinModalClose(modal); }).observe(modal, { childList: true });
      }
    })(ids[i]);
  }
  pinModalClose(document.querySelector('#schemeSettingsOverlay .modal'));
})();
/* --- обучение, книга отзывов --- */
const tutorialView = createTutorialView({ slides: tutorialSlides });
on('tutorialBtn', function(){ if (!tutorialSlides.length){ showToast('Обучение не загрузилось — проверьте data/tutorial.json'); return; } tutorialView.open(0); });
const guestbookView = createGuestbookView({ overlay: document.getElementById('guestbookOverlay'), panel: document.getElementById('gbPanel'), getDiagnostics: ()=>`версия ${APP_VERSION}; объектов: ${scheme.objects.length}; культур: ${scheme.objects.filter(o=>o.culture).length}; браузер: ${navigator.userAgent}`, notify: m=>showToast(m) });
on('guestbookBtn', function(){ ensureGbBg(); guestbookView.open(); setTimeout(()=>{ injectGbMetrics(); injectGbConsent(); }, 80); });
on('gbClose', function(){ guestbookView.close(); });
/* --- 3.29.2 + 3.52: Политика v1.1 и версионированное согласие --- */
on('privacyBtn', function(){ window.open('privacy.html', '_blank', 'noopener'); });
/* --- 3.57: согласие Политики v1.1 + метрики модератора — модуль core/gbPrivacy.js; обёртки сохраняют точки вызова --- */
const gbPrivacyApi = createGbPrivacy({
  getGuestbookView: ()=>guestbookView,
  trackGoal,
  showToast
});
gbPrivacyApi.init();
function gbConsentSessionKey(){ return gbPrivacyApi.consentSessionKey(); }
function logGbConsent(){ gbPrivacyApi.logConsent(); }
function injectGbConsent(){ gbPrivacyApi.injectConsent(); }
function injectGbMetrics(){ gbPrivacyApi.injectMetrics(); }
function gbModeratorWanted(){ return gbPrivacyApi.moderatorWanted(); }
function setGbModerator(on){ gbPrivacyApi.setModerator(on); }   // 3.72: нужна ctx.setModeratorFlag в pwaUi (?mod=1)
/* --- 3.27.1: фон Книги отзывов лениво --- */
const gbBg = document.getElementById('guestbookBg');
function ensureGbBg(){
  if (!gbBg) return;
  const isMob = window.matchMedia && window.matchMedia('(max-width:900px)').matches;
  if (isMob){ gbBg.removeAttribute('src'); return; }
  if (!gbBg.getAttribute('src')) gbBg.setAttribute('src','gb.webp');
}
function fixRelativeImages(root){ (root||document).querySelectorAll('img[src^="/"]').forEach(im=>im.setAttribute('src', im.getAttribute('src').replace(/^\/\//,''))); }
fixRelativeImages(document);
const plantsBody = document.getElementById('screen-plants-body');
if (plantsBody && window.MutationObserver) new MutationObserver(()=>fixRelativeImages(plantsBody)).observe(plantsBody, { childList:true, subtree:true });
/* --- 3.64: мобильный каркас — модуль ui/mobileShell.js; обёртка нужна PWA-обработчику установки --- */
const shellApi = createMobileShell({ getHistory: ()=>history });
shellApi.init();

/* --- 3.84.21: МОБИЛЬНЫЕ УПРОЩЕНИЯ (≤900px), консолидированный блок: шапка без версии и подписи «Меню»;
      таб-бар 4 равные вкладки; «Клумба» в шторке «+» общей пилюлей; на объектах схемы — ТОЛЬКО иконки
      культур/типов и предупреждения о несовместимости: фазы/компаньоны/сидераты/цветение скрываются
      по исключению разрешённых use-href + визуальный фолбэк для кругов без use; переразметка наблюдателем
      ПОСЛЕ decorateBadges. Десктоп не тронут: .mob-hide/.mob-pill живут только под media-query --- */
(function mobileOnly38421(){
  const st = document.createElement('style'); st.id = 'sg-mob-38421';
  st.textContent =
    '@media (max-width:900px){' +
    '.mob-hide{display:none!important}' +
    '.mob-pill{display:flex!important;align-items:center!important;gap:12px!important;width:100%!important;box-sizing:border-box!important;' +
    'padding:14px 16px!important;margin:0 0 10px!important;border:none!important;border-radius:14px!important;background:#F7F9FC!important;' +
    'box-shadow:none!important;font:700 16px Manrope,sans-serif!important;color:#3F3E3A!important;text-align:left!important}' +
    '.mob-pill svg{width:22px!important;height:22px!important;flex:none!important}' +
    '.obj::before,.obj::after,.obj *::before,.obj *::after{display:none!important;content:""!important}' +   // 3.84.23: кольца/точки-псевдоэлементы на объектах гасятся только на мобильном
    '}';
  document.head.appendChild(st);
  function narrow(){ return !!(window.matchMedia && window.matchMedia('(max-width:900px)').matches); }

  /* 1) Шапка: пилюля версии и подпись «Меню» — под .mob-hide (бургер остаётся; версия дублируется в Меню) */
  const av = document.getElementById('appVersion');
  if (av){
    const pill = av.parentElement;
    const target = (pill && pill !== av && (pill.textContent || '').trim() === (av.textContent || '').trim()) ? pill : av;
    target.classList.add('mob-hide');
  }
  const menuBtn = document.getElementById('menuBtn') ||
    Array.from(document.querySelectorAll('button')).find(b => /меню/i.test((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')));
  if (menuBtn){
    Array.from(menuBtn.childNodes).forEach(n => {
      if (n.nodeType === 3){
        if (/меню/i.test(n.textContent || '')){ const s = document.createElement('span'); s.className = 'mob-hide'; menuBtn.insertBefore(s, n); s.appendChild(n); }
      } else if (n.nodeType === 1){
        const tag = String(n.tagName).toLowerCase();
        if (tag !== 'svg' && tag !== 'img' && !n.querySelector('svg,img') && /меню/i.test(n.textContent || '')) n.classList.add('mob-hide');
      }
    });
    if (!menuBtn.getAttribute('aria-label')) menuBtn.setAttribute('aria-label', 'Меню');
  }

  /* 2) Бейджи: скрываем всё, что не разрешено (иконки культур/типов и предупреждения) */
  const TYPE_ICON = { building:'si-house', greenhouse:'si-greenhouse', bed:'si-bed', tree:'si-tree', bush:'si-bush', flowerbed:'si-flowerbed-cap' };
  const WARN_HREF = new Set(['si-warning', 'si-noEntry', 'si-compatibility', 'si-compatGood']);
  function expectedHrefs(o){
    const set = new Set();
    const cultures = o.type === 'greenhouse' ? (o.greenhouseBedCultures || []).filter(Boolean) : (o.culture ? [o.culture] : []);
    cultures.forEach(c => { const id = cropIconId(c); if (id) set.add(id); });
    const t = TYPE_ICON[o.type];
    if (t){ set.add(t); if (t === 'si-flowerbed-cap') set.add('si-flowerbed'); }
    return set;
  }
  function isWarnEl(el){
    const cls = String((el.getAttribute && el.getAttribute('class')) || '');
    if (/warn|bad|alert|incompat|danger/i.test(cls)) return true;
    const u = el.querySelector ? el.querySelector('use') : null;
    if (!u) return false;
    return WARN_HREF.has((u.getAttribute('href') || u.getAttribute('xlink:href') || '').replace('#', ''));
  }
  function markBadges(){   // 3.84.22: скрытие по исключению — защищаем только цепочки иконок культур/типов и предупреждений
    const box = document.getElementById('plotBox') || document.getElementById('plot');
    if (!box) return;
    box.querySelectorAll('.mob-hide').forEach(el => el.classList.remove('mob-hide'));   // снятие старых меток (клумбы/десктоп/чистка)
    if (!narrow()) return;
    box.querySelectorAll('.obj').forEach(oEl => {
      const o = scheme.objects.find(x => x.id === Number(oEl.dataset.id));
      if (!o) return;
      const keep = expectedHrefs(o);
      const prot = new Set();   // множество защищённых узлов: от каждого разрешённого use вверх до .obj
      oEl.querySelectorAll('use').forEach(u => {
        const href = (u.getAttribute('href') || u.getAttribute('xlink:href') || '').replace('#', '');
        const cls = String(((u.closest('[class]') || {}).className) || '');
        if (keep.has(href) || WARN_HREF.has(href) || /warn|bad|alert|incompat|danger/i.test(cls)){
          let cur = u;
          while (cur && cur !== oEl){ prot.add(cur); cur = cur.parentElement; }
        }
      });
        Array.from(oEl.querySelectorAll('*')).forEach(el => {   // 3.84.23: фолбэк ловит инлайн-svg без use и любые крашеные круги/кольца
          if (prot.has(el)) return;
          const r = el.getBoundingClientRect();
          if (!r.width || r.width > 34 || !r.height || r.height > 34) return;
          const tag = String(el.tagName).toLowerCase();
          const hasUse = !!(el.querySelector && el.querySelector('use'));
          const cs = getComputedStyle(el);
          const round = cs.borderRadius.indexOf('%') !== -1 || parseFloat(cs.borderRadius) >= 6;
          const painted = (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') ||
                          parseFloat(cs.borderTopWidth) > 0 || cs.backgroundImage !== 'none';
          const hide = (tag === 'svg' && !hasUse) || (round && painted);   // инлайн-значок ИЛИ круг/кольцо с фоном, рамкой или градиентом
          if (hide) el.classList.add('mob-hide');
        });
    });
  }
  window.__mobBadgeDebug = function(){   // диагностика: что найдено/скрыто в каждом объекте
    const out = [];
    (document.getElementById('plotBox') || document).querySelectorAll('.obj').forEach(oEl => {
      out.push({
        id: oEl.dataset.id,
        uses: Array.from(oEl.querySelectorAll('use')).map(u => (u.getAttribute('href') || u.getAttribute('xlink:href') || '').replace('#', '')),
        hidden: Array.from(oEl.querySelectorAll('.mob-hide')).map(el => el.tagName + ':' + (el.getAttribute('class') || ''))
      });
    });
    return out;
  };
  let mobRaf = 0;
  function scheduleMark(){ if (mobRaf) return; mobRaf = requestAnimationFrame(() => { mobRaf = 0; markBadges(); }); }
  const box0 = document.getElementById('plotBox') || document.getElementById('plot');
  if (box0 && window.MutationObserver) new MutationObserver(scheduleMark).observe(box0, { childList: true, subtree: true });   // после decorateBadges и каждой перерисовки

  /* 3) Шторка «+»: «Клумба» точным текстом — пилюлей как соседи */
  function pillFlowerbed(){
    Array.from(document.querySelectorAll('button, [role="button"]')).forEach(b => {
      const t = (b.textContent || '').replace(/\s+/g, ' ').trim();
      if (/^клумба$/i.test(t)) b.classList.add('mob-pill');
    });
  }

  /* 4) Таб-бар: 4 равные вкладки в ширине экрана (инлайн, мобильный, со сбросом на десктопе) */
  const __tabSaved = new Map();
  function tabStyle(el, props){
    if (!el) return;
    let m = __tabSaved.get(el);
    if (!m){ m = new Map(); __tabSaved.set(el, m); }
    Object.keys(props).forEach(k => { if (!m.has(k)) m.set(k, el.style[k] || ''); el.style[k] = props[k]; });
  }
  function resetTab(){
    __tabSaved.forEach((m, el) => { m.forEach((old, k) => { if (old) el.style[k] = old; else el.style.removeProperty(k); }); });
    __tabSaved.clear();
  }
  function fixTabBar(){
    if (!narrow()){ resetTab(); return; }
    const tabs = Array.from(document.querySelectorAll('button')).filter(b =>
      ['Схема','Растения','Календарь','Статистика'].includes((b.textContent || '').replace(/\s+/g, '').trim()));
    if (tabs.length < 4) return;
    let bar = tabs[0].parentElement;
    while (bar && !tabs.every(t => bar.contains(t))) bar = bar.parentElement;
    if (!bar) return;
    if (Array.from(bar.children).every(ch => ch.tagName === 'BUTTON')) tabStyle(bar, { display: 'flex', flexWrap: 'nowrap', gap: '4px', alignItems: 'stretch' });
    tabStyle(bar, { position: 'fixed', left: '8px', right: '8px', transform: 'none', marginLeft: '0', marginRight: '0', width: 'auto', maxWidth: 'calc(100vw - 16px)', boxSizing: 'border-box' });
    tabs.forEach(b => tabStyle(b, { flex: '1 1 0', minWidth: '0', boxSizing: 'border-box', padding: '6px 2px', fontSize: '10px', lineHeight: '1.05', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }));
  }

  function applyAll(){ markBadges(); pillFlowerbed(); fixTabBar(); }
  applyAll();
  const _sr21 = schemeView.render.bind(schemeView);
  schemeView.render = function(){ const r = _sr21.apply(this, arguments); scheduleMark(); return r; };
  window.addEventListener('resize', () => { clearTimeout(window.__mob21T); window.__mob21T = setTimeout(applyAll, 200); });
  document.addEventListener('click', () => { if (!narrow()) return; [150, 400, 900].forEach(t => setTimeout(pillFlowerbed, t)); setTimeout(scheduleMark, 150); }, true);
})();

/* --- 3.84.25: нормализация размера иконок кнопок тулбара «Схемы» (только ≤900px; десктоп не тронут) --- */
(function toolbarIconNormalize(){
  const iso = document.getElementById('isoBtn');
  const bar = iso && iso.parentElement;   // контейнер тулбара: 3D / Совместимость / Настройки / Советчик / регион-пилюля
  if (!bar) return;
  bar.classList.add('sg-scheme-toolbar');   // маркер без правки index.html и без опоры на id кнопок (зонд: #settingsBtn отсутствует)
  // эмодзи-иконки (зонд: si-advisor нет в спрайте → «Советчик» рисует эмодзи) оборачиваем в span.btn-emoji:
  // на десктопе span инертен, размер задаётся только под media-query
  bar.querySelectorAll('button').forEach(b => {
    Array.from(b.childNodes).forEach(n => {
      if (n.nodeType === 3 && /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u.test(n.textContent || '')){
        if (n.parentElement && n.parentElement.classList.contains('btn-emoji')) return;
        const s = document.createElement('span'); s.className = 'btn-emoji';
        b.insertBefore(s, n); s.appendChild(n);
      }
    });
  });
  if (document.getElementById('sg-toolbar-icon-css')) return;
  const st = document.createElement('style'); st.id = 'sg-toolbar-icon-css';
  st.textContent =
    '@media (max-width:900px){' +
    '.sg-scheme-toolbar button svg{width:20px;height:20px;flex:none}' +          // фикс-бокс вместо em/атрибутов: одинаково на телефоне и в эмуляции
    '.sg-scheme-toolbar .btn-emoji{font-size:20px;line-height:1;display:inline-block;vertical-align:-4px}' +   // эмодзи-иконки в тот же визуальный кегль
    '}';
  document.head.appendChild(st);
})();

/* --- 3.84.29: компенсация недо-заполненного глифа si-compatibility ВО ВСЕХ потребителях
      (кнопка тулбара, заголовок модалки «Совместимость и севооборот», строки «Соседи» карточек):
      bbox контента измеряется оффскрин-клоном символа, трансформ ставится каждому svg с use
      на проблемный символ; центрирование t = O − k·c; только ≤900px, на десктопе трансформы снимаются --- */
(function mobCompatGlyphFitAll(){
  const IDS = ['si-compatibility'];
  const MEAS = new Map();
  function measure(sym, vb){
    const ns = 'http://www.w3.org/2000/svg';
    const host = document.createElementNS(ns, 'svg');
    host.setAttribute('width', vb[2]); host.setAttribute('height', vb[3]);
    host.setAttribute('viewBox', vb.join(' '));
    host.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden';   // рендерится, но не виден: getBBox надёжен
    const g = document.createElementNS(ns, 'g');
    const clone = sym.cloneNode(true);
    while (clone.firstChild) g.appendChild(clone.firstChild);
    host.appendChild(g);
    document.body.appendChild(host);
    let bb = null;
    try { bb = g.getBBox(); } catch(e){ bb = null; }
    host.remove();
    return (bb && bb.width > 0 && bb.height > 0) ? bb : null;
  }
  function ensureMeasure(id){
    if (MEAS.has(id)) return MEAS.get(id);
    const sym = document.getElementById(id);
    if (!sym){ MEAS.set(id, null); return null; }
    const vb = (sym.getAttribute('viewBox') || '0 0 24 24').trim().split(/[\s,]+/).map(Number);
    if (vb.length !== 4 || !vb[2] || !vb[3]){ MEAS.set(id, null); return null; }
    const bb = measure(sym, vb);
    if (!bb){ MEAS.set(id, null); return null; }
    const side = Math.max(bb.width, bb.height);
    const k = Math.min(3, Math.max(1, Math.min(vb[2], vb[3]) / side));
    const m = { k: k, vb: vb, cx: bb.x + bb.width / 2, cy: bb.y + bb.height / 2 };
    MEAS.set(id, m);
    return m;
  }
  function fitSvg(svg){
    if (svg.dataset.mobFit) return;
    const u = svg.querySelector('use');
    if (!u) return;
    const href = (u.getAttribute('href') || u.getAttribute('xlink:href') || '').replace('#', '');
    if (IDS.indexOf(href) === -1) return;
    const m = ensureMeasure(href);
    if (!m || m.k <= 1.15){ svg.dataset.mobFit = 'skip'; return; }   // глиф заполняет кадр — компенсация не нужна
    const r = svg.getBoundingClientRect();
    const w = r.width || 20, h = r.height || 20;
    const cxPx = (m.cx - m.vb[0]) * (w / m.vb[2]);
    const cyPx = (m.cy - m.vb[1]) * (h / m.vb[3]);
    const tx = w / 2 - m.k * cxPx, ty = h / 2 - m.k * cyPx;   // t = O − k·c: центр контента → центр бокса
    svg.style.transformOrigin = '0 0';
    svg.style.overflow = 'visible';
    svg.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + m.k.toFixed(2) + ')';
    svg.dataset.mobFit = '1';
  }
  function apply(){
    const narrowNow = !!(window.matchMedia && window.matchMedia('(max-width:900px)').matches);
    document.querySelectorAll('svg').forEach(svg => {
      if (!narrowNow){
        if (svg.dataset.mobFit === '1'){ svg.style.transform = ''; svg.style.overflow = ''; svg.dataset.mobFit = ''; }
        return;
      }
      fitSvg(svg);
    });
  }
  apply();
  window.addEventListener('resize', () => { clearTimeout(window.__mfaT); window.__mfaT = setTimeout(apply, 200); });
  document.addEventListener('click', () => {   // любая модалка может дорисовать svg с проблемным символом
    if (window.matchMedia && window.matchMedia('(max-width:900px)').matches) setTimeout(apply, 80);
  }, true);
  const modal = document.getElementById('compatModal');
  if (modal && window.MutationObserver) new MutationObserver(() => setTimeout(apply, 30)).observe(modal, { childList: true, subtree: true });
  window.__mobGlyphViewBox = function(id){   // помощник перманентной правки спрайта: корректный viewBox символа
    const sym = document.getElementById(id || 'si-compatibility');
    if (!sym) return 'symbol not found';
    const vb = (sym.getAttribute('viewBox') || '0 0 24 24').trim().split(/[\s,]+/).map(Number);
    const bb = measure(sym, vb);
    if (!bb) return 'bbox unavailable';
    const pad = Math.max(bb.width, bb.height) * 0.06;
    return (bb.x - pad).toFixed(2) + ' ' + (bb.y - pad).toFixed(2) + ' ' + (bb.width + pad * 2).toFixed(2) + ' ' + (bb.height + pad * 2).toFixed(2);
  };
})();

/* --- 3.84.42: мобильная шапка (генерация): брендовый шрифт/цвет надписи восстановлены
      (углублённый детект оригинала + фолбэк Neucha), выравнивание низа ростка с низом букв
      с пересчётом после загрузки веб-шрифта (document.fonts.ready) и ограничением подъёма;
      строка 2: пилюля ревизии слева … «Меню» справа; десктоп = исходная шапка без изменений --- */
(function mobileHeaderRebuild38442(){
  const st = document.createElement('style'); st.id = 'sg-mob-hdr-38442';
  st.textContent =
    '.sg-mob-header{display:none}' +
    '@media (max-width:900px){' +
    '.sgmh-orig{display:none!important}' +
    '.sg-mob-header{display:block;position:relative;padding:4px 0 6px;box-sizing:border-box;max-width:100vw}' +
    '.sg-mob-header::after{content:"";position:absolute;left:10px;right:10px;bottom:0;height:2px;border-radius:2px;' +
    'background:linear-gradient(90deg,rgba(138,155,110,0),rgba(138,155,110,.45) 30%,rgba(215,149,172,.40) 70%,rgba(138,155,110,0))}' +
    '.sgmh-row1{display:flex;align-items:flex-end;gap:8px;margin:0;padding:0}' +
    '.sgmh-logo{line-height:0}' +
    '.sgmh-logo svg,.sgmh-logo img{width:30px;height:30px;display:inline-block}' +
    '.sgmh-title{font-family:Neucha,"Comic Sans MS",cursive;color:#64754E;' +   // 3.84.42: брендовый фолбэк, если оригинал не найден; инлайн-копия оригинала перекроет
    'font-size:clamp(18px,5.2vw,22px);line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
    '.sgmh-row2{display:flex;align-items:flex-end;gap:10px;margin:2px 0 0;padding:0}' +
    '.sgmh-ver{border:none;cursor:pointer;font:700 10px/1 Manrope,sans-serif;letter-spacing:.2px;padding:4px 8px;border-radius:999px;align-self:flex-end}' +
    '.sgmh-ver.season-spring{background:rgba(126,164,84,.16);color:#4E6B3A}' +
    '.sgmh-ver.season-summer{background:rgba(138,155,110,.18);color:#5E7247}' +
    '.sgmh-ver.season-autumn{background:rgba(232,160,92,.18);color:#8A5A2B}' +
    '.sgmh-ver.season-winter{background:rgba(126,147,184,.16);color:#46587A}' +
    '.sgmh-menu{margin-left:auto;display:inline-flex;align-items:center;gap:8px;align-self:flex-end}' +
    '.sgmh-menu svg,.sgmh-menu img{width:20px;height:20px;flex:none}' +
    '}';
  document.head.appendChild(st);
  function narrow(){ return !!(window.matchMedia && window.matchMedia('(max-width:900px)').matches); }
  const menuBtnOrig = document.getElementById('menuBtn') ||
    Array.from(document.querySelectorAll('button')).find(b => /меню/i.test((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')));
  if (!menuBtnOrig) return;
  // исходный контейнер шапки целиком: <header> или подъём до верхнеуровневого блока body
  let origHeader = menuBtnOrig.closest('header');
  if (!origHeader){
    origHeader = menuBtnOrig;
    while (origHeader.parentElement && origHeader.parentElement !== document.body) origHeader = origHeader.parentElement;
  }
  const norm = s => (s || '').replace(/\s+/g, ' ').trim();
  // 3.84.42: оригинал имени = самый глубокий элемент, СОДЕРЖАЩИЙ имя (не только точное совпадение);
  // фолбэк — любой элемент шапки с Neucha в computed-шрифте
  const cands = Array.from(origHeader.querySelectorAll('*')).filter(el => norm(el.textContent).toLowerCase().indexOf('умный садовод') !== -1);
  let titleOrig = cands.find(el => !cands.some(o => o !== el && el.contains(o))) || null;
  if (!titleOrig) titleOrig = Array.from(origHeader.querySelectorAll('*')).find(el => /neucha/i.test(getComputedStyle(el).fontFamily)) || null;
  const logoOrig = Array.from(origHeader.querySelectorAll('svg,img')).find(el => !menuBtnOrig.contains(el)) || null;
  // --- собираем нашу шапку ---
  const hdr = document.createElement('div'); hdr.className = 'sg-mob-header';
  const row1 = document.createElement('div'); row1.className = 'sgmh-row1';
  const logo = document.createElement('span'); logo.className = 'sgmh-logo';
  if (logoOrig) logo.innerHTML = logoOrig.outerHTML;   // клон ростка из исходной шапки
  const title = document.createElement('span'); title.className = 'sgmh-title';
  title.textContent = 'Умный садовод';
  if (titleOrig){
    const tcs = getComputedStyle(titleOrig);
    title.style.fontFamily = tcs.fontFamily; title.style.fontWeight = tcs.fontWeight;
    title.style.fontStyle = tcs.fontStyle; title.style.color = tcs.color;   // бренд-шрифт и цвет оригинала
  }
  row1.appendChild(logo); row1.appendChild(title);
  const row2 = document.createElement('div'); row2.className = 'sgmh-row2';
  const mo = new Date().getMonth();
  const season = (mo >= 2 && mo <= 4) ? 'spring' : (mo >= 5 && mo <= 7) ? 'summer' : (mo >= 8 && mo <= 10) ? 'autumn' : 'winter';
  const ver = document.createElement('button'); ver.type = 'button';
  ver.className = 'sgmh-ver season-' + season;
  ver.textContent = 'v' + APP_VERSION;
  ver.setAttribute('aria-label', 'Ревизия приложения — история версий');
  const menu = document.createElement('button'); menu.type = 'button';
  menu.className = (menuBtnOrig.className || '') + ' sgmh-menu';   // класс оригинала = прежний вид кнопки
  const burger = menuBtnOrig.querySelector('svg,img');
  menu.innerHTML = (burger ? burger.outerHTML : '') + '<span class="sgmh-menu-label">Меню</span>';   // иконка слева от подписи
  menu.setAttribute('aria-label', 'Меню');
  row2.appendChild(ver); row2.appendChild(menu);
  hdr.appendChild(row1); hdr.appendChild(row2);
  // вставляем соседом перед исходной шапкой и скрываем её целиком на мобильном
  origHeader.parentElement.insertBefore(hdr, origHeader);
  origHeader.classList.add('sgmh-orig');
  // --- низ ростка = низ букв: зазор «низ строкового бокса → базовая линия» по метрикам ЗАГРУЖЕННОГО шрифта ---
  function alignLogo(){
    if (!narrow()) return;
    const cs = getComputedStyle(title);
    const fs = parseFloat(cs.fontSize) || 20;
    const lhRaw = parseFloat(cs.lineHeight);
    const lh = isNaN(lhRaw) ? fs : lhRaw;
    let gap = fs * 0.18;   // фолбэк без canvas-метрик
    try {
      const c = document.createElement('canvas').getContext('2d');
      c.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      const m = c.measureText('Умный садовод');
      if (m && m.fontBoundingBoxAscent != null && m.fontBoundingBoxDescent != null){
        gap = m.fontBoundingBoxDescent + (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2;
      }
    } catch(e){}
    gap = Math.max(0, Math.min(gap, fs * 0.3));   // 3.84.42: ограничение подъёма — защита от метрик фолбэка
    logo.style.marginBottom = Math.round(gap) + 'px';
  }
  alignLogo();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => alignLogo());   // 3.84.42: пересчёт после загрузки Neucha
  setTimeout(alignLogo, 300);
  window.addEventListener('resize', () => { clearTimeout(window.__mh42T); window.__mh42T = setTimeout(alignLogo, 200); });   // кегль clamp меняется с шириной
  menu.addEventListener('click', () => { menuBtnOrig.click(); });   // прокси открывает то же меню
  ver.addEventListener('click', () => {
    const hb = document.getElementById('historyBtn') || document.querySelector('[data-mact="historyBtn"]');
    if (hb) hb.click(); else showToast('Ревизия ' + ver.textContent + ' · история версий — в Меню');
  });
})();

function mCloseSheets(){ shellApi.closeSheets(); }   // hoisted: вызывается из installBtn-обработчика
/* --- 3D и обёртка рендера --- */
let isoOn = false;
const isoView = createIsoView({ scheme, plants, onSelect: id=>schemeView.selectAndShow(id) });
const _schemeRender = schemeView.render.bind(schemeView);
schemeView.render = function(){ _schemeRender(); if (isoOn) isoView.render(); fixBadges(); sideratesApi.decorateBadges(); companionsApi.decorateBadges(); demoHintSync(); };   // 3.84.19: моб-разметка бейджей — ПОСЛЕ decorateBadges, иначе значки переживают скрытие
const isoBtn = document.getElementById('isoBtn');
const plotWrap = document.getElementById('plotWrap');
const isoWrap = document.getElementById('isoWrap');
function setIsoLabel(){ if (isoBtn) isoBtn.textContent = isoOn ? '2D' : '3D'; }
setIsoLabel();
if (isoBtn) isoBtn.addEventListener('click', function(){ isoOn=!isoOn; if (plotWrap) plotWrap.classList.toggle('hidden', isoOn); if (isoWrap) isoWrap.classList.toggle('hidden', !isoOn); setIsoLabel(); if (isoOn) isoView.render(); });
/* --- bottom-sheet заголовок настроек --- */
(function injectOpsHead(){
  const panel = document.getElementById('objPanel'); if (!panel || panel.querySelector('.ops-head')) return;
  const head = document.createElement('div'); head.className='ops-head';
  head.innerHTML = '<span>Настройки объекта</span><button type="button" id="opClose" aria-label="Закрыть настройки">✕</button>';
  panel.prepend(head);
  head.addEventListener('click', (e)=>{ if (e.target.closest('#opClose')) { if (typeof schemeView.closePanel==='function') schemeView.closePanel(); else panel.classList.add('hidden'); } });
})();
function fixBadges(){
  const box = document.getElementById('plotBox'); if (!box) return;
  box.querySelectorAll('.obj').forEach(o=>{ const w=o.offsetWidth, h=o.offsetHeight; const ultra=(w<20||h<20); const tiny=!ultra&&(w<34||h<34); o.classList.toggle('obj-tiny', tiny); o.classList.toggle('obj-ultra', ultra); });
}
let schemeHooksRaf = 0;
function scheduleSchemeHooks(){ if (schemeHooksRaf) return; schemeHooksRaf = requestAnimationFrame(()=>{ schemeHooksRaf=0; try { fixBadges(); } catch(e){} }); }
document.addEventListener('click', scheduleSchemeHooks);
document.addEventListener('pointerup', scheduleSchemeHooks);
/* --- защита теплицы + вибро + достижения + цель add_object + квест d2 --- */
(function guardGreenhouse(){
  const _add = schemeView.addObject.bind(schemeView);
  schemeView.addObject = function(type){
    const obj=_add(type);
    if (obj) {
      vibrate(15);
      trackGoal('add_object', { type });
      maybeUnlockAchievements();
      questApi.questFlag('ownObject', 1);
      if (type==='greenhouse'){
        if (!obj.greenhouseBedCount) obj.greenhouseBedCount=1;
        if (!Array.isArray(obj.greenhouseBedCultures)) obj.greenhouseBedCultures=[null];
        if (!Array.isArray(obj.greenhouseBedPlantingDates)) obj.greenhouseBedPlantingDates=[null];
        if (!Array.isArray(obj.greenhouseBedPhases)) obj.greenhouseBedPhases=[null];
      }
    }
    return obj;
  };
})();
/* --- общий селектор выделенного объекта (нужен модулям компаньонов/сидератов) --- */
function getSelectedObj(){
  let id = schemeView.selectedObjId;
  if (id == null){
    const el = document.querySelector('#plot .obj.selected');
    if (el && el.dataset && el.dataset.id != null) id = el.dataset.id;
  }
  if (id == null) return null;
  return scheme.objects.find(o=>o.id===Number(id)) || null;
}
/* --- перерисовка панели при изменениях (+3.43.4 согласование культура⊕сидерат через модуль) --- */
const opExtraEl = document.getElementById('opExtra');
if (opExtraEl) opExtraEl.addEventListener('change', (e)=>{
  sideratesApi.reconcileExclusion(getSelectedObj());
  const id = e.target && e.target.id;
  const cls = e.target && e.target.className;
  const isEstimate = (id === 'opPlantedCount' || id === 'opActualYield' || cls === 'opGhPlanted' || cls === 'opGhYield');
  if (!isEstimate) return;
  setTimeout(()=>{ try { schemeView.render(); } catch(e){} scheduleSchemeHooks(); maybeUnlockAchievements(); }, 0);
});
/* --- 3.50/3.51/3.53: инстанции модулей компаньонов и сидератов; init обоих после объявления констант --- */
function pruneFactMarks(bid, prefix){
  const store = scheme.completedTasks || {};
  Object.keys(store).forEach(k=>{
    const p = k.split('|');
    if (p[1] === String(bid) && p.slice(2).join('|').startsWith(prefix)) delete store[k];
  });
}
function healFactMarks(){   // 3.53: факт-части — из модулей
  (scheme.objects||[]).forEach(o=>{
    scheme.completedTasks = scheme.completedTasks || {};
    sideratesApi.healMarks(o);
    companionsApi.healMarks(o);
  });
}
const companionsApi = createCompanions({
  getScheme: ()=>scheme,
  getStore: ()=> (scheme.completedTasks || (scheme.completedTasks = {})),
  getRegion: regionNow,
  getPlantsAll: ()=>PLANTS_ALL,
  getPlanting: ()=>planting,
  getCompat: ()=>compat,
  getCompatRulesRaw: ()=>compatRulesRaw,
  getSiderates: ()=>SIDERATES,
  getFilters: ()=>({ compOn: compFilterOn, sidOn: sidFilterOn }),
  getSelectedObj,
  injectSiderateRow: ()=>sideratesApi.injectRow(),
  annotateSiderateCards: ()=>sideratesApi.annotateCards(),
  ensureSiderateChip: ()=>sideratesApi.ensureChip(),
  commit: ()=>history.commit(),
  trackGoal,
  showToast,
  tsypaSay,
  unlock: maybeUnlockAchievements,
  gamify: gamifyTouch,
  autoNote: autoNoteFromTask,
  prune: pruneFactMarks,
  refreshCalendar: ()=>calendarView.render(),
  refreshAnalytics: ()=>{ if (statsTab === 'analytics') renderAnalytics(); }
});
const sideratesApi = createSiderates({
  getScheme: ()=>scheme,
  getStore: ()=> (scheme.completedTasks || (scheme.completedTasks = {})),
  getRegion: regionNow,
  getPlantsAll: ()=>PLANTS_ALL,
  getPlanting: ()=>planting,
  getPhases: ()=>phases,
  getCompat: ()=>compat,
  getCompanions: ()=>COMPANIONS,
  getSelectedObj,
  cropIconHTML,
  applyViewFilter: ()=>companionsApi.applyViewFilter(),
  prune: pruneFactMarks,
  commit: ()=>history.commit(),
  trackGoal,
  showToast,
  tsypaSay,
  unlock: maybeUnlockAchievements,
  gamify: gamifyTouch,
  autoNote: autoNoteFromTask,
  refreshCalendar: ()=>calendarView.render(),
  refreshAnalytics: ()=>{ if (statsTab === 'analytics') renderAnalytics(); }
});
companionsApi.init();
sideratesApi.init();
/* --- 3.50/3.51: фильтры каталога (флаги в main, применение в модуле компаньонов) --- */
document.addEventListener('click', (e)=>{
  const c = e.target.closest('[data-comp-filter]');
  const s = e.target.closest('[data-sid-filter]');
  if (c){ compFilterOn = !compFilterOn; if (compFilterOn) sidFilterOn = false; }
  else if (s){ sidFilterOn = !sidFilterOn; if (sidFilterOn) compFilterOn = false; }
  else { if (e.target.closest('.plants-type-btn')){ compFilterOn = false; sidFilterOn = false; } else return; }
  document.querySelectorAll('[data-comp-filter]').forEach(b=>b.classList.toggle('active', compFilterOn));
  document.querySelectorAll('[data-sid-filter]').forEach(b=>b.classList.toggle('active', sidFilterOn));
  companionsApi.applyViewFilter();
  trackGoal('filter_tag', { tag: s ? 'siderates' : (c ? 'companions' : 'type') });
});
document.addEventListener('click', (e)=>{   // 3.73: цель variety_added — клик по кнопке сорта в блоке «Популярные сорта» модалки культуры
  const b = e.target.closest('.vr-add[data-variety]');
  if (!b) return;
  const card = b.closest('.plant-detail, .plant-modal, .plant-card');
  const nameEl = card && card.querySelector('.plant-name, .plant-title');
  const culture = (nameEl && nameEl.textContent) || '';
  if (!culture) return;
  varietiesApi.trackAdded(culture, b.dataset.variety);
});
/* --- постер PNG --- */
on('exportBtn', async function(){
  const btn = document.getElementById('exportBtn');
  try {
    if (btn) { btn.disabled = true; btn.textContent = 'Рисуем постер…'; }
    showToast('Готовим постер…');
    await exportPosterPNG({ scheme, plants, phases, planting, compat, buildCalendar: buildCalendarW });
    showToast('Постер сохранён ✓');
    ensureProgress(scheme).counters.prints++; maybeUnlockAchievements();
    trackGoal('export_print_poster', { kind:'png' });
    questApi.questCheck();
  }
  catch(e){ console.error('exportPosterPNG:', e); showToast('Не удалось собрать постер'); }
  finally { if (btn) { btn.disabled = false; btn.textContent = 'Постер PNG'; } }
});
on('printBtn', async function(){
  try {
    showToast('Готовлю печатную версию…');
    await exportPrint({ scheme, plants, phases, planting, compat, buildCalendar: buildCalendarW, appVersion: APP_VERSION });
    ensureProgress(scheme).counters.prints++; maybeUnlockAchievements();
    trackGoal('export_print_poster', { kind:'print' });
    questApi.questCheck();
  }
  catch(e){ console.error('exportPrint:', e); showToast('Не удалось подготовить печать'); }
});
/* --- 3.60: предпросмотр открытки — модуль ui/shareCardPreview.js; sheetApi живёт внутри него --- */
const shareCardApi = createShareCardPreview({
  getScheme: ()=>scheme,
  getRegion: regionNow,
  ensureProgress,
  countCompanions: ()=>companionsApi.countAssigned(),
  showToast,
  trackGoal,
  onShared: ()=>{ ensureProgress(scheme).counters.prints++; maybeUnlockAchievements(); questApi.questCheck(); }
});
shareCardApi.init();
const sheetApi = shareCardApi.sheetApi;   // алиас для selftest и внешних проверок
/* --- 3.68: undo/redo клавиши и кнопки + capture resetViewOffset — модуль core/undoUi.js --- */
const undoUiApi = createUndoUi({
  getHistory: ()=>history,
  showToast,
  vibrate,
  resetViewOffset
});
undoUiApi.init();
/* --- 3.67: навигация экранов — модуль core/navUi.js; обёртка сохраняет все точки вызова showScreen --- */
const navApi = createNavUi({
  trackScreen,
  demoHintHide,
  refreshScheme: ()=>{ schemeView.render(); scheduleSchemeHooks(); },
  refreshCalendar: ()=>calendarView.render(),
  calendarPending: ()=>regionUiApi.isPending(),
  applyWxDeferred: ()=>setTimeout(()=>regionUiApi.applyWxToCalendar(false), 0),
  challengeTouch,
  trackGoal,
  refreshChat: ()=>chatView.render(),
  refreshPlants: ()=>{ plantsView.render(); fixRelativeImages(document); },
  refreshStats: ()=>{ updateStatsHead(); renderStatsCurrent(); },
  refreshTsypa: ()=>{ if (window.__tsypa) window.__tsypa.refresh(); },
  resetViewOffset,
  isFormEl,
  selectAndShow: (id)=>schemeView.selectAndShow(id)
});
navApi.init();
function showScreen(id){ navApi.showScreen(id); }   // hoisted: plantsView-гард, onOpenPlantCard, notesApi, launch-параметры, chatFab
document.addEventListener('change', function(e){
  const cb=e.target.closest('#screen-home-body input[data-task-key]');
  if (!cb) return;
  const key=cb.dataset.taskKey;
  if (!scheme.completedTasks) scheme.completedTasks={};
  if (cb.checked){ scheme.completedTasks[key]={ at: todayISO() }; gamifyTouch(1); window.dispatchEvent(new CustomEvent('sg-task-done',{detail:{}})); } else delete scheme.completedTasks[key];
  calendarView.render(); renderHomeBody(); if (statsTab==='analytics') renderAnalytics(); if (window.__tsypa) window.__tsypa.refresh();
});
/* --- 3.66: кнопки шапки и восстановление автосейва — модуль core/persistenceUi.js --- */
const persistenceApi = createPersistenceUi({
  getScheme: ()=>scheme,
  getStorage: ()=>storage,
  autosaveKey: AUTOSAVE_KEY,
  ensureProgress,
  unlock: maybeUnlockAchievements,
  trackGoal,
  showToast,
  recalcNextId,
  migrateSiderates: ()=>sideratesApi.migrateCultures(),
  healFacts: healFactMarks,
  syncRegionUI: (force)=>syncRegionUI(force),
  syncGlobalRegion: ()=>{ window.__sgRegion = regionNow(); },
  applyRegionToPlants,
  applyRegionPhases,
  refreshScheme: ()=>schemeView.render(),
  refreshCalendar: ()=>calendarView.render(),
  refreshTsypa: ()=>{ if (window.__tsypa) window.__tsypa.refresh(); },
  updateCompass: ()=>{ if (typeof updateCompass === 'function') updateCompass(); },
  commit: ()=>history.commit(),
  questCheck: ()=>questApi.questCheck(),
  applyScheme
});
persistenceApi.init();
/* --- 3.61: модалка настроек схемы + компас + пресеты — модуль ui/settingsUi.js; обёртка для applyScheme/load --- */
const settingsApi = createSettingsUi({
  syncRegionUI: (force)=>syncRegionUI(force),
  syncSettingsUI: ()=>{ if (schemeView && schemeView._syncSettingsUI) schemeView._syncSettingsUI(); }
});
settingsApi.init();
function updateCompass(){ settingsApi.updateCompass(); }   // hoisted: вызывается из applyScheme и колбэка loadBtn
/* --- 3.59: регион-UI — модуль core/regionUi.js; обёртки сохраняют точки вызова в main --- */
const regionUiApi = createRegionUi({
  getScheme: ()=>scheme,
  getRegion: regionNow,
  getRegionsData: ()=>regionsData,
  regionOptions: ()=>{ const list = regionList(regionsData); return (list && list.length >= 5) ? list : regionListFull(); },
  applyRegionToPlants,
  applyRegionPhases,
  commit: ()=>history.commit(),
  trackGoal,
  showToast,
  refreshCalendar: ()=>calendarView.render(),
  refreshPlants: ()=>plantsView.render(),
  refreshStatsOrHome: ()=>{ if (statsTab === 'analytics') renderAnalytics(); else renderHomeBody(); },
  questCheck: ()=>questApi.questCheck(),
  unlock: maybeUnlockAchievements,
  weatherRefresh: ()=>{ if (calendarView && typeof calendarView.refreshWeather === 'function' && navigator.onLine) calendarView.refreshWeather(); }
});
regionUiApi.init();

//* --- 3.84.4: CSS региона — ТОЛЬКО раскладка; визуал наследуется классом кнопки тулбара --- */
(function regionQuickCss(){
  if (document.getElementById('sg-region-quick-css')) return;
  const st = document.createElement('style'); st.id = 'sg-region-quick-css';
  st.textContent =
    '.region-quick{display:inline-flex;align-items:center;gap:8px}' +
    '.region-quick select{max-width:230px;cursor:pointer;text-align:left}' +
    '.region-quick select:focus-visible{outline:2px solid #8A9B6E;outline-offset:2px}' +
    '@media (max-width:900px){.region-quick select{max-width:150px}}';
  document.head.appendChild(st);
})();
/* --- 3.84.1: регион — единый источник истины и двусторонняя синхронизация двух селектов --- */
(function regionQuickSelect(){
  const iso = document.getElementById('isoBtn');
  const bar = iso ? iso.parentElement : document.getElementById('plotWrap');
  if (!bar) return;
  const wrap = document.createElement('label');
  wrap.className = 'region-quick';
  wrap.title = 'Регион: сезон, заморозки и набор культур';
  wrap.innerHTML = '<span class="rq-label">Регион</span><select id="regionQuickSelect" aria-label="Регион"></select>';   // 3.84.2: надпись перед списком — как в модалке настроек
  bar.insertBefore(wrap, iso);
  const sel = wrap.querySelector('#regionQuickSelect');
  function modalSel(){ return document.getElementById('regionSelect') || document.querySelector('#schemeSettingsOverlay select'); }   // 3.84.1: селект модалки настроек
  function options(){
    const list = regionList(regionsData) || [];
    const arr = list.length >= 5 ? list : regionListFull();
    sel.innerHTML = arr.map(r => '<option value="' + r.id + '">' + esc(r.name) + '</option>').join('');
  }
  function sync(){   // 3.84.1: оба селекта выставляются из ОДНОГО источника (scheme.regionId через regionNow)
    const r = regionNow();
    if (!r) return;
    sel.value = r.id;
    const ms = modalSel(); if (ms) ms.value = r.id;
  }
  // 3.84.4: визуал пилюли — от соседней кнопки тулбара: ей же класс (фон/шрифт/тени/hover-«нажатие»),
  // надписи «Регион» — её font и color; собственных hover-подсветок больше нет
  const ref = document.getElementById('isoBtn') || bar.querySelector('button');
  if (ref){
    if (ref.className) sel.className = ref.className + ' region-quick-select';
    const cs = getComputedStyle(ref);
    const lb = wrap.querySelector('.rq-label');
    if (lb){ lb.style.font = cs.font; lb.style.color = cs.color; }
  }
  options(); sync();
  sel.addEventListener('change', ()=>{
    scheme.regionId = sel.value;
    trackGoal('region_set', { region: sel.value, via: 'toolbar' });
    syncRegionUI();                                       // пайплайн regionUi + её селект
    const ms = modalSel(); if (ms) ms.value = sel.value;  // 3.84.1: жёсткая синхронизация модалки сразу
    window.__sgRegion = regionNow();
    applyRegionToPlants(); applyRegionPhases();
    schemeView.render(); calendarView.render();
    if (statsTab === 'analytics') renderAnalytics(); else renderHomeBody();
    if (plantsView && plantsView.render) plantsView.render();
    if (window.__tsypa) window.__tsypa.refresh();
    history.commit();
    maybeUnlockAchievements();
    questApi.questCheck();
    if (calendarView && typeof calendarView.refreshWeather === 'function' && navigator.onLine) calendarView.refreshWeather();
    showToast('Регион: ' + (regionNow().name || sel.value));
  });
  document.addEventListener('change', (e)=>{   // 3.84.1: смена региона в модалке (обработчик regionUi отработал раньше) → тулбар-селект следом
    const ms = modalSel();
    if (!ms || e.target !== ms) return;
    sel.value = ms.value;
  });
  const _rsync = regionUiApi.syncRegionUI.bind(regionUiApi);   // 3.84.1: программные синки (загрузка плана, демо, старт) обновляют оба селекта
  regionUiApi.syncRegionUI = function(force){ const r = _rsync(force); options(); sync(); alignStatsRegionChip(); return r; };   // 3.84.5
})();

function syncRegionUI(forceCity){ regionUiApi.syncRegionUI(forceCity); }
function applyWxToCalendar(force){ regionUiApi.applyWxToCalendar(force); }
/* --- 3.56: инстанс Советчика (core/advisor.js); пузырь и делегаты — в модуле --- */
const advisorApi = createAdvisor({
  getScheme: ()=>scheme,
  getPlants: ()=>plants,
  getRegion: regionNow,
  adviceFor,
  isBedFinished: (o)=>sideratesApi.isBedFinished(o),
  applyRegionToPlants,
  ensureProgress,
  maybeUnlock: maybeUnlockAchievements,
  trackGoal,
  fixRelativeImages,
  getWeatherMode: ()=> (scheme.weather && scheme.weather.mode) || 'normal'
});
advisorApi.init();
/* --- 3.62: история ревизий + закрытие оверлеев + hintBar — модуль ui/historyUi.js --- */
const historyUiApi = createHistoryUi();
historyUiApi.init();
const av=document.getElementById('appVersion'); if (av) av.textContent='v'+APP_VERSION;
/* --- 3.71: самопроверка — модуль core/selftest.js; агрегатор строится в момент вызова __sgSelfTest() --- */
installSelfTest(()=>({
  plants, phases, compat, planting, plantingRef, schemeView, tutorialSlides, scheme,
  buildCalendarW, addWinterTasks, addFlowerTasks, scheduleAutosave, ensureProgress, todayISO, lsGet,
  ACHIEVEMENTS, checkAchievements, achApi, flowerStatsApi,
  gbPrivacyApi, injectGbConsent, logGbConsent, GB_POLICY_VERSION, gbConsentSessionKey,
  trackGoal, METRIKA_ID, trackScreen, runReminderChecks, remindOnce, remindersWanted,
  notesApi, ensureArtCache, regionOf, regionListFull, regionNow,
  questApi, briefingApi, overviewApi, eventsApi, quizApi, sheetApi, shareCardApi,
  companionsApi, sideratesApi, advisorApi, onboardingApi, regionUiApi, settingsApi, historyUiApi,
  autoNotesApi, autoNoteFromTask, shellApi, feedbackApi, persistenceApi, navApi, undoUiApi, tsypaUiApi, pwaApi,
  adviceFor, advicesData, countGoodPairs, seasonCleanNow, achievementsCtx,
  COMPANIONS, SIDERATES, compatRulesRaw, compFilterOn, PLANTS_ALL,
  pruneFactMarks, healFactMarks, varietiesApi
}));
console.info('Умный садовод: самопроверка — __sgSelfTest()');
/* --- 3.63: авто-заметки из выполненных задач — модуль core/autoNotes.js; обёртка сохраняет ctx модулей компаньонов/сидератов --- */
const autoNotesApi = createAutoNotes({
  getScheme: ()=>scheme,
  addNote: (objId, type, text)=>schemeView.addNote(objId, type, text),
  trackGoal,
  challengeTouch,
  questCheck: ()=>questApi.questCheck()
});
autoNotesApi.init();
function autoNoteFromTask(key){ autoNotesApi.autoNoteFromTask(key); }   // hoisted: используется ctx.autoNote в companions/siderates
/* --- 3.6: первый вход --- */
function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
function lsSet(k,v){ try { localStorage.setItem(k,v); } catch(e){} }
/* --- 3.58: онбординг — модуль core/onboarding.js; lsGet/lsSet остаются в main --- */
const onboardingApi = createOnboarding({
  lsGet, lsSet,
  getScheme: ()=>scheme,
  applyScheme,
  getTutorialView: ()=>tutorialView,
  getTutorialSlides: ()=>tutorialSlides,
  trackGoal,
  showToast,
  vibrate,
  deepTrim,
  phaseDataFor: (c)=>schemeView._phaseDataFor(c),
  initialPhaseFor: (o,cp)=>schemeView._initialPhaseFor(o,cp)
});
onboardingApi.init();
/* --- 3.70: PWA (установка/офлайн/SW/launch-параметры/launchQueue) — модуль core/pwaUi.js --- */
const pwaApi = createPwaUi({
  showToast,
  closeSheets: ()=>mCloseSheets(),
  showScreen: (id)=>showScreen(id),
  setStatsTab,
  setModeratorFlag: ()=>setGbModerator(true),   // ?mod=1 → режим модератора через gbPrivacy (3.57); обёртка добавлена в 3.72
  applyScheme
});
pwaApi.init();
/* --- первичный рендер и онбординг --- */
schemeView.render();
tryRestoreAutosave();
if (sideratesApi.migrateCultures()){ schemeView.render(); calendarView.render(); }
healFactMarks();
onboardingApi.startOnboarding();
document.body.classList.toggle('on-scheme', true);
maybeUnlockAchievements();
try { localStorage.removeItem('sg-gb-mod'); } catch(_){}
runReminderChecks();
applyRegionPhases(); applyRegionToPlants();
window.__sgRegion = regionNow();
calendarView.render();
syncRegionUI(true);
questApi.questStart(); questApi.questCheck();
briefingApi.scheduleBriefingPriming();
setTimeout(()=>{
  if ('requestIdleCallback' in window) requestIdleCallback(()=> ensureArtCache(), { timeout: 10000 });
  else ensureArtCache();
}, 6000);
/* --- 2.168: рантайм-замена эмодзи на знаки спрайта --- */
let swapRaf = 0;
function scheduleSwap(){
  if (swapRaf) return;
  swapRaf = requestAnimationFrame(()=>{ swapRaf = 0; try { swapEmojiInTextNodes(document.body); } catch(e){} });
}
if (window.MutationObserver){
  const mo = new MutationObserver(scheduleSwap);
  mo.observe(document.body, { childList:true, subtree:true });
}
scheduleSwap();