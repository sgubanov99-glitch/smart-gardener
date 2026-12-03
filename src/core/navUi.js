// src/core/navUi.js — навигация экранов: showScreen + делегаты data-goto / data-obj-id / data-go-cal
// (вынесено из main.js при дроблении, ревизия 3.67; поведение 3.23/2.x сохранено 1:1)
// showScreen: переключение .screen/.nav-btn/on-scheme, trackScreen, рендеры по экранам (схема+хуки, календарь+wx-догон,
//      чат, растения+fixRelativeImages, статистика), challengeTouch visitCal/visitStats, refresh Цыпы,
//      видимость addFab/mUndoRedo только на Схеме, blur активного input/textarea/select,
//      resetScroll-каскад (window → scrollingElement → поддерево экрана, sync+rAF+80ms) и resetViewOffset
export function createNavUi(ctx){
  // ctx: { trackScreen, demoHintHide, refreshScheme, refreshCalendar, calendarPending, applyWxDeferred,
  //        challengeTouch, trackGoal, refreshChat, refreshPlants, refreshStats, refreshTsypa,
  //        resetViewOffset, isFormEl, selectAndShow }
  function showScreen(id){
    if (id !== 'screen-scheme') ctx.demoHintHide();
    document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active', s.id===id));
    document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active', b.dataset.goto===id));
    document.body.classList.toggle('on-scheme', id==='screen-scheme');
    ctx.trackScreen(id);
    if (id==='screen-scheme'){ ctx.refreshScheme(); }
    if (id==='screen-calendar'){ ctx.refreshCalendar(); if (ctx.calendarPending()) ctx.applyWxDeferred(); ctx.challengeTouch('visitCal'); ctx.trackGoal('open_calendar'); }
    if (id==='screen-chat'){ ctx.refreshChat(); ctx.trackGoal('bot_open'); }
    if (id==='screen-plants'){ ctx.refreshPlants(); }
    if (id==='screen-stats'){ ctx.refreshStats(); ctx.challengeTouch('visitStats'); }
    ctx.refreshTsypa();
    const fab = document.getElementById('addFab'), ur = document.getElementById('mUndoRedo');
    const only = (id==='screen-scheme');
    if (fab) fab.style.display = only ? '' : 'none';
    if (ur) ur.style.display = only ? '' : 'none';
    if (ctx.isFormEl(document.activeElement)) document.activeElement.blur();
    const resetScroll = ()=>{
      try { window.scrollTo({ top:0, left:0, behavior:'auto' }); } catch(e){ window.scrollTo(0,0); }
      const se = document.scrollingElement || document.documentElement;
      if (se){ se.scrollTop = 0; se.scrollLeft = 0; }
      const act = document.getElementById(id);
      if (act){
        act.scrollTop = 0;
        act.querySelectorAll('*').forEach(el=>{ if (el.scrollTop) el.scrollTop = 0; });
      }
    };
    resetScroll();
    requestAnimationFrame(resetScroll);
    setTimeout(resetScroll, 80);
    ctx.resetViewOffset();
  }
  function init(){
    document.addEventListener('click', function(e){ const g = e.target.closest('[data-goto]'); if (g) showScreen(g.dataset.goto); });
    document.addEventListener('click', function(e){
      const objBtn = e.target.closest('button[data-obj-id]');
      if (objBtn){ showScreen('screen-scheme'); ctx.selectAndShow(parseInt(objBtn.dataset.objId, 10)); return; }
      const calBtn = e.target.closest('button[data-go-cal]');
      if (calBtn){ showScreen('screen-calendar'); return; }
    });
  }
  return { showScreen, init };
}