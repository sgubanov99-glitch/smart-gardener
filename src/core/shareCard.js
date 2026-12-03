// src/core/shareCard.js — «Открытка недели» share-loop (ревизия 3.77.1)
// 3.77.1: опциональная строка футера «Цветник: N клумб(ы)…» при model.flowers > 0 (передаёт ui/shareCardPreview.js;
//      без поля поведение идентично 3.36); культурные глифы открытка не рисует — эмодзи-проблема постера её не касалась
// Арт D-4: рамка 1240×400 (assets/report-frame.png) + сезонные позы Цыпы (tsypa-spring/summer/autumn/winter.png);
// поза выбирается по месяцу отчёта; офлайн — из precache SW; фолбэки: рамка → контур, поза → пропуск
import { artToDataUrl } from './artCache.js';   // резервный канал для арта (если SW-кэш пуст)
const CW = 1240, CH = 620;
const TSYPA_SEASON_SRC = {
  spring: 'assets/tsypa-spring.png',
  summer: 'assets/tsypa-summer.png',
  autumn: 'assets/tsypa-autumn.png',
  winter: 'assets/tsypa-winter.png'
};
const SEASON_PHRASE = {
  spring: 'Весна набирает ход — каждая грядка на своём месте!',
  summer: 'Лето в разгаре: успевай собирать и радоваться!',
  autumn: 'Осенний подсчёт: что посеяли — то и собрали!',
  winter: 'Зима не простаивает: планируем новый сезон!'
};
function seasonOfMonth(m){ if (m>=2 && m<=4) return 'spring'; if (m>=5 && m<=7) return 'summer'; if (m>=8 && m<=10) return 'autumn'; return 'winter'; }
function loadImg(src){
  return new Promise(res=>{ const img=new Image(); img.onload=()=>res(img); img.onerror=()=>res(null); img.src=src; });
}
function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}
/* model: { plotName, regionName, periodLabel, tasksDone, kgAct, streak, cultures, companions, flowers?, todayLabel } */
export async function exportShareCardPNG(model){
  if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch(e){} }
  const season = seasonOfMonth(new Date().getMonth());
  let frame = await loadImg('assets/report-frame.png');
  let tsypa = await loadImg(TSYPA_SEASON_SRC[season]);
  if (!frame || !tsypa){   // офлайн до кэша: пробуем data-URL из artCache
    try {
      if (!frame) frame = await loadImg(await artToDataUrl('assets/report-frame.png'));
      if (!tsypa) tsypa = await loadImg(await artToDataUrl(TSYPA_SEASON_SRC[season]));
    } catch(e){}
  }
  const canvas = document.createElement('canvas');
  canvas.width = CW; canvas.height = CH;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0,0,0,CH);
  g.addColorStop(0,'#F8F1E0'); g.addColorStop(1,'#F1E8D7');
  ctx.fillStyle = g; ctx.fillRect(0,0,CW,CH);
  if (frame) ctx.drawImage(frame, 0, 0, CW, 400);
  else { roundRect(ctx,24,24,CW-48,352,22); ctx.strokeStyle='#8A9B6E'; ctx.lineWidth=3; ctx.stroke(); }
  ctx.textAlign='center';
  ctx.font='400 46px Neucha, cursive'; ctx.fillStyle='#5E7247';
  ctx.fillText('Открытка недели', CW/2, 120);
  ctx.font='600 20px Manrope, sans-serif'; ctx.fillStyle='#3F3E3A';
  ctx.fillText(model.plotName || 'Мой участок', CW/2, 168);
  ctx.font='400 15px Manrope, sans-serif'; ctx.fillStyle='#8A7A5A';
  ctx.fillText((model.regionName ? model.regionName + ' · ' : '') + model.periodLabel, CW/2, 198);
  ctx.font='400 17px Neucha, cursive'; ctx.fillStyle='#6B6A64';
  ctx.fillText(SEASON_PHRASE[season], CW/2, 300);
  const tiles = [
    [String(model.tasksDone||0), 'задач за неделю'],
    [model.kgAct > 0 ? model.kgAct + ' кг' : '—', 'урожай записано'],
    [String(model.streak||0), 'дней серия'],
    [String(model.cultures||0), 'культур на участке']
  ];
  const tw = 220, gap = 20, x0 = 40, y0 = 440;
  tiles.forEach(([v,l],i)=>{
    const x = x0 + i*(tw+gap);
    roundRect(ctx,x,y0,tw,110,14); ctx.fillStyle='rgba(255,253,246,.94)'; ctx.fill();
    ctx.strokeStyle='rgba(138,155,110,.4)'; ctx.lineWidth=1.5; ctx.stroke();
    ctx.font='400 40px Neucha, cursive'; ctx.fillStyle='#5E7247';
    ctx.fillText(v, x+tw/2, y0+52);
    ctx.font='600 13px Manrope, sans-serif'; ctx.fillStyle='#6B6A64';
    ctx.fillText(l, x+tw/2, y0+84);
  });
  if (tsypa) ctx.drawImage(tsypa, CW-260, CH-260, 240, 240);   // сезонная Цыпа справа, поверх низа рамки
  ctx.textAlign='left'; ctx.font='400 12px Manrope, sans-serif'; ctx.fillStyle='#8A7A5A';
  let fy = CH-28;
  ctx.fillText('Создано в приложении «Умный садовод» · ' + model.todayLabel, 40, fy);
  if (model.companions > 0){ fy -= 22; ctx.fillText('Компаньоны вдоль грядок: ' + model.companions, 40, fy); }
  if (model.flowers > 0){ fy -= 22; ctx.fillText('Цветник: ' + model.flowers + ' клумб(ы) с цветочными культурами', 40, fy); }   // 3.77.1
  const blob = await new Promise(res=>canvas.toBlob(res,'image/png'));
  const filename = (((model.plotName||'').trim() || 'мой-участок').replace(/[/:*?"<>|]/g,'').replace(/\s+/g,'-')) + '-открытка.png';
  return { blob, filename };
}