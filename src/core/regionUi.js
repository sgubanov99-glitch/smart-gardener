// src/core/regionUi.js — регион-селектор настроек схемы + гео-обвязка Календаря (вынесено из main.js при дроблении, ревизия 3.59)
// 3.30/3.32/3.43: syncRegionUI (селектор всегда 5 регионов через regionOptions, подсказка по заморозкам, чип региона),
//      applyWxToCalendar (подстановка lat/lon/city региона в weather-поля схемы и виджет календаря, dispatch change),
//      wx-поллинг поля города (30 c), обработчик regionSelect: commit + перестройка каталога/фаз/календаря/статистики
import { baseRegion, fmtFrost } from './regions.js';

function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }

export function createRegionUi(ctx){
  // ctx: { getScheme, getRegion, getRegionsData, regionOptions, applyRegionToPlants, applyRegionPhases,
  //        commit, trackGoal, showToast, refreshCalendar, refreshPlants, refreshStatsOrHome,
  //        questCheck, unlock, weatherRefresh }
  let wxPending = false;
  let wxCityPending = null;
  let wxCityTimer = 0;
  let wxCityStop = 0;

  function wxPlacePoll(){
    const place = document.querySelector('[data-wx-place]');
    if (!place) return;
    const cur = (place.value || '').trim();
    if (!cur){ if (wxCityPending) place.value = wxCityPending; return; }
    if (cur !== wxCityPending){
      wxCityPending = null;
      clearInterval(wxCityTimer); clearTimeout(wxCityStop);
    }
  }
  function startWxPlacePoll(city){
    wxCityPending = city || null;
    clearInterval(wxCityTimer); clearTimeout(wxCityStop);
    if (!wxCityPending) return;
    wxCityTimer = setInterval(wxPlacePoll, 300);
    wxCityStop = setTimeout(()=>{ wxCityPending = null; clearInterval(wxCityTimer); }, 30000);
  }
  function applyWxToCalendar(force){
    const region = ctx.getRegion();
    const scheme = ctx.getScheme();
    const place = document.querySelector('[data-wx-place]');
    const lat = document.querySelector('[data-wx-lat]');
    const lon = document.querySelector('[data-wx-lon]');
    if (!place && !lat){ wxPending = true; return; }   // виджет ещё не отрисован — повторим при открытии Календаря
    if (lat && region.lat != null) lat.value = region.lat;
    if (lon && region.lon != null) lon.value = region.lon;
    if (scheme.weather){
      if (region.city){ scheme.weather.place = region.city; scheme.weather.city = region.city; }
      if (region.lat != null){ scheme.weather.lat = region.lat; scheme.weather.latitude = region.lat; }
      if (region.lon != null){ scheme.weather.lon = region.lon; scheme.weather.longitude = region.lon; }
    }
    if (navigator.onLine && lat) lat.dispatchEvent(new Event('change', { bubbles:true }));
    if (navigator.onLine && lon) lon.dispatchEvent(new Event('change', { bubbles:true }));
    if (place && region.city){
      const cities = ctx.regionOptions().map(x => x.city);
      const cur = (place.value || '').trim();
      if (force || !cur || cities.includes(cur)) place.value = region.city;
    }
    startWxPlacePoll(region.city);
    ctx.weatherRefresh();
    wxPending = false;
  }
  function syncRegionUI(forceCity){
    const region = ctx.getRegion();
    const sel = document.getElementById('regionSelect');
    if (sel){
      sel.innerHTML = ctx.regionOptions().map(r => '<option value="' + r.id + '"' + (r.id === region.id ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('');
    }
    const tipEl = document.getElementById('regionTip');
    if (tipEl){
      tipEl.textContent = (region.tip || '') +
        (region.frostLast ? ' Заморозки: в среднем до ' + fmtFrost(region.frostLast) + ', первые — с ' + fmtFrost(region.frostFirst) + '.' : '');
    }
    const chip = document.getElementById('regionChip');
    if (chip){
      chip.textContent = region.name;
      chip.classList.toggle('hidden', region.id === baseRegion(ctx.getRegionsData()).id);
    }
    applyWxToCalendar(forceCity);
  }
  function onRegionChange(){
    const sel = document.getElementById('regionSelect'); if (!sel) return;
    ctx.getScheme().regionId = sel.value;
    ctx.commit();
    const region = ctx.getRegion();
    window.__sgRegion = region;
    ctx.applyRegionToPlants();
    ctx.applyRegionPhases();
    ctx.refreshCalendar();
    syncRegionUI(true);
    ctx.trackGoal('region_set', { id: region.id });
    ctx.showToast('Регион: ' + region.name + '. Каталог, Советчик, Календарь и Аналитика перестроены.');
    ctx.refreshPlants();
    ctx.refreshStatsOrHome();
    ctx.questCheck();
    ctx.unlock();
  }
  function init(){
    const sel = document.getElementById('regionSelect');
    if (sel) sel.addEventListener('change', onRegionChange);
  }
  function isPending(){ return wxPending; }
  return { syncRegionUI, applyWxToCalendar, isPending, init };
}