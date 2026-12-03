// src/core/overviewCards.js — карточки Обзора (прогресс/задания/выходные) и оркестраторы геймификации
// (вынесено из main.js при дроблении, ревизия 3.55; поведение 3.16/3.19/3.33 сохранено 1:1)
// gamifyTouch: серия/цель дня/тост/вибро/цели метрики + каскад challengeTouch('tasks') + maybeUnlock + questCheck
// challengeTouch: закрытие задания дня + каскад достижений; weekendCardHTML: план на пт/сб из задач Календаря
import { seasonProgress, dailyGoalState, addDailyDone, touchStreak, ensureChallenges, markChallenge } from './gamification.js';
import { todayISO, addDaysISO2 } from './dates.js';

function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }

export function createOverviewCards(ctx){
  // ctx: { getScheme, fullCalendar, ensureProgress, trackStreak7, vibrate, trackGoal, showToast,
  //        maybeUnlock, questCheck, isOverviewActive, refreshHome, getRegion, adviceFor }
  let refreshRaf = 0;
  function scheduleRefresh(){
    if (refreshRaf) return;
    refreshRaf = requestAnimationFrame(()=>{
      refreshRaf = 0;
      if (ctx.isOverviewActive()) ctx.refreshHome();
    });
  }
  function celebrate(){ if (window.__tsypa && window.__tsypa.celebrate) window.__tsypa.celebrate(); }

  function gamifyCardHTML(){
    const today = todayISO();
    const byDay = ctx.fullCalendar() || {};
    const sp = seasonProgress(byDay, ctx.getScheme().completedTasks || {}, today);
    const pr = ctx.ensureProgress(ctx.getScheme());
    const dg = dailyGoalState(pr, today);
    return '<div class="gam-card">' +
      '<div class="gam-head"><span class="gam-title">Прогресс сезона</span><span class="gam-pct">' + sp.pct + '%</span></div>' +
      '<div class="an-progress gam-bar"><i style="width:' + sp.pct + '%"></i></div>' +
      '<div class="gam-sub">выполнено ' + sp.done + ' из ' + sp.total + ' задач сезона (по сегодня)</div>' +
      '<div class="gam-chips">' +
        '<span class="gam-chip" title="Дней подряд с выполненными задачами"><svg class="ic-site"><use href="#si-calendar"/></svg>Серия: ' + pr.streak.count + ' дн. · рекорд ' + pr.streak.best + '</span>' +
        '<span class="gam-chip' + (dg.met ? ' gam-chip-met' : '') + '" title="Цель дня: ' + dg.goal + ' задачи"><svg class="ic-site"><use href="#si-sprout"/></svg>Сегодня: ' + dg.done + '/' + dg.goal + ' задач</span>' +
      '</div></div>';
  }
  function challengeCardHTML(){
    const pr = ctx.ensureProgress(ctx.getScheme());
    const ch = ensureChallenges(pr, todayISO());
    const rows = [
      [ch.tasks, 'si-calendar', 'Три задачи за день'],
      [ch.note, 'si-history', 'Запись в журнале объекта'],
      [(ch.visitCal && ch.visitStats), 'si-map', 'Обход: Календарь и Статистика']
    ].map(r => '<div class="chal-row' + (r[0] ? ' chal-done' : '') + '"><svg class="ic-site"><use href="#' + r[1] + '"/></svg><span>' + r[2] + '</span></div>').join('');
    return '<div class="chal-card' + (ch.met ? ' chal-card-met' : '') + '">' +
      '<div class="chal-head"><span class="chal-title">Задания дня</span>' + (ch.met ? '<span class="chal-all">выполнено ✓</span>' : '') + '</div>' +
      rows + '</div>';
  }
  function challengeTouch(key){
    const pr = ctx.ensureProgress(ctx.getScheme());
    const metNow = markChallenge(pr, todayISO(), key);
    if (metNow){
      ctx.showToast('Задания дня выполнены ✓');
      ctx.vibrate([10,30,10]);
      ctx.trackGoal('challenges_met');
      celebrate();
      ctx.maybeUnlock();
    }
    scheduleRefresh();
  }
  function gamifyTouch(n){
    const scheme = ctx.getScheme();
    const pr = ctx.ensureProgress(scheme);
    const today = todayISO();
    touchStreak(pr, today);
    ctx.trackStreak7(pr, today);
    const metNow = addDailyDone(pr, today, n);
    if (metNow){
      ctx.showToast('Цель дня выполнена ✓');
      ctx.vibrate([10,30,10]);
      ctx.trackGoal('daily_goal_met', { n });
      celebrate();
    }
    const dg2 = dailyGoalState(pr, today);
    if (dg2.done >= dg2.goal) challengeTouch('tasks');
    scheduleRefresh();
    ctx.maybeUnlock();
    ctx.questCheck();
  }
  function weekendCardHTML(){
    const dow = new Date().getDay();
    if (dow !== 5 && dow !== 6) return '';
    const sat = (dow === 5) ? addDaysISO2(todayISO(), 1) : todayISO();
    const sun = addDaysISO2(sat, 1);
    const byDay = ctx.fullCalendar() || {};
    const store = ctx.getScheme().completedTasks || {};
    const pick = [];
    [sat, sun].forEach(dt=>{
      (byDay[dt]||[]).forEach(t=>{
        const key = t.date + '|' + t.bed_id + '|' + t.name;
        if (!store[key] && pick.length < 3) pick.push({ dt, t });
      });
    });
    if (!pick.length) return '';
    const weekKey = sat;
    try { if (localStorage.getItem('sg-weekend-shown-' + weekKey) !== '1'){ localStorage.setItem('sg-weekend-shown-' + weekKey, '1'); ctx.trackGoal('weekend_plan_shown', { week: weekKey }); } } catch(e){}
    const region = ctx.getRegion();
    const rows = pick.map(p=>'<div class="chal-row"><svg class="ic-site"><use href="#si-calendar"/></svg><span>' + p.dt.slice(8,10) + '.' + p.dt.slice(5,7) + ' · ' + esc(p.t.name) + (p.crop ? ' · ' + esc(p.t.crop) : '') + '</span></div>').join('');
    return '<div class="chal-card">' +
      '<div class="chal-head"><span class="chal-title">План на выходные</span><span class="chal-all">' + esc(region.city || region.name) + '</span></div>' +
      rows +
      '<div class="an-kpi-sub">' + esc(ctx.adviceFor(region, new Date().getMonth())) + '</div>' +
      '<button type="button" class="btn btn-olive wk-open" data-goto="screen-calendar">Открыть Календарь</button>' +
      '</div>';
  }
  function init(){
    document.addEventListener('click', (e)=>{ if (e.target.closest('.wk-open')) ctx.trackGoal('weekend_plan_open'); });
  }
  return { gamifyCardHTML, challengeCardHTML, weekendCardHTML, gamifyTouch, challengeTouch, scheduleRefresh, init };
}