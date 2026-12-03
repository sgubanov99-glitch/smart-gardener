// src/core/regions.js — ревизия 3.31: регионы, сезоны, заморозки
// 3.31: sowDelta убран (Советчик больше не пересчитывает месяцы — совет всегда по текущему месяцу);
//      добавлены seasonStartMonth/seasonEndMonth (границы сезона работ региона), isOffSeason,
//      frostAdviceLine (только межсезонье), seasonBounds (единый источник сезона для Аналитики/постера)
export async function loadRegions(){
  try {
    const r = await fetch('data/regions.json');
    if (r.ok) return await r.json();
  } catch(e){ /* офлайн до кэша — фолбэк ниже */ }
  return null;
}
export function regionList(data){
  return (data && Array.isArray(data.regions) && data.regions.length) ? data.regions : [];
}
export function baseRegion(data){
  return (data && data.base) || { id:'central', name:'Средняя полоса (Подмосковье)', city:'Москва', seasonStartMonth:4, seasonEndMonth:10, growthCoef:1, tip:'' };
}
export function regionOf(data, scheme){
  const list = regionList(data);
  const id = (scheme && scheme.regionId) || (data && data.base && data.base.id) || 'central';
  return list.find(r => r.id === id) || baseRegion(data);
}
/* MM-DD → DD.MM для показа */
export function fmtFrost(mmdd){
  if (!mmdd || typeof mmdd !== 'string' || mmdd.length < 5) return '';
  const p = mmdd.split('-');
  return p[1] + '.' + p[0];
}
/* Межсезонье: с последнего месяца сезона по первый месяц следующего включительно */
export function isOffSeason(region, month){
  const s = (region && region.seasonStartMonth) || 4;
  const e = (region && region.seasonEndMonth) || 10;
  return month >= e || month <= s;
}
/* Строка про заморозки — только в межсезонье; в сезон возвращает '' */
export function frostAdviceLine(region, month){
  if (!region || !isOffSeason(region, month)) return '';
  const start = fmtFrost(region.frostFirst);   // начало заморозков = конец текущего сезона
  const end   = fmtFrost(region.frostLast);    // окончание заморозков = старт следующего
  if (!start || !end) return '';
  return 'заморозки закрыли сезон с ' + start + ', следующий сезон — после ~' + end;
}
/* Границы сезона региона для года: единый источник для Аналитики, постера и прогресса */
export function seasonBounds(region, year){
  const s = (region && region.seasonStartMonth) || 4;
  const e = (region && region.seasonEndMonth) || 10;
  const last = new Date(year, e, 0).getDate();
  return {
    startMonth: s, endMonth: e,
    start: year + '-' + String(s).padStart(2,'0') + '-01',
    end:   year + '-' + String(e).padStart(2,'0') + '-' + last
  };
}