// src/ui/shareSheet.js — лист целей «Куда отправить?» + системный шеринг открытки (вынесено при дроблении, ревизия 3.46)
// 3.36.3: chooser-фолбэки (resolve < 800 мс / canShare=false), копирование ClipboardItem, новая вкладка, скачивание;
//      цели report_shared{via: share|share-instant|copy|tab|tab-blocked|download|cancelled}
// Фабрика createShareSheet(ctx): blob/имя читает из ctx, счётчики/квест — через ctx.onShared()
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
export function createShareSheet(ctx){
  // ctx: { getBlob, getFilename, showToast, trackGoal, onShared }
  function canCopy(){ return !!(window.ClipboardItem && navigator.clipboard && typeof navigator.clipboard.write === 'function'); }
  function copy(){ return navigator.clipboard.write([ new ClipboardItem({ 'image/png': ctx.getBlob() }) ]); }
  function openTab(){
    const url = URL.createObjectURL(ctx.getBlob());
    const w = window.open(url, '_blank');
    setTimeout(()=>URL.revokeObjectURL(url), 120000);
    return !!w;
  }
  function download(){
    const url = URL.createObjectURL(ctx.getBlob());
    const a = document.createElement('a');
    a.href = url; a.download = ctx.getFilename();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 1000);
    ctx.trackGoal('report_shared', { via:'download' });
    ctx.onShared();
    ctx.showToast('Открытка сохранена в загрузки ✓');
  }
  function showTargetSheet(reason){
    const old = document.getElementById('scTargetSheet'); if (old) old.remove();
    let canSys = false;
    try { canSys = !!(ctx.getBlob() && navigator.canShare && navigator.canShare({ files:[ new File([ctx.getBlob()], ctx.getFilename(), { type:'image/png' }) ] })); } catch(e){}
    const sheet = document.createElement('div');
    sheet.id = 'scTargetSheet'; sheet.className = 'overlay';
    sheet.setAttribute('role','dialog'); sheet.setAttribute('aria-modal','true'); sheet.setAttribute('aria-label','Куда отправить открытку');
    sheet.innerHTML = '<div class="modal" style="max-width:440px">' +
      '<div class="modal-head"><h2>Куда отправить?</h2><button type="button" class="m-close" id="scTClose" aria-label="Закрыть">✕</button></div>' +
      (reason ? '<div class="an-kpi-sub" style="margin:0 0 10px">' + esc(reason) + '</div>' : '') +
      '<div style="display:flex;flex-direction:column;gap:8px">' +
        (canSys ? '<button type="button" class="btn btn-olive" id="scTSystem">Системное меню «Поделиться»</button>' : '') +
        (canCopy() ? '<button type="button" class="btn" id="scTCopy">Скопировать картинку в буфер</button>' : '') +
        '<button type="button" class="btn" id="scTTab">Открыть в новой вкладке</button>' +
        '<button type="button" class="btn" id="scTDownload">Скачать PNG</button>' +
      '</div>' +
      '<div class="an-kpi-sub" style="margin-top:10px">Из новой вкладки картинку можно перетащить мышью в письмо или мессенджер; из буфера — вставить Ctrl+V.</div>' +
      '</div>';
    document.body.appendChild(sheet);
    const close = ()=>{ sheet.remove(); };
    sheet.querySelector('#scTClose').addEventListener('click', close);
    sheet.addEventListener('pointerdown', (e)=>{ if (e.target === sheet) close(); });
    const sys = sheet.querySelector('#scTSystem');
    if (sys) sys.addEventListener('click', ()=>{ close(); runSystemShare(); });
    const cp = sheet.querySelector('#scTCopy');
    if (cp) cp.addEventListener('click', async ()=>{
      try {
        await copy();
        ctx.trackGoal('report_shared', { via:'copy' });
        ctx.showToast('Картинка скопирована — вставьте в сообщение или письмо ✓');
        close();
        if (ctx.closePreview) ctx.closePreview();
      } catch(e){ console.error('clipboard.write:', e); ctx.showToast('Не удалось скопировать — попробуйте «Скачать PNG»'); }
    });
    sheet.querySelector('#scTTab').addEventListener('click', ()=>{
      const ok = openTab();
      ctx.trackGoal('report_shared', { via: ok ? 'tab' : 'tab-blocked' });
      if (ok) ctx.showToast('Открытка открыта в новой вкладке ✓');
      else ctx.showToast('Браузер заблокировал новую вкладку — разрешите всплывающие окна или скачайте файл');
      close();
    });
    sheet.querySelector('#scTDownload').addEventListener('click', ()=>{ download(); close(); if (ctx.closePreview) ctx.closePreview(); });
  }
  function runSystemShare(){
    const blob = ctx.getBlob();
    if (!blob) return;
    let file = null;
    try { file = new File([blob], ctx.getFilename(), { type:'image/png' }); } catch(e){}
    if (!file || !navigator.canShare || !navigator.canShare({ files:[file] })){
      showTargetSheet('Система не поддерживает шеринг файлов — выберите другой способ отправки:');
      return;
    }
    const t0 = Date.now();
    navigator.share({ files:[file], title:'Умный садовод — открытка недели' })
      .then(()=>{
        const dt = Date.now() - t0;
        if (dt < 800){
          ctx.trackGoal('report_shared', { via:'share-instant' });
          showTargetSheet('Системное окно закрылось, не предложив цели. Выберите другой способ отправки:');
        } else {
          ctx.trackGoal('report_shared', { via:'share' });
          ctx.onShared();
          ctx.showToast('Шеринг завершён: открытка передана в выбранное приложение ✓');
          if (ctx.closePreview) ctx.closePreview();
        }
      })
      .catch(e=>{
        if (e && e.name === 'AbortError'){ ctx.trackGoal('report_shared', { via:'cancelled' }); ctx.showToast('Отправка отменена — открытка осталась в предпросмотре'); }
        else { console.error('navigator.share:', e); showTargetSheet('Системный шеринг недоступен (' + ((e && e.message) || 'ошибка') + '). Выберите другой способ:'); }
      });
  }
  return { canCopy, copy, openTab, download, showTargetSheet, runSystemShare };
}