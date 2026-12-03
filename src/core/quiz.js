// src/core/quiz.js — «Вопрос дня от Цыпы» (вынесено из main.js при дроблении, ревизия 3.44)
// 3.48: ЕДИНСТВЕННЫЙ модуль вопроса дня: дубль core/dailyQuiz.js удалён, main.js импортирует createQuiz отсюда;
//      контракт ctx и ключ sg-quiz-v1 без изменений, миграция не нужна
// 3.43: после ответа — прогресс до «Знаток месяца» (серия 7…29)
// Фабрика createQuiz(ctx): зависимости передаются явно, общих глобалов с main.js нет
import { PHASE_META, PHASE_ORDER } from './phaseMachine.js';
import { fmtFrost } from './regions.js';

const QUIZ_KEY = 'sg-quiz-v1';
export const QUIZ_MONTHS = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
export const QUIZ_MONTHS_LOW = ['январ','феврал','март','апрел','ма','июн','июл','август','сентябр','октябр','ноябр','декабр'];
const QUIZ_PRAISE = [
  'Ко-ко-верно! Ты знаешь сад лучше справочника!',
  'Точно! Цыпа хлопает крыльями — серия растёт!',
  'Верно-верно! Такой ответ хоть в постер печатай!',
  'Правильно! Ещё немного — и бейдж «Знаток» сам тебя найдёт!',
  'Да! Ты и Цыпа думаете одинаково — это признак мастера!'
];
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
function todayISO(){ const d=new Date(); const p=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); }

export function createQuiz(ctx){
  // ctx: { getRegion, getPlants, getScheme, getPhases, getCompat, getCompatRulesRaw, getCompanions,
  //        adviceFor, regionList, trackGoal, maybeUnlockAchievements, tsypaSay, vibrate, renderHomeBody }
  function quizData(){
    try { const d = JSON.parse(localStorage.getItem(QUIZ_KEY) || 'null'); if (d && typeof d === 'object'){ d.days = d.days || {}; return d; } } catch(e){}
    return { days:{}, streak:0, best:0 };
  }
  function quizSave(d){ try { localStorage.setItem(QUIZ_KEY, JSON.stringify(d)); } catch(e){} }
  function hashStr(s){ let h=2166136261>>>0; for (let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
  function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  function seededShuffle(arr, rnd){ const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); const t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function quizOpts(rng, correct, wrongs){
    const uniq = [];
    (wrongs||[]).forEach(w=>{ if (w && w!==correct && !uniq.includes(w)) uniq.push(w); });
    if (uniq.length < 3) return null;
    const arr = [{ t:correct, ok:true }].concat(uniq.slice(0,3).map(t=>({ t, ok:false })));
    return seededShuffle(arr, rng);
  }
  function qgAdvice(rng, region){
    const m = new Date().getMonth();
    const correct = String(ctx.adviceFor(region, m) || '').split('. ')[0];
    if (!correct) return null;
    const wrongs = [];
    for (let i=0; i<12 && wrongs.length<6; i++){
      const mm = (m + 1 + i) % 12;
      const t = String(ctx.adviceFor(region, mm) || '').split('. ')[0];
      if (t) wrongs.push(t);
    }
    const opts = quizOpts(rng, correct, wrongs);
    if (!opts) return null;
    return { qid:'advice-'+m, text:'Цыпа спрашивает: главный совет для региона «'+region.name+'» в '+QUIZ_MONTHS[m]+'?', options:opts, explain:'Совет месяца: '+correct+'.' };
  }
  function qgCompat(rng, wantGood){
    const raw = ctx.getCompatRulesRaw();
    const rules = (raw && raw.length) ? raw : (ctx.getCompat().rules || []);
    const good = rules.filter(r=>r.relation==='good' && r.reason);
    const bad  = rules.filter(r=>r.relation==='bad' && r.reason);
    if (!good.length || bad.length < 3) return null;
    const pick = (wantGood ? good : bad)[Math.floor(rng()*(wantGood ? good.length : bad.length))];
    const pool = wantGood ? bad : good;
    const wrongs = seededShuffle(pool, rng).slice(0,3).map(r=> r.crop_a + ' и ' + r.crop_b);
    const correct = pick.crop_a + ' и ' + pick.crop_b;
    const opts = quizOpts(rng, correct, wrongs);
    if (!opts) return null;
    return { qid:'compat-'+(wantGood?'good':'bad')+'-'+correct, text: wantGood ? 'Какая пара культур хорошо уживается на соседних грядках?' : 'Какую пару культур лучше НЕ сажать рядом?', options:opts, explain: pick.reason + '.' };
  }
  function qgFrost(rng, region){
    const list = ctx.regionList();
    const correct = region.frostLast ? fmtFrost(region.frostLast) : null;
    if (!correct || list.length < 4) return null;
    const wrongs = list.filter(r=>r.id!==region.id && r.frostLast).map(r=>fmtFrost(r.frostLast));
    const opts = quizOpts(rng, correct, wrongs);
    if (!opts) return null;
    return { qid:'frost-'+region.id, text:'Когда в регионе «'+region.name+'» в среднем последний заморозок весной?', options:opts, explain:'По справочнику регионов: последний заморозок — '+correct+', первый — '+(region.frostFirst?fmtFrost(region.frostFirst):'—')+'.' };
  }
  function qgPhase(rng){
    const cult = (ctx.getScheme().objects||[]).filter(o=>o.culture && o.phase && ['bed','tree','bush'].includes(o.type));
    if (!cult.length) return null;
    const o = cult[Math.floor(rng()*cult.length)];
    const pd = ctx.getPhases()[o.culture] || ctx.getPhases()[String(o.culture).toLowerCase()] || null;
    const correct = (PHASE_META[o.phase]||{}).label;
    if (!correct) return null;
    let wrongs = pd ? Object.keys(pd).map(k=>(PHASE_META[k]||{}).label).filter(l=>l && l!==correct) : [];
    PHASE_ORDER.forEach(ph=>{ const l=(PHASE_META[ph]||{}).label; if (l && l!==correct && !wrongs.includes(l)) wrongs.push(l); });
    const opts = quizOpts(rng, correct, wrongs);
    if (!opts) return null;
    return { qid:'phase-'+o.id, text:'В какой фазе сейчас «'+o.culture+'» («'+o.name+'»)?', options:opts, explain:'Фаза «'+correct+'» — задачи в Календаре строятся по ней.' };
  }
  function qgCompanion(rng){
    const COMPANIONS = ctx.getCompanions();
    const raw = ctx.getCompatRulesRaw();
    const rules = ((raw && raw.length) ? raw : (ctx.getCompat().rules||[])).filter(r=>r.relation==='good' && r.reason && (COMPANIONS.includes(String(r.crop_a).toLowerCase()) || COMPANIONS.includes(String(r.crop_b).toLowerCase())));
    if (rules.length < 1) return null;
    const pick = rules[Math.floor(rng()*rules.length)];
    const comp = COMPANIONS.includes(String(pick.crop_a).toLowerCase()) ? pick.crop_a : pick.crop_b;
    const cult = comp === pick.crop_a ? pick.crop_b : pick.crop_a;
    const wrongs = ((raw||[]).concat(ctx.getCompat().rules||[])).filter(r=>r.reason && r!==pick).map(r=>r.reason);
    const opts = quizOpts(rng, pick.reason, wrongs);
    if (!opts) return null;
    return { qid:'comp-'+comp+'-'+cult, text:'Зачем сажать «'+comp+'» вдоль грядки с «'+cult+'»?', options:opts, explain: pick.reason + '.' };
  }
  function qgSow(rng, region, harvestMode){
    const m = new Date().getMonth();
    const field = harvestMode ? 'harvest_timing' : 'sowing_timing';
    const plants = ctx.getPlants();
    const yes = plants.filter(p=>String(p[field]||p[harvestMode?'harvest':'sowing']||'').toLowerCase().includes(QUIZ_MONTHS_LOW[m]));
    const no  = plants.filter(p=>!String(p[field]||p[harvestMode?'harvest':'sowing']||'').toLowerCase().includes(QUIZ_MONTHS_LOW[m]));
    if (yes.length < 1 || no.length < 3) return null;
    const correct = yes[Math.floor(rng()*yes.length)].name;
    const wrongs = seededShuffle(no, rng).slice(0,4).map(p=>p.name);
    const opts = quizOpts(rng, correct, wrongs);
    if (!opts) return null;
    return { qid:(harvestMode?'harv':'sow')+'-'+m+'-'+correct, text: harvestMode ? ('Что из этого собирают в '+QUIZ_MONTHS[m]+'?') : ('Что из этого сеют/сажают в '+QUIZ_MONTHS[m]+'?'), options:opts, explain:'По справочнику культур: «'+correct+'» — '+(harvestMode?'сбор':'посев')+' в '+QUIZ_MONTHS[m]+'.' };
  }
  function buildDailyQuestion(){
    const region = ctx.getRegion();
    const tk = todayISO();
    const rng = mulberry32(hashStr(tk + '|' + region.id));
    const gens = [qgAdvice, (r)=>qgCompat(r,true), (r)=>qgSow(r, region, false), qgFrost, qgPhase, qgCompanion, (r)=>qgSow(r, region, true), (r)=>qgCompat(r,false)];
    const order = seededShuffle(gens, rng);
    for (const g of order){
      let q = null;
      try { q = g(rng, region); } catch(e){ q = null; }
      if (q && q.options && q.options.length === 4) return q;
    }
    return null;
  }
  (function injectQuizCss(){
    if (document.getElementById('sg-quiz-css')) return;
    const st = document.createElement('style');
    st.id = 'sg-quiz-css';
    st.textContent =
      '.quiz-q{font:700 14px/1.45 Manrope,sans-serif;color:var(--ink);margin:6px 0 8px}' +
      '.quiz-opt{display:block;width:100%;text-align:left;border:none;border-radius:10px;background:#fff;box-shadow:var(--shadow-s);padding:9px 12px;font:600 13px Manrope,sans-serif;color:var(--ink);margin:0 0 6px;cursor:pointer}' +
      '.quiz-opt:hover{outline:2px solid rgba(138,155,110,.55)}' +
      '.quiz-opt:active{transform:translateY(1px)}';
    document.head.appendChild(st);
  })();
  function quizCardHTML(){
    const q = buildDailyQuestion();
    if (!q) return '';
    const d = quizData();
    const tk = todayISO();
    try { const f = 'sg-quiz-shown-' + tk; if (localStorage.getItem(f) !== '1'){ localStorage.setItem(f, '1'); ctx.trackGoal('quiz_shown'); } } catch(e){}
    const head = '<div class="chal-head"><span class="chal-title"><svg class="ic-site" style="vertical-align:-3px"><use href="#si-companion"/></svg> Вопрос дня от Цыпы</span><span class="chal-all">серия ' + (d.streak||0) + '</span></div>';
    const done = d.days[tk];
    if (done){
      const correctOpt = (q.options||[]).find(o=>o.ok);
      return '<div class="chal-card' + (done.correct ? ' chal-card-met' : '') + '">' + head +
        '<div class="quiz-q">' + esc(q.text) + '</div>' +
        '<div class="an-kpi-sub">' + (done.correct ? 'Ответили верно ✓ ' : 'Сегодня — с подсказкой. Верный ответ: ' + esc((correctOpt||{}).t || '') + '. ') + esc(q.explain || '') + '</div>' +
        '<div class="an-kpi-sub">Новый вопрос — завтра. Серия: ' + (d.streak||0) + ' · рекорд: ' + (d.best||0) +
        ((d.streak||0) >= 7 && (d.streak||0) < 30 ? ' · до «Знаток месяца» осталось ' + (30 - (d.streak||0)) : '') + '</div>' +
        '</div>';
    }
    const opts = q.options.map((o,i)=>'<button type="button" class="quiz-opt" data-quiz-opt="' + i + '">' + esc(o.t) + '</button>').join('');
    return '<div class="chal-card">' + head +
      '<div class="quiz-q">' + esc(q.text) + '</div>' + opts +
      '<div class="an-kpi-sub">Один вопрос в день: верный ответ продлевает серию «знаток».</div>' +
      '</div>';
  }
  function init(){
    document.addEventListener('click', (e)=>{
      const b = e.target.closest('[data-quiz-opt]');
      if (!b) return;
      const d = quizData();
      const tk = todayISO();
      if (d.days[tk]) return;
      const q = buildDailyQuestion();
      if (!q) return;
      const opt = q.options[Number(b.dataset.quizOpt)];
      if (!opt) return;
      const correct = !!opt.ok;
      d.days[tk] = { qid: q.qid, correct };
      d.streak = correct ? (d.streak||0) + 1 : 0;
      d.best = Math.max(d.best||0, d.streak||0);
      quizSave(d);
      ctx.maybeUnlockAchievements();
      ctx.trackGoal('quiz_answered', { correct, qid: q.qid });
      if (correct && d.streak === 7){
        try { if (localStorage.getItem('sg-quiz-streak7-' + tk) !== '1'){ localStorage.setItem('sg-quiz-streak7-' + tk, '1'); ctx.trackGoal('quiz_streak_7', { best: d.best }); } } catch(e2){}
      }
      if (correct && d.streak === 30){
        try { if (localStorage.getItem('sg-quiz-streak30-' + tk) !== '1'){ localStorage.setItem('sg-quiz-streak30-' + tk, '1'); ctx.trackGoal('quiz_streak_30', { best: d.best }); } } catch(e3){}
      }
      ctx.vibrate(correct ? [10,30,10] : [40]);
      if (correct && window.__tsypa && window.__tsypa.celebrate) window.__tsypa.celebrate();
      ctx.tsypaSay(correct
        ? QUIZ_PRAISE[Math.floor(Math.random()*QUIZ_PRAISE.length)]
        : 'Сегодня не получилось, но Цыпа подскажет: верный ответ — ' + ((q.options.find(o=>o.ok)||{}).t || '') + '. Завтра будет новый вопрос!', 9000);
      ctx.renderHomeBody();
    });
  }
  return { quizData, quizSave, buildDailyQuestion, quizCardHTML, init };
}