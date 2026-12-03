// src/core/persistenceUi.js — кнопки шапки: Сохранить/Загрузить/Шаг сетки/Сброс + восстановление автосейва
// (вынесено из main.js при дроблении, ревизия 3.66; поведение 2.176/3.x сохранено 1:1)
// saveBtn: storage.save + counters.saves + цель save_plan + тост с именем участка;
// loadBtn: storage.load → recalcNextId, migrateCultures, healFacts, синхронизация форм (#plotW/#plotL/#gridStep/#sunDir/#plotNameInput),
//          syncRegionUI + window.__sgRegion, applyRegionToPlants/Phases, рендеры схемы/календаря, refresh Цыпы, компас,
//          тост, history.commit, maybeUnlock, questCheck;
// gridStep (change): scheme.gridStepM + рендер схемы; resetBtn: confirm + очистка scheme/plotNameInput + nextId=1;
// restoreAutosaveBtn: чтение ctx.autosaveKey, confirm, applyScheme(s)
export function createPersistenceUi(ctx){
  // ctx: { getScheme, getStorage, autosaveKey, ensureProgress, unlock, trackGoal, showToast, recalcNextId,
  //        migrateSiderates, healFacts, syncRegionUI, syncGlobalRegion, applyRegionToPlants, applyRegionPhases,
  //        refreshScheme, refreshCalendar, refreshTsypa, updateCompass, commit, questCheck, applyScheme }
  function bind(id, fn, ev){
    const el = document.getElementById(id);
    if (el) el.addEventListener(ev || 'click', fn);
    return el;
  }
  function onSave(){
    const scheme = ctx.getScheme();
    ctx.getStorage().save(scheme);
    ctx.ensureProgress(scheme).counters.saves++;
    ctx.unlock();
    ctx.trackGoal('save_plan', { objects: scheme.objects.length });
    const pn = (scheme.plotName||'').trim();
    ctx.showToast(pn ? 'План «'+pn+'» сохранён ✓' : 'План сохранён ✓');
  }
  function onLoad(){
    const scheme = ctx.getScheme();
    ctx.getStorage().load(scheme, function(){
      ctx.recalcNextId();
      ctx.ensureProgress(scheme);
      ctx.migrateSiderates();
      ctx.healFacts();
      ctx.trackGoal('load_plan');
      const set=(id,v)=>{ const el=document.getElementById(id); if (el) el.value=v; };
      set('plotW',scheme.widthM); set('plotL',scheme.lengthM); set('gridStep',String(scheme.gridStepM)); set('sunDir',scheme.sunDir||'S'); set('plotNameInput',scheme.plotName||'');
      ctx.syncRegionUI();
      ctx.syncGlobalRegion();
      ctx.applyRegionToPlants();
      ctx.applyRegionPhases();
      ctx.refreshScheme();
      ctx.refreshCalendar();
      ctx.refreshTsypa();
      ctx.updateCompass();
      ctx.showToast('План загружен ✓');
      ctx.commit();
      ctx.unlock();
      ctx.questCheck();
    });
  }
  function onGridStep(){
    const el = document.getElementById('gridStep');
    ctx.getScheme().gridStepM = Number(el && el.value) || 0.5;
    ctx.refreshScheme();
  }
  function onReset(){
    if (!confirm('Очистить схему участка?')) return;
    const scheme = ctx.getScheme();
    scheme.objects = []; scheme.plotName = ''; scheme.demoMode = false;
    const pn = document.getElementById('plotNameInput'); if (pn) pn.value = '';
    scheme.nextId = 1;
    ctx.refreshScheme();
    ctx.trackGoal('reset_plan');
    ctx.showToast('Схема очищена ✓');
  }
  function onRestoreAutosave(){
    try {
      const raw = localStorage.getItem(ctx.autosaveKey);
      if (!raw) { ctx.showToast('Нет автосохранения'); return; }
      const data = JSON.parse(raw);
      const s = data && data.scheme;
      if (!s || !Array.isArray(s.objects)) { ctx.showToast('Автосохранение повреждено'); return; }
      if (!confirm('Восстановить автосохранение? Текущее состояние будет заменено.')) return;
      ctx.applyScheme(s);
      ctx.showToast('Автосохранение восстановлено');
    } catch(e){ ctx.showToast('Не удалось прочитать автосохранение'); }
  }
  function init(){
    bind('saveBtn', onSave);
    bind('loadBtn', onLoad);
    bind('gridStep', onGridStep, 'change');
    bind('resetBtn', onReset);
    bind('restoreAutosaveBtn', onRestoreAutosave);
  }
  return { init, onSave, onLoad, onGridStep, onReset, onRestoreAutosave };
}