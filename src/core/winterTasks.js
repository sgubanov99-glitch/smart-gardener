// src/core/winterTasks.js — зимние задачи Календаря (дек–фев), вынесено из main.js при дроблении (ревизия 3.49, поведение 3.40 1:1)
// 6 сюжетных дат участка + ежемесячные проверки многолетников/теплиц 15.12/15.01/15.02; Юг без снежных работ;
// окно генерации [−7, +400], годы y−1…y+2; bed_id='plot' для участковых, id объекта для персональных
import { todayISO, addDaysISO2 } from './dates.js';

export const WINTER_PLOT_TASKS = [
  { m:12, d:5,  cat:'protection', name:'защита от грызунов: проверить обвязку штамбов и отвлекающие приманки' },
  { m:12, d:20, cat:'care',       name:'снегозадержание: набросить снег на гряды, приствольные круги и ягодник', noSnow:true },
  { m:1,  d:10, cat:'care',       name:'перебрать семена, проверить сроки и составить план посевов на сезон' },
  { m:1,  d:25, cat:'harvest',    name:'проверить хранилище: убрать порчу, проветрить погреб и кладовую' },
  { m:2,  d:5,  cat:'planting',   name:'подготовить рассадные ёмкости и грунт, проверить фитолампы' },
  { m:2,  d:20, cat:'care',       name:'наточить инструмент и сверить план обрезок перед сезоном' }
];
function winterPerennialName(noSnow){ return noSnow ? 'проверить укрытия и побелку штамбов' : 'проверить укрытия, побелку и стряхнуть снег с ветвей'; }
function winterGreenhouseName(noSnow){ return noSnow ? 'проветрить теплицу в солнечный день, проверить каркас' : 'проветрить теплицу в солнечный день, проверить каркас после снегопада'; }
export function addWinterTasks(bd, objects, region){   // регион передаётся явно (noSnow для Юга)
  if (!objects || !objects.length) return bd;
  const noSnow = !!(region && region.id === 'south');
  const today = todayISO();
  const minD = addDaysISO2(today, -7), maxD = addDaysISO2(today, 400);
  const year = Number(today.slice(0,4));
  const push = (date, bedId, name, cat, crop)=>{
    if (date < minD || date > maxD) return;
    const arr = bd[date] || (bd[date] = []);
    if (!arr.some(t => t.bed_id === bedId && t.name === name)) arr.push({ date, bed_id: bedId, name, category: cat, crop: crop || null, priority: 'medium' });
  };
  for (let y = year - 1; y <= year + 2; y++){
    WINTER_PLOT_TASKS.forEach(t=>{
      if (noSnow && t.noSnow) return;
      push(y + '-' + String(t.m).padStart(2,'0') + '-' + String(t.d).padStart(2,'0'), 'plot', 'Участок: ' + t.name, t.cat);
    });
    [12,1,2].forEach(m=>{
      const date = y + '-' + String(m).padStart(2,'0') + '-15';
      objects.forEach(o=>{
        if (o.type === 'tree' || o.type === 'bush') push(date, o.id, winterPerennialName(noSnow), 'protection', o.culture);
        if (o.type === 'greenhouse') push(date, o.id, winterGreenhouseName(noSnow), 'care');
      });
    });
  }
  return bd;
}