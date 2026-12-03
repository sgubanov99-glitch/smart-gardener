// src/ui/mobileShell.js — мобильный каркас: шторки Меню/Добавления, FAB, видимость Цыпы, версия в Меню
// (вынесено из main.js при дроблении, ревизия 3.64; поведение 3.25.x/3.11/2.17x сохранено 1:1)
// Шторки: открытие со сбросом скролла панели, закрытие по фону/крестикам; делегат [data-mact] кликает целевую кнопку
// меню (privacyBtn — спецслучай: window.open без клика по #privacyBtn); делегат [data-addfab] кликает палитру схемы;
// FAB undo/redo дублируют кнопки шапки; syncFabs зеркалит canUndo/canRedo истории; mVersion = APP_VERSION
import { APP_VERSION } from '../core/changelog.js';

export function createMobileShell(ctx){
  // ctx: { getHistory }
  function closeSheets(){
    const ms = document.getElementById('mMenuSheet');
    const as = document.getElementById('mAddSheet');
    if (ms) ms.classList.add('hidden');
    if (as) as.classList.add('hidden');
  }
  function openSheet(el){
    if (!el) return;
    el.classList.remove('hidden');
    const p = el.querySelector('.m-sheet-panel');
    if (p) p.scrollTop = 0;
  }
  function syncFabs(){
    const uf = document.getElementById('undoFab'), rf = document.getElementById('redoFab');
    const h = ctx.getHistory();
    if (uf) uf.disabled = !h.canUndo();
    if (rf) rf.disabled = !h.canRedo();
  }
  function applyTsypaVisibility(){
    const el = document.getElementById('tsypa');
    if (!el) return;
    let hidden = false;
    try { hidden = localStorage.getItem('sg-tsypa-hidden') === '1'; } catch(e){}
    el.style.display = hidden ? 'none' : '';
    const t = document.getElementById('tsypaToggle');
    if (t) t.checked = !hidden;
  }
  function init(){
    const ms = document.getElementById('mMenuSheet');
    const as = document.getElementById('mAddSheet');
    const menuBtn = document.getElementById('menuBtn');
    if (menuBtn) menuBtn.addEventListener('click', ()=>openSheet(ms));
    const mc = document.getElementById('mMenuClose'); if (mc) mc.addEventListener('click', closeSheets);
    const ac = document.getElementById('mAddClose'); if (ac) ac.addEventListener('click', closeSheets);
    if (ms){
      ms.addEventListener('click', (e)=>{ if (e.target === ms) closeSheets(); });
      ms.addEventListener('click', (e)=>{
        const item = e.target.closest('[data-mact]'); if (!item) return;
        if (item.dataset.mact === 'privacyBtn'){
          closeSheets();
          window.open('privacy.html', '_blank', 'noopener');
          return;
        }
        closeSheets(); const t = document.getElementById(item.dataset.mact); if (t) setTimeout(()=>t.click(), 60);
      });
    }
    if (as){
      as.addEventListener('click', (e)=>{ if (e.target === as) closeSheets(); });
      as.addEventListener('click', (e)=>{
        const b = e.target.closest('[data-addfab]'); if (!b) return;
        closeSheets();
        const real = document.querySelector('.palette-left [data-add="' + b.dataset.addfab + '"]');
        if (real) setTimeout(()=>real.click(), 60);
      });
    }
    const addFab = document.getElementById('addFab');
    if (addFab) addFab.addEventListener('click', ()=>openSheet(as));
    const uf = document.getElementById('undoFab');
    if (uf) uf.addEventListener('click', ()=>{ const u = document.getElementById('undoBtn'); if (u) u.click(); });
    const rf = document.getElementById('redoFab');
    if (rf) rf.addEventListener('click', ()=>{ const r = document.getElementById('redoBtn'); if (r) r.click(); });
    const tt = document.getElementById('tsypaToggle');
    if (tt) tt.addEventListener('change', ()=>{
      try { localStorage.setItem('sg-tsypa-hidden', tt.checked ? '0' : '1'); } catch(e){}
      applyTsypaVisibility();
    });
    applyTsypaVisibility();
    const mVer = document.getElementById('mVersion'); if (mVer) mVer.textContent = APP_VERSION;
    ctx.getHistory().onStacksChange(syncFabs);
    syncFabs();
  }
  return { closeSheets, syncFabs, applyTsypaVisibility, init };
}