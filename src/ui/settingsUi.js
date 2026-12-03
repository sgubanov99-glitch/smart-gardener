// src/ui/settingsUi.js — модалка настроек схемы: открытие/закрытие, пресеты размеров, солнечный компас
// (вынесено из main.js при дроблении, ревизия 3.61; поведение 3.30/3.32 сохранено 1:1)
// Открытие модалки синхронизирует регион (ctx.syncRegionUI) и поля schemeView (ctx.syncSettingsUI = schemeView._syncSettingsUI);
// пресеты .ss-preset пишут #plotW/#plotL через событие 'change' (обработчики размеров живут в schemeView);
// компас #sunCompass кликом по [data-sun] пишет #sunDir и dispatch'ит 'change' (поворот схемы — в schemeView)
const SUN_NAMES = { N:'Север', S:'Юг', E:'Восток', W:'Запад', NE:'С-В', NW:'С-З', SE:'Ю-В', SW:'Ю-З' };

export function createSettingsUi(ctx){
  // ctx: { syncRegionUI, syncSettingsUI }
  function updateCompass(){
    const sel = document.getElementById('sunDir'), c = document.getElementById('sunCompass');
    if (!sel || !c) return;
    c.querySelectorAll('[data-sun]').forEach(b=>b.classList.toggle('active', b.dataset.sun===sel.value));
    const center = c.querySelector('.ss-compass-center');
    if (center) center.textContent = SUN_NAMES[sel.value] || 'Юг';
  }
  function open(){
    const ov = document.getElementById('schemeSettingsOverlay');
    if (ov) ov.classList.remove('hidden');
    updateCompass();
    ctx.syncRegionUI();
    ctx.syncSettingsUI();
  }
  function close(){
    const ov = document.getElementById('schemeSettingsOverlay');
    if (ov) ov.classList.add('hidden');
  }
  function init(){
    const btn = document.getElementById('schemeSettingsBtn');
    if (btn) btn.addEventListener('click', open);
    const cls = document.getElementById('schemeSettingsClose');
    if (cls) cls.addEventListener('click', close);
    const ov = document.getElementById('schemeSettingsOverlay');
    if (ov) ov.addEventListener('pointerdown', (e)=>{ if (e.target === ov) close(); });   // тап по фону — закрыть
    document.querySelectorAll('.ss-preset').forEach(b=>b.addEventListener('click', ()=>{
      const [w,l] = String(b.dataset.preset||'12,8').split(',').map(Number);
      const pw = document.getElementById('plotW'), pl = document.getElementById('plotL');
      if (pw){ pw.value = w; pw.dispatchEvent(new Event('change')); }
      if (pl){ pl.value = l; pl.dispatchEvent(new Event('change')); }
    }));
    const comp = document.getElementById('sunCompass');
    if (comp) comp.addEventListener('click', (e)=>{
      const b = e.target.closest('[data-sun]'); if (!b) return;
      const sel = document.getElementById('sunDir'); if (!sel) return;
      sel.value = b.dataset.sun; sel.dispatchEvent(new Event('change'));
      updateCompass();
    });
    updateCompass();   // стартовое состояние стрелки/подписи
  }
  return { updateCompass, open, close, init };
}