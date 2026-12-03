// src/core/flowerTasks.js — задачи Календаря для цветов и декоративных кустарников (ревизия 3.74)
// Управляется флагами flower_tasks в plants.json (без phases.json/phaseMachine): рассада → высадка после заморозка,
// луковицы (осень/весна/выкопка), удаление отцветших соцветий в окне цветения, обрезка и укрытие многолетников,
// формирующая обрезка декор-кустарников. Окно генерации [−7, +400] дней, годы y и y+1.
import { frostToDate } from './seasonEvents.js';
import { todayISO, addDaysISO2 } from './dates.js';

function norm(s){ return String(s||'').trim().toLowerCase(); }
function isFlowerish(p){ return !!(p && (p.flower || p.decor || p.flower_tasks)); }

export function addFlowerTasks(bd, objects, region){
  if (!objects || !objects.length) return bd;
  const today = todayISO();
  const minD = addDaysISO2(today, -7), maxD = addDaysISO2(today, 400);
  const year = Number(today.slice(0,4));
  const push = (date, bedId, name, cat, crop)=>{
    if (!date || date < minD || date > maxD) return;
    const arr = bd[date] || (bd[date] = []);
    if (!arr.some(t => t.bed_id === bedId && t.name === name)) arr.push({ date, bed_id: bedId, name, category: cat, crop: crop || null, priority: 'medium' });
  };
  const d = (y,m,day)=> y + '-' + String(m).padStart(2,'0') + '-' + String(day).padStart(2,'0');
  objects.forEach(o=>{
    if (!o.culture) return;
    if (!['flowerbed','bed','bush'].includes(o.type)) return;
    const p = (window.__sgPlantsAll || []).find(x=>norm(x.name)===norm(o.culture));
    if (!isFlowerish(p)) return;
    const ft = p.flower_tasks || {};
    const bloom = Array.isArray(ft.bloom) ? ft.bloom : null;
    for (const y of [year, year+1]){
      if (ft.seedling_sow_month) push(d(y, ft.seedling_sow_month, 10), o.id, 'Посеять на рассаду: ' + o.culture + ' на «' + o.name + '» (высадка в грунт после заморозков)', 'planting', o.culture);
      if (ft.sow_month) push(d(y, ft.sow_month, 15), o.id, 'Посеять в грунт: ' + o.culture + ' на «' + o.name + '»', 'planting', o.culture);
      if (ft.bulb_plant_month === 9) push(d(y, 9, 25), o.id, 'Посадить луковицы: ' + o.culture + ' на «' + o.name + '» (глубина 3 высоты луковицы)', 'planting', o.culture);
      if (ft.bulb_plant_month && ft.bulb_plant_month !== 9){
        let date = d(y, ft.bulb_plant_month, 20);
        if (region && region.frostLast){ const lf = frostToDate(region.frostLast, y); if (lf && addDaysISO2(lf, 7) > date) date = addDaysISO2(lf, 7); }
        push(date, o.id, 'Высадить клубни/корневища: ' + o.culture + ' на «' + o.name + '» (после угрозы заморозков)', 'planting', o.culture);
      }
      if (ft.seedling_sow_month && region && region.frostLast){
        const lf = frostToDate(region.frostLast, y);
        if (lf) push(addDaysISO2(lf, ft.transplant_after_frost || 7), o.id, 'Высадить в грунт: ' + o.culture + ' на «' + o.name + '» (рассада после заморозков)', 'planting', o.culture);
      }
      if (bloom && ft.deadhead){
        for (let m = bloom[0]; m <= bloom[1]; m++) push(d(y, m, 15), o.id, 'Удалить отцветшие соцветия: ' + o.culture + ' на «' + o.name + '»', 'pruning', o.culture);
      }
      if (ft.bulb_dig_month) push(d(y, ft.bulb_dig_month, 20), o.id, 'Выкопать и убрать на хранение луковицы/клубни: ' + o.culture + ' с «' + o.name + '»', 'care', o.culture);
      if (ft.prune_month) push(d(y, ft.prune_month, 10), o.id, (p.decor ? 'Формирующая обрезка: ' : 'Обрезка стеблей: ') + o.culture + ' на «' + o.name + '»', 'pruning', o.culture);
      if (ft.cover_month) push(d(y, ft.cover_month, 25), o.id, 'Укрыть многолетник: ' + o.culture + ' на «' + o.name + '» (мульча 5–7 см)', 'protection', o.culture);
    }
  });
  return bd;
}