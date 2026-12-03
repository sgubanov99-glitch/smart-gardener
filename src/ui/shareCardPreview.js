// src/ui/shareCardPreview.js — ОТКРЫТКА НЕДЕЛИ: модель, предпросмотр, проводка в лист целей (вынесено из main.js при дроблении, ревизия 3.60)
// 3.36.x: оверлей предпросмотра (scPreview/scShare/scCopy/scDownload), закрытие по Escape/клику вне/крестику,
//      revocation blob URL при закрытии; disable кнопки на время рендера; цели report_shared{via}
// Лист целей и системный шеринг живут в ui/shareSheet.js: модуль инстанциирует sheetApi сам поверх СВОЕГО blob-состояния
import { exportShareCardPNG } from '../core/shareCard.js';
import { createShareSheet } from './shareSheet.js';

function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }

export function createShareCardPreview(ctx){
  // ctx: { getScheme, getRegion, ensureProgress, countCompanions, showToast, trackGoal, onShared }
  let shareCardBlobUrl = null;
  let shareCardBlob = null;
  let shareCardFilename = '';

  function close(){
    const ov = document.getElementById('shareCardOverlay');
    if (ov) ov.remove();
    if (shareCardBlobUrl){ URL.revokeObjectURL(shareCardBlobUrl); shareCardBlobUrl = null; }
  }
  const sheetApi = createShareSheet({
    getBlob: ()=>shareCardBlob,
    getFilename: ()=>shareCardFilename,
    showToast: ctx.showToast,
    trackGoal: ctx.trackGoal,
    onShared: ()=>ctx.onShared(),
    closePreview: close
  });

  function model(){
    const today = new Date();
    const weekAgo = new Date(Date.now() - 6*86400000);
    const fmt = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const wa = fmt(weekAgo), td = fmt(today);
    const scheme = ctx.getScheme();
    const store = scheme.completedTasks || {};
    let tasksDone = 0;
    Object.values(store).forEach(v=>{ if (v && v.at >= wa && v.at <= td) tasksDone++; });
    let kgAct = 0;
    scheme.objects.forEach(o=>{ kgAct += Number(o.actual_yield_kg)||0; (o.greenhouseBedYields||[]).forEach(x=>kgAct+=Number(x)||0); });
    kgAct = Math.round(kgAct*10)/10;
    const cultures = new Set();
    scheme.objects.forEach(o=>{ if (o.culture) cultures.add(o.culture); (o.greenhouseBedCultures||[]).forEach(c=>{ if (c) cultures.add(c); }); });
    const pr = ctx.ensureProgress(scheme);
    const region = ctx.getRegion();
    const pad2 = n=>String(n).padStart(2,'0');
    return {
      plotName: (scheme.plotName||'').trim(),
      regionName: region.name,
      periodLabel: pad2(weekAgo.getDate())+'.'+pad2(weekAgo.getMonth()+1)+' – '+pad2(today.getDate())+'.'+pad2(today.getMonth()+1)+'.'+today.getFullYear(),
      tasksDone, kgAct,
      streak: pr.streak.count,
      cultures: cultures.size,
      companions: ctx.countCompanions(),
      flowers: (scheme.objects||[]).filter(o=>o.type==='flowerbed'&&o.culture).length,
      todayLabel: pad2(today.getDate())+'.'+pad2(today.getMonth()+1)+'.'+today.getFullYear()
    };
  }

  async function open(){
    const btn = document.getElementById('shareCardBtn');
    try {
      if (btn) btn.disabled = true;
      ctx.showToast('Рисуем открытку…');
      const { blob, filename } = await exportShareCardPNG(model());
      shareCardBlob = blob;
      shareCardBlobUrl = URL.createObjectURL(blob);
      shareCardFilename = filename;
      const ov = document.createElement('div');
      ov.id = 'shareCardOverlay';
      ov.className = 'overlay';
      ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true'); ov.setAttribute('aria-label','Открытка недели');
      ov.innerHTML = '<div class="modal" style="max-width:560px;text-align:center">' +
        '<div class="modal-head"><h2>Открытка недели</h2><button type="button" class="m-close" id="scClose" aria-label="Закрыть">✕</button></div>' +
        '<img id="scPreview" src="' + shareCardBlobUrl + '" alt="Предпросмотр открытки" style="width:100%;border-radius:12px;box-shadow:var(--shadow-s);margin:8px 0" />' +
        '<div class="an-kpi-sub">' + esc(filename) + '</div>' +
        '<div class="modal-actions" style="justify-content:center;flex-wrap:wrap">' +
          '<button type="button" class="btn btn-olive" id="scShare">Поделиться…</button>' +
          '<button type="button" class="btn" id="scCopy">Копировать</button>' +
          '<button type="button" class="btn" id="scDownload">Скачать PNG</button>' +
        '</div>' +
        '<div class="an-kpi-sub">Ничего не отправляется автоматически: передача начнётся только после «Поделиться…» и выбора получателя в системном меню либо через внутренний список способов.</div>' +
        '</div>';
      document.body.appendChild(ov);
      ov.querySelector('#scClose').addEventListener('click', close);
      ov.addEventListener('pointerdown', (e)=>{ if (e.target === ov) close(); });
      document.addEventListener('keydown', function escSc(e){ if (e.key === 'Escape'){ close(); document.removeEventListener('keydown', escSc); } });
      ov.querySelector('#scDownload').addEventListener('click', ()=>{ sheetApi.download(); close(); });
      ov.querySelector('#scCopy').addEventListener('click', async ()=>{
        if (!shareCardBlob || !sheetApi.canCopy()){ ctx.showToast('Копирование не поддерживается этим браузером — используйте «Скачать PNG»'); return; }
        try {
          await sheetApi.copy();
          ctx.trackGoal('report_shared', { via:'copy' });
          ctx.showToast('Картинка скопирована — можно вставить в сообщение или письмо ✓');
          close();
        } catch(e){ console.error('clipboard.write:', e); ctx.showToast('Не удалось скопировать — используйте «Скачать PNG»'); }
      });
      ov.querySelector('#scShare').addEventListener('click', ()=>{ sheetApi.runSystemShare(); });
    } catch(e){ console.error('exportShareCardPNG:', e); ctx.showToast('Не удалось собрать открытку'); }
    finally { if (btn) btn.disabled = false; }
  }

  function init(){
    const btn = document.getElementById('shareCardBtn');
    if (btn) btn.addEventListener('click', open);
  }
  return { open, close, model, sheetApi, init };
}