// src/core/feedback.js — вибро-отклик, вибро-реакции на события объектов, поощрения за задачи
// (вынесено из main.js при дроблении, ревизия 3.65; поведение 3.12/3.16.x сохранено 1:1)
// haptics: localStorage sg-haptics ('0' — выключен), тумблер Меню #hapticsToggle, тест-импульс 15 мс при включении;
// реакции: sg-object-deleted ([20,40,20] + цель delete_object + history.commit), sg-drag-invalid (40 мс);
// поощрения: sg-task-done (импульс [10,30,10] + случайная фраза + celebrate Цыпы), sg-tasks-bulk-done (gamifyTouch(n) + тост + refresh Цыпы)
const ENCOURAGEMENTS = ['Так держать! Ты молодец! 🌟','Отличная работа! Так и дальше! 💪','Здорово! Участок скажет спасибо! 🌱','Молодец! Ещё одна задача закрыта! ✅','Супер! Цыпа гордится тобой! 🐤','Прекрасно! Урожай будет что надо! 🧺','Есть! Такими темпами весь участок в порядке! 🎉'];

export function createFeedback(ctx){
  // ctx: { isTouch, showToast, trackGoal, commitHistory, gamifyTouch, refreshTsypa, celebrateTsypa }
  function hapticsWanted(){ try { return localStorage.getItem('sg-haptics') !== '0'; } catch(e){ return true; } }
  function vibrate(pattern){
    if (!hapticsWanted() || !ctx.isTouch()) return;
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch(e){}
  }
  function init(){
    const hapticsToggle = document.getElementById('hapticsToggle');
    if (hapticsToggle) {
      hapticsToggle.checked = hapticsWanted();
      hapticsToggle.addEventListener('change', ()=>{
        try { localStorage.setItem('sg-haptics', hapticsToggle.checked ? '1' : '0'); } catch(e){}
        if (hapticsToggle.checked) vibrate(15);
        ctx.showToast(hapticsToggle.checked ? 'Вибро-отклик: включён' : 'Вибро-отклик: выключен');
      });
    }
    window.addEventListener('sg-object-deleted', ()=>{ vibrate([20,40,20]); ctx.trackGoal('delete_object'); ctx.commitHistory(); });
    window.addEventListener('sg-drag-invalid', ()=> vibrate(40));
    window.addEventListener('sg-task-done', ()=>{ vibrate([10,30,10]); ctx.showToast(ENCOURAGEMENTS[Math.floor(Math.random()*ENCOURAGEMENTS.length)]); ctx.celebrateTsypa(); });
    window.addEventListener('sg-tasks-bulk-done', (e)=>{ const n=(e.detail&&e.detail.count)||0; ctx.gamifyTouch(n); ctx.showToast(`Отмечено выполненными: ${n} просроченных задач ✓`); ctx.refreshTsypa(); });
  }
  return { hapticsWanted, vibrate, init };
}