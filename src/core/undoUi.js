// src/core/undoUi.js — undo/redo: кнопки шапки, горячие клавиши, capture-делегат resetViewOffset
// (вынесено из main.js при дроблении, ревизия 3.68; поведение 2.173/3.x сохранено 1:1)
// Кнопки #undoBtn/#redoBtn: history.undo()/redo() + тост «Отменено ↩»/«Повторено ↪» + вибро 10 мс;
// клавиши: Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y (и Ctrl+я/Ctrl+Я), игнор внутри input/textarea/select, preventDefault;
// capture-клик по UI-элементам (история/обучение/книга/советчик/меню/чипы/карточки/объекты) → ctx.resetViewOffset()
export function createUndoUi(ctx){
  // ctx: { getHistory, showToast, vibrate, resetViewOffset }
  function init(){
    const ub = document.getElementById('undoBtn');
    if (ub) ub.addEventListener('click', ()=>{ if (ctx.getHistory().undo()) { ctx.showToast('Отменено ↩'); ctx.vibrate(10); } });
    const rb = document.getElementById('redoBtn');
    if (rb) rb.addEventListener('click', ()=>{ if (ctx.getHistory().redo()) { ctx.showToast('Повторено ↪'); ctx.vibrate(10); } });
    document.addEventListener('keydown', (e)=>{
      const tag = ((e.target && e.target.tagName) || '').toLowerCase();
      if (tag==='input' || tag==='textarea' || tag==='select') return;
      const h = ctx.getHistory();
      if ((e.ctrlKey||e.metaKey) && !e.altKey && (e.key==='z'||e.key==='Z'||e.key==='я'||e.key==='Я')) {
        if (e.shiftKey){ if (h.redo()) ctx.showToast('Повторено ↪'); } else if (h.undo()) ctx.showToast('Отменено ↩');
        e.preventDefault();
      }
      else if ((e.ctrlKey||e.metaKey) && !e.altKey && (e.key==='y'||e.key==='Y')) { if (h.redo()) ctx.showToast('Повторено ↪'); e.preventDefault(); }
    });
    document.addEventListener('click', (e)=>{
      if (e.target.closest('#historyBtn,#tutorialBtn,#guestbookBtn,#advisorBtn,#advisorBtnMob,[data-mact],.obj-chip,.btn-card,.gh-plant-card,.obj')) ctx.resetViewOffset();
    }, true);
  }
  return { init };
}