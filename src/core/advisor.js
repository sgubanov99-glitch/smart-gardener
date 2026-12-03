// src/core/advisor.js — СОВЕТЧИК: пузырь с советом месяца (вынесено из main.js при дроблении, ревизия 3.56)
// 3.31/3.30: совет сезона по региону (advices.json → adviceFor), группы «посадить/собрать» по месяцам из plants,
//      строка заморозков (frostAdviceLine), иконка погоды, счётчик counters.advisor + цель open_advisor;
// 3.42: строка «Свободные гряды — засевайте сидератами» (авг–окт, isBedFinished); закрытие по клику вне пузыря
// Фабрика createAdvisor(ctx): зависимости передаются явно, глобалов main.js нет
import { frostAdviceLine } from './regions.js';

const MONTHS_LOW = ['январ','феврал','март','апрел','ма','июн','июл','август','сентябр','октябр','ноябр','декабр'];
const MONTHS_NOM = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const WX_ICON = { normal:'si-sun', drought:'si-drought', rain:'si-rain', cold:'si-cold' };
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
function siteIconSafe(id){ return `<svg class="ic-site" aria-hidden="true"><use href="#${id}"></use></svg>`; }
function groupByType(list){
  const g = { 'Овощи':[], 'Зелень':[], 'Ягоды':[], 'Деревья':[], 'Кустарники':[], 'Цветы':[], 'Декор. кустарники':[] };   // 3.74
  list.forEach(p => {
    const t = String((p && p.type) || 'овощ').toLowerCase();
    if (t.includes('дерево')) g['Деревья'].push(p.name);
    else if (t.includes('декор')) g['Декор. кустарники'].push(p.name);   // 3.74
    else if (t.includes('цветок')) g['Цветы'].push(p.name);              // 3.74
    else if (t.includes('кустарник')) g['Кустарники'].push(p.name);
    else if (t.includes('ягода')) g['Ягоды'].push(p.name);
    else if (t.includes('зелень')) g['Зелень'].push(p.name);
    else g['Овощи'].push(p.name);
  });
  return Object.keys(g).filter(k => g[k].length).map(k => `<div class="m-row"><b>${k}:</b> ${g[k].join(', ')}</div>`).join('');
}

export function createAdvisor(ctx){
  // ctx: { getScheme, getPlants, getRegion, adviceFor, isBedFinished, applyRegionToPlants,
  //        ensureProgress, maybeUnlock, trackGoal, fixRelativeImages, getWeatherMode }
  function open(){
    ctx.applyRegionToPlants();
    const bubble = document.getElementById('tipBubble'); if (!bubble) return;
    if (!bubble.classList.contains('hidden')) { bubble.classList.add('hidden'); return; }   // повторный тап — закрыть
    ctx.ensureProgress(ctx.getScheme()).counters.advisor++;
    ctx.maybeUnlock();
    ctx.trackGoal('open_advisor', { region: ctx.getRegion().id });
    const now = new Date();
    const region = ctx.getRegion();
    const m = MONTHS_LOW[now.getMonth()];
    const plants = ctx.getPlants();
    const sowP = plants.filter(p=>((p.sowing_timing||p.sowing)||'').toLowerCase().includes(m));
    const harP = plants.filter(p=>((p.harvest_timing||p.harvest)||'').toLowerCase().includes(m));
    const frostLine = frostAdviceLine(region, now.getMonth()+1);
    const wIcon = WX_ICON[ctx.getWeatherMode()] || 'si-sun';
    const body = (!sowP.length && !harP.length)
      ? '<div class="m-row">В этом месяце в открытом грунте обычно не сажают и не собирают — загляните в «Календарь», там актуальные задачи по фазам.</div>'
      : '<b>Сейчас можно посадить:</b><br>' + groupByType(sowP) +
        '<b>Пора собирать:</b><br>' + groupByType(harP);
    const freeBeds = (ctx.getScheme().objects||[]).filter(o=>(o.type==='bed'||o.type==='greenhouse') && ctx.isBedFinished(o));
    const sidLine = (freeBeds.length && [7,8,9].includes(now.getMonth()))
      ? '<b>Свободные гряды — засевайте сидератами:</b><br><div class="m-row">' + freeBeds.map(o=>esc(o.name)).join(', ') + ' — горчица, фацелия или овёс оздоровят почву к следующему сезону.</div>'
      : '';
    bubble.innerHTML =
      '<button type="button" class="tip-close" id="tipClose" aria-label="Закрыть">✕</button>' +
      '<strong style="font-family:\'Neucha\';font-size:19px;display:inline-flex;align-items:center;gap:6px"><img src="assets/chick.svg" alt="" style="width:28px;height:28px" />Советчик · ' + MONTHS_NOM[now.getMonth()].toLowerCase() + '</strong>' +
      '<div class="tip-season"><b>Совет сезона · ' + esc(region.name) + '</b> ' + siteIconSafe(wIcon) + ' ' + esc(ctx.adviceFor(region, now.getMonth())) + (region.tip ? ' ' + esc(region.tip) : '') + '</div>' +
      (frostLine ? '<div class="m-row">' + siteIconSafe('si-cold') + ' <b>Заморозки:</b> ' + esc(frostLine) + '.</div>' : '') +
      '<span class="tip-count">посадить сейчас: ' + sowP.length + ' · собрать: ' + harP.length + '</span><br><br>' +
      sidLine + body + 'В засуху — полив и мульча! ' + siteIconSafe('si-water');
    const tc = bubble.querySelector('#tipClose');
    if (tc) tc.addEventListener('click', (e)=>{ e.stopPropagation(); bubble.classList.add('hidden'); });
    bubble.classList.remove('hidden');
    ctx.fixRelativeImages(bubble);
  }
  function init(){
    const btn = document.getElementById('advisorBtn');
    if (btn) btn.addEventListener('click', open);
    const mob = document.getElementById('advisorBtnMob');
    if (mob) mob.addEventListener('click', ()=>{ const a = document.getElementById('advisorBtn'); if (a) a.click(); });
    document.addEventListener('pointerdown', (e)=>{   // клик вне пузыря — закрыть
      const b = document.getElementById('tipBubble');
      if (b && !b.classList.contains('hidden') && !e.target.closest('#tipBubble') && !e.target.closest('#advisorBtn') && !e.target.closest('#advisorBtnMob')) b.classList.add('hidden');
    });
  }
  return { open, init };
}