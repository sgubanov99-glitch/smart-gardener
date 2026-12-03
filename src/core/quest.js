// src/core/quest.js — квест «Первая неделя» (вынесено из main.js при дроблении, ревизия 3.45)
// 3.33: 7 авто-шагов, тосты, цели quest_step_done/quest_completed; 3.33.1: попап на стикере D-1;
//      3.33.2: пройденный квест виден 7 дней, дата для бейджа в Аналитике
// Фабрика createQuest(ctx): зависимости передаются явно, глобалов main.js нет
const QUEST_KEY = 'sg-quest-v1';
export function fmtQuestDate(iso){ const p = String(iso||'').split('-'); return p.length===3 ? p[2]+'.'+p[1]+'.'+p[0] : (iso||''); }
export function createQuest(ctx){
  // ctx: { scheme, lsGet, todayISO, daysBetweenISO, vibrate, trackGoal, showToast,
  //        briefingWanted, ensureProgress, scheduleGamifyRefresh, ACH_CONGRATS }
  function questData(){
    try { const d = JSON.parse(localStorage.getItem(QUEST_KEY) || 'null'); if (d && typeof d === 'object') { d.flags = d.flags || {}; d.done = d.done || {}; return d; } } catch(e){}
    return { started: null, flags: {}, done: {} };
  }
  function questSave(d){ try { localStorage.setItem(QUEST_KEY, JSON.stringify(d)); } catch(e){} }
  function questFlag(key, val){ const d = questData(); d.flags[key] = val; questSave(d); questCheck(); }
  const QUEST_STEPS = [
    { id:'d1', label:'Осмотритесь: демо‑участок или первый объект', test:()=> ctx.lsGet('sg-demo-seen')==='1' || (ctx.scheme.objects||[]).length>0 },
    { id:'d2', label:'Добавьте свой объект на схему', test:()=> questData().flags.ownObject===1 },
    { id:'d3', label:'Отметьте первую задачу выполненной', test:()=> Object.keys(ctx.scheme.completedTasks||{}).length>0 },
    { id:'d4', label:'Выберите свой регион в настройках схемы', test:()=> !!ctx.scheme.regionId },
    { id:'d5', label:'Сделайте запись в журнале объекта', test:()=> (ctx.scheme.objects||[]).some(o=>(o.notes||[]).length>0) },
    { id:'d6', label:'Сохраните постер или печатную версию', test:()=> (ctx.ensureProgress(ctx.scheme).counters.prints||0)>0 },
    { id:'d7', label:'Включите утренний брифинг', test:()=> ctx.briefingWanted() }
  ];
  function questStart(){
    const d = questData();
    if (!d.started){ d.started = ctx.todayISO(); questSave(d); }
  }
  function questCheck(){
    const d = questData();
    if (!d.started) return;
    let newly = null;
    QUEST_STEPS.forEach(s=>{
      if (!d.done[s.id] && s.test()){ d.done[s.id] = ctx.todayISO(); newly = s; }
    });
    if (newly){
      questSave(d);
      const doneN = Object.keys(d.done).length;
      ctx.showToast('Квест «Первая неделя»: шаг «' + newly.label + '» выполнен (' + doneN + '/7)');
      ctx.vibrate([10,30,10]);
      ctx.trackGoal('quest_step_done', { id: newly.id, n: doneN });
      if (window.__tsypa && window.__tsypa.celebrate) window.__tsypa.celebrate();
    }
    if (!d.celebrated && QUEST_STEPS.every(s=>d.done[s.id])){
      d.celebrated = 1; d.celebratedAt = ctx.todayISO(); questSave(d);
      ctx.trackGoal('quest_completed', { days: Math.max(1, ctx.daysBetweenISO(d.started, ctx.todayISO())+1) });
      showQuestPopup();
    }
    ctx.scheduleGamifyRefresh();
  }
  function showQuestPopup(){
    const ov = document.getElementById('achOverlay');
    if (!ov){ ctx.showToast('Квест «Первая неделя» пройден!'); return; }
    const img = ov.querySelector('#achImg');
    const ico = ov.querySelector('#achIconFallback');
    if (img){
      img.style.display = '';
      if (ico) ico.style.display = 'none';
      img.onerror = ()=>{ img.style.display = 'none'; if (ico) ico.style.display = 'flex'; };
      img.src = 'assets/ach-first-week.png';
    }
    ov.querySelector('#achTitle').textContent = 'Первая неделя';
    ov.querySelector('#achDesc').textContent = 'Все семь шагов квеста выполнены — участок принят в эксплуатацию!';
    ov.querySelector('#achCongrats').textContent = ctx.ACH_CONGRATS[Math.floor(Math.random()*ctx.ACH_CONGRATS.length)];
    ov.classList.remove('hidden');
  }
  function questCardHTML(){
    const d = questData();
    if (!d.started) return '';
    const doneAll = QUEST_STEPS.every(s=>d.done[s.id]);
    if (doneAll){
      const doneDate = d.celebratedAt || d.started;
      if (ctx.daysBetweenISO(doneDate, ctx.todayISO()) > 7) return '';
      const rows = QUEST_STEPS.map(s=>'<div class="chal-row chal-done"><svg class="ic-site"><use href="#si-sprout"/></svg><span>' + s.label + '</span></div>').join('');
      return '<div class="chal-card chal-card-met">' +
        '<div class="chal-head"><span class="chal-title">Квест «Первая неделя»</span><span class="chal-all">пройден ✓</span></div>' +
        rows +
        '<div class="an-kpi-sub">Все семь шагов выполнены ' + fmtQuestDate(doneDate) + '. Бейдж — в Аналитике, раздел «Достижения».</div>' +
        '</div>';
    }
    if (ctx.daysBetweenISO(d.started, ctx.todayISO()) > 21) return '';
    const doneN = QUEST_STEPS.filter(s=>d.done[s.id]).length;
    const pct = Math.round(doneN/QUEST_STEPS.length*100);
    const rows = QUEST_STEPS.map(s=>'<div class="chal-row' + (d.done[s.id] ? ' chal-done' : '') + '"><svg class="ic-site"><use href="#si-sprout"/></svg><span>' + s.label + '</span></div>').join('');
    return '<div class="chal-card">' +
      '<div class="chal-head"><span class="chal-title">Квест «Первая неделя»</span><span class="chal-all">' + doneN + '/7</span></div>' +
      '<div class="an-progress gam-bar"><i style="width:' + pct + '%"></i></div>' +
      rows +
      '<div class="an-kpi-sub">Шаги отмечаются автоматически по мере работы с приложением — ничего вводить не нужно.</div>' +
      '</div>';
  }
  return { questData, questSave, questFlag, QUEST_STEPS, questStart, questCheck, showQuestPopup, questCardHTML };
}