// src/core/tsypaUi.js — демо-подсказки (demoHint*) + режимы авто-Цыпы (вынесено из main.js при дроблении, ревизия 3.69)
// 3.7: демо-пузырь у объекта (DEMO_HINTS по типам), позиционирование справа/слева с flip, подавление 10 с после закрытия,
//      класс demo-focus на plotBox, sync при скролле plotWrap/resize/выделении; в не-демо режиме — одноразовые подсказки
//      sg-object-hint через tsypaSay с seen-сетом sg-obj-hint-seen
// 3.11: авто-режим обычной Цыпы: флаг sg-tsypa-auto (дефолт по legacy-флагам онбординга), класс tsypa-silent,
//      тумблер #tsypaAutoToggle с тостом, показ пузыря по клику на 10 с только на десктопе (min-width:901px)
export function createTsypaUi(ctx){
  // ctx: { getScheme, isIsoOn, getSelectedObjId, tsypaSay, showToast, refreshTsypa }
  let demoHintObjId = null;
  const demoHintSuppressed = new Map();
  let tsypaSilentTimer = 0;

  const DEMO_HINTS = {
    building: (o)=>`Это Постройка «${o.name}». Вручную Вы можете изменить Название, размеры (длину, ширину, высоту) и ориентацию объекта на схеме. Высота объекта влияет на размер тени — это важно учесть при посадке растений. Также Вы можете добавлять Заметки в Журнал объекта.`,
    greenhouse: (o)=>`Это Теплица «${o.name}». Вручную задайте количество грядок (1–4), Культуру и Дату посадки для каждой грядки, размеры и ориентацию — по ним приложение построит фазовый календарь и рассчитает оценку урожая. Фазы, задачи и авто-заметки формируются самим приложением; Ваши записи — в Журнале объекта.`,
    bed: (o)=>`Это Грядка «${o.name}». Вручную укажите Культуру, Дату посадки, размеры и ориентацию — по ним приложение построит фазы и задачи календаря. Поля «Посажено растений» и «Фактический урожай» заполняйте по сезону: они уточняют прогноз и аналитику урожая. Заметки и авто-записи — в Журнале объекта.`,
    tree: (o)=>`Это Дерево «${o.name}». Вручную укажите Культуру и Дату посадки: по возрасту приложение определит год первого плодоношения и не будет давать лишних задач и прогнозов молодому саженцу. Размеры и высоту можно менять — высота влияет на тень. Заметки — в Журнале объекта.`,
    bush: (o)=>`Это Кустарник «${o.name}». Вручную укажите Культуру и Дату посадки: возраст учитывается в задачах и оценке урожая. Размеры можно менять; Заметки и авто-записи — в Журнал объекта.`,
    flowerbed: (o)=>`Это Клумба «${o.name}». Вручную укажите Культуру (цветы или декоративные кустарники), Дату посадки и размеры — задачи посева, высадки, удаления отцветших соцветий, обрезки и укрытия приложение построит само по флагам flower_tasks из справочника. Заметки и авто-записи — в Журнале объекта.`   // 3.75
  };
  const DEMO_HINT_IMG = { flowerbed: 'assets/demo-flowerbed.svg' };   // 3.77: кадр V2 с маскотом #tsypa
  function objHintText(d){
    if (d.type === 'building') return 'Цыпа подсказывает: у постройки вручную заполни Название и Высоту (высота нужна для расчёта теней). Остальное — по желанию!';
    if (d.type === 'greenhouse') return 'Цыпа подсказывает: у теплицы вручную выбери культуры по грядкам и даты посадки. Фазы, задачи и оценку урожая я посчитаю сама!';
    if (d.type === 'flowerbed') return 'Цыпа подсказывает: у клумбы вручную выбери цветочную культуру и дату посадки — задачи цветения и ухода я посчитаю сама!';   // 3.75
    return 'Цыпа подсказывает: вручную — Название, Культуру и Дату посадки; «Посажено растений» и «Фактический урожай» — твои записи по сезону. Фазы, задачи, оценку урожая и авто-заметки приложение сформирует само!';
  }
  function show(obj){
    const sup = demoHintSuppressed.get(obj.id);
    if (sup && Date.now() - sup < 10000) return;
    const el = document.getElementById('demoTsypa');
    const bubble = document.getElementById('demoTsypaBubble');
    if (!el || !bubble) return;
    demoHintObjId = obj.id;
    const txt = (DEMO_HINTS[obj.type] || DEMO_HINTS.bed)(obj);
    const img = DEMO_HINT_IMG[obj.type];
    if (img){ bubble.innerHTML = '<img class="demo-hint-img" src="' + img + '" alt="" />' + txt; } else { bubble.textContent = txt; }   // 3.77
    el.classList.remove('hidden');
    const box = document.getElementById('plotBox');
    if (box) box.classList.add('demo-focus');
    place(obj.id);
  }
  function place(id){
    const el = document.getElementById('demoTsypa');
    const objEl = document.querySelector('#plot .obj[data-id="' + id + '"]');
    if (!el || el.classList.contains('hidden') || !objEl) return;
    const r = objEl.getBoundingClientRect();
    const ew = el.offsetWidth || 260, eh = el.offsetHeight || 110;
    let left = r.right + 12, flip = false;
    if (left + ew > window.innerWidth - 8) { left = r.left - ew - 12; flip = true; }
    if (left < 8) left = Math.max(8, Math.min(window.innerWidth - ew - 8, r.left));
    let top = r.top + r.height / 2 - eh / 2;
    top = Math.max(70, Math.min(window.innerHeight - eh - 90, top));
    el.style.left = left + 'px'; el.style.top = top + 'px';
    el.classList.toggle('flip', flip);
  }
  function sync(){
    if (demoHintObjId == null) return;
    const scheme = ctx.getScheme();
    const obj = scheme.objects.find(o=>o.id===demoHintObjId);
    if (!obj || !scheme.demoMode || ctx.isIsoOn() || ctx.getSelectedObjId() !== demoHintObjId) { hide(); return; }
    place(demoHintObjId);
  }
  function hide(){
    if (demoHintObjId == null) return;
    demoHintSuppressed.set(demoHintObjId, Date.now());
    demoHintObjId = null;
    const el = document.getElementById('demoTsypa');
    if (el) el.classList.add('hidden');
    const box = document.getElementById('plotBox');
    if (box) box.classList.remove('demo-focus');
  }
  function autoWanted(){
    let v = null;
    try { v = localStorage.getItem('sg-tsypa-auto'); } catch(e){}
    if (v === null){
      const legacy = ['sg-tutorial-seen','sg-autosave','sg-hints-seen','sg-welcome-seen'].some(k=>{ try { return !!localStorage.getItem(k); } catch(e){ return false; } });
      v = legacy ? '1' : '0';
      try { localStorage.setItem('sg-tsypa-auto', v); } catch(e){}
    }
    return v === '1';
  }
  function applyMode(){
    const el = document.getElementById('tsypa');
    if (!el) return;
    const auto = autoWanted();
    el.classList.toggle('tsypa-silent', !auto);
    const t = document.getElementById('tsypaAutoToggle');
    if (t) t.checked = auto;
  }
  function init(){
    if (!document.getElementById('sg-demohint-css')){   // 3.77
      const st = document.createElement('style');
      st.id = 'sg-demohint-css';
      st.textContent = '.demo-hint-img{width:100%;max-width:236px;display:block;margin:0 auto 6px;border-radius:10px}';
      document.head.appendChild(st);
    }
    let seen = new Set();
    try { seen = new Set(JSON.parse(localStorage.getItem('sg-obj-hint-seen') || '[]')); } catch(e){}
    window.addEventListener('sg-object-hint', (e)=>{
      const d = e.detail || {};
      if (d.id == null) return;
      const scheme = ctx.getScheme();
      if (scheme.demoMode) { const obj = scheme.objects.find(o=>o.id===d.id); if (obj) show(obj); return; }
      if (seen.has(d.id)) return;
      seen.add(d.id);
      try { localStorage.setItem('sg-obj-hint-seen', JSON.stringify(Array.from(seen))); } catch(e){}
      ctx.tsypaSay(objHintText(d), 10000);
    });
    const dEl = document.getElementById('demoTsypa');
    if (dEl) dEl.addEventListener('click', ()=> hide());
    window.addEventListener('sg-object-deselect', ()=> hide());
    const wrap = document.getElementById('plotWrap');
    let raf = 0;
    const repost = ()=>{ if (raf) return; raf = requestAnimationFrame(()=>{ raf = 0; sync(); }); };
    if (wrap) wrap.addEventListener('scroll', repost, { passive:true });
    window.addEventListener('resize', repost);
    const tsypaAutoToggle = document.getElementById('tsypaAutoToggle');
    if (tsypaAutoToggle) tsypaAutoToggle.addEventListener('change', ()=>{
      try { localStorage.setItem('sg-tsypa-auto', tsypaAutoToggle.checked ? '1' : '0'); } catch(e){}
      clearTimeout(tsypaSilentTimer);
      applyMode();
      ctx.showToast(tsypaAutoToggle.checked ? 'Авто-подсказки Цыпы: включены' : 'Авто-подсказки Цыпы: выключены (подсказка по клику)');
    });
    applyMode();
    const el = document.getElementById('tsypa');
    if (el) el.addEventListener('click', ()=>{
      if (autoWanted()) return;
      if (!(window.matchMedia && window.matchMedia('(min-width:901px)').matches)) return;
      el.classList.remove('tsypa-silent');
      ctx.refreshTsypa();
      clearTimeout(tsypaSilentTimer);
      tsypaSilentTimer = setTimeout(()=>{ applyMode(); }, 10000);
    });
  }
  return { show, place, sync, hide, autoWanted, applyMode, init };
}