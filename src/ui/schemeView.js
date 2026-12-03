// src/ui/schemeView.js — представление схемы (ревизия 3.18)
// 3.18: консолидация: блок «Схема посадки и урожай» рисуется ВСЕГДА (при отсутствии справочника —
//      явная причина + поля ручного учёта); то же для грядок теплицы (_ghPlantingHtml без раннего return).
//      Восстановлены все накопленные функции: демо-кнопка в пустом состоянии (3.6), sg-object-hint /
//      sg-object-deselect (3.8), группировка чипов по типам с алфавитом (3.8), анимации добавления/
//      удаления (3.12), подзаголовки секций панели и отделитель формы заметки (3.13)
// 3.13: .op-section-title («Культура и сроки», «Совместимость и свет», «Фазы», «Грядки теплицы»); .op-note-form
// 3.12: появление объекта (obj-in + obj-flash), удаление через obj-out + sg-object-deleted, sg-drag-invalid
// 3.8: события подсказок Цыпы; чипы сгруппированы; 3.7: урожай всегда; 3.6: демо-кнопка
// 3.2: тени/сетка — тумблеры настроек; 3.1: панель без X/Y, «Ещё», векторные значки типов
// 2.192: ориентация; 2.189: авто-заметки красные; 2.188: редактирование/фильтры/показать все; 2.180: журнал
import { objValid, clampNum, norm } from '../domain/scheme.js';
import { computeShade, drawShade, SUN_MARKER_POS } from '../core/shade.js';
import { PHASE_META, PHASE_ORDER } from '../core/phaseMachine.js';
import { familyOf, pairResult } from '../core/compatibility.js';
import { fmtDateRu, fmtNum, emptyStateHTML, cropIconHTML } from './ux.js';
import { plantingRef, estimateCount, estimateYieldKg } from '../core/planting.js';

const OBJ_TYPES = {
  building:   { label: 'Постройка',  emoji: '🏠', w: 3, l: 4, h: 4 },
  greenhouse: { label: 'Теплица',    emoji: '🌱', w: 3, l: 6, h: 2.5 },
  bed:        { label: 'Грядка',     emoji: '🥕', w: 1, l: 3 },
  tree:       { label: 'Дерево',     emoji: '🌳', w: 2, l: 2, h: 3 },
  bush:       { label: 'Кустарник',  emoji: '🌵', w: 1, l: 1, h: 1.5 },
  flowerbed:  { label: 'Клумба',     emoji: '🌸', w: 1, l: 1 }   // 3.75.1: дефолт 1×1 м (было 2×1.5)
};
// 3.1: векторные значки типов объектов (вместо эмодзи) для чипов и объектов без культуры
const TYPE_SITE_ICON = { building:'si-house', greenhouse:'si-greenhouse', bed:'si-bed', tree:'si-tree', bush:'si-bush', flowerbed:'si-flowerbed' };   // 3.75
function typeIcon(t, size){ const s = size || 16; return `<svg class="ic-site" aria-hidden="true" style="width:${s}px;height:${s}px;vertical-align:-2px"><use href="#${TYPE_SITE_ICON[t]||'si-bed'}"></use></svg>`; }
const PLANT_EMOJI = {
  'томат':'🍅','огурец':'🥒','перец':'🫑','капуста':'🥬','редис':'🌶',
  'морковь':'🥕','свёкла':'🟣','лук':'🧅','чеснок':'🧄','картофель':'🥔',
  'клубника':'🍓','земляника садовая':'🍓','укроп':'🌿','петрушка':'🌿',
  'салат':'🥬','шпинат':'🥬','тыква':'🎃','кабачок':'🥒','патиссон':'🎃',
  'дыня':'🍈','арбуз':'🍉','баклажан':'🍆','горох':'🫛','фасоль':'🫘',
  'репа':'🍠','рукола':'🌿','щавель':'🍃','кинза':'🌿'
};
const NOTE_TYPES = {
  watering:    { label: 'Полив',     icon: 'si-water' },
  fertilizing: { label: 'Подкормка', icon: 'si-fertilize' },
  pruning:     { label: 'Обрезка',   icon: 'si-prune' },
  treatment:   { label: 'Обработка', icon: 'si-warning' },
  harvest:     { label: 'Сбор',      icon: 'si-basket' },
  house:       { label: 'Постройка', icon: 'si-house' },
  other:       { label: 'Другое',    icon: 'si-leaf' },
  planting:    { label: 'Посадка',   icon: 'si-planting' },
  phase:       { label: 'Фаза',      icon: 'si-growth' }
};
const MANUAL_NOTE_TYPES = ['watering','fertilizing','pruning','treatment','harvest','house','other'];
function toDateStrLocal(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}
function escHtml(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

export class SchemeView {
  constructor({ scheme, plants, phases, nextUniqueName, compat, planting }) {
    this.scheme = scheme; this.plants = plants; this.phases = phases;
    this.nextUniqueName = nextUniqueName; this.compat = compat || null; this.planting = planting || null;
    // 3.7/3.18: без справочника посадок блок урожая покажет причину вместо расчёта
    if (!this.planting || !Object.keys(this.planting).length) console.warn('schemeView: planting пуст — блок «Схема посадки/урожай» будет показывать причину вместо расчёта');
    this.selectedObjId = null; this.drag = null; this.ppm = 30;
    this.onPhaseChange = null; this.onOpenPlantCard = null;
    this.lastTapId = null; this.lastTapTime = 0;
    this._panelOpen = false; this.zoom = 1; this._zoomRaf = 0; this._lastEmptyTap = 0;
    this._notesOpen = false;
    this._notesExpanded = false;
    this._notesFilter = null;
    this._editingNoteId = null;
    this.shadesVisible = SchemeView._readShadesPref();
    this.gridVisible = SchemeView._readGridPref();
    this._pairs = []; this._badIds = new Set(); this._ghBadIds = new Set();
    this._lightBadIds = new Set(); this._compatNotes = new Map(); this._lightNotes = new Map();
    this.plotEl = document.getElementById('plot');
    this.plotBox = document.getElementById('plotBox');
    this.shadeCanvas = document.getElementById('shadeCanvas');
    this._bind(); this._bindPlotName(); this._initZoom();
    this._syncSettingsUI();
  }
  static _readShadesPref(){ try { return localStorage.getItem('sg-shades-visible') !== '0'; } catch(e){ return true; } }
  static _readGridPref(){ try { return localStorage.getItem('sg-grid-visible') !== '0'; } catch(e){ return true; } }
  _isMobile() { return !!(window.matchMedia && window.matchMedia('(max-width:900px)').matches); }
  closePanel() { this._panelOpen = false; const p = document.getElementById('objPanel'); if (p) p.classList.add('hidden'); }
  openPanel() { this._panelOpen = true; this._renderPanel(); }
  setZoom(z) { this.zoom = Math.max(1, Math.min(4, z || 1)); this.render(); }
  /* ---------- 3.2: тени и сетка — тумблеры в настройках схемы ---------- */
  toggleShades(){ this.setShadesVisible(!this.shadesVisible); }
  setShadesVisible(v){
    v = !!v;
    if (this.shadesVisible === v) return;
    this.shadesVisible = v;
    try { localStorage.setItem('sg-shades-visible', v ? '1' : '0'); } catch(e){}
    this._syncSettingsUI();
    this.render();
  }
  setGridVisible(v){
    v = !!v;
    if (this.gridVisible === v) return;
    this.gridVisible = v;
    try { localStorage.setItem('sg-grid-visible', v ? '1' : '0'); } catch(e){}
    this._syncSettingsUI();
    this.render();
  }
  _gridStepEffective(){ return this.gridVisible ? this.scheme.gridStepM : (this.scheme.widthM + this.scheme.lengthM + 10); }
  _syncSettingsUI(){
    const st = document.getElementById('shadesToggle');
    if (st) st.checked = this.shadesVisible;
    const gt = document.getElementById('gridHideToggle');
    if (gt) gt.checked = !this.gridVisible;
  }
  _drawGridOnly(){
    const c = this.shadeCanvas;
    if (!c) return;
    const w = Math.round(this.scheme.widthM * this.ppm);
    const h = Math.round(this.scheme.lengthM * this.ppm);
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    const step = Math.max(0.1, this._gridStepEffective() || 0.5) * this.ppm;
    if (step >= w && step >= h) return;
    ctx.strokeStyle = 'rgba(138,155,110,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < w - 0.5; x += step){ ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
    for (let y = step; y < h - 0.5; y += step){ ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
    ctx.stroke();
  }
  _rotateSelected(mode){
    const obj = this.scheme.objects.find(o => o.id === this.selectedObjId);
    if (!obj) return;
    const isH = obj.w > obj.l;
    const wantH = (mode === 'h');
    if (isH === wantH || obj.w === obj.l) return;
    const w = obj.w, l = obj.l;
    obj.w = l; obj.l = w;
    obj.x = clampNum(obj.x, 0, this.scheme.widthM - obj.w);
    obj.y = clampNum(obj.y, 0, this.scheme.lengthM - obj.l);
    this.render();
  }
  /* ---------- 3.8: события для подсказок Цыпы ---------- */
  _fireObjectHint(obj){
    if (!obj) return;
    try { window.dispatchEvent(new CustomEvent('sg-object-hint', { detail: { id: obj.id, type: obj.type, culture: obj.culture } })); } catch(e){}
  }
  _initZoom() {
    const wrap = this.plotBox ? this.plotBox.parentElement : null;
    if (!wrap) return;
    const pts = new Map(); let d0 = 0, z0 = 1;
    const dist = () => { const p = Array.from(pts.values()); return p.length < 2 ? 0 : Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
    wrap.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { d0 = dist(); z0 = this.zoom; this.drag = null; } });
    wrap.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && d0 > 10) {
        const z = Math.max(1, Math.min(4, z0 * dist() / d0));
        if (Math.abs(z - this.zoom) > 0.02) { this.zoom = z; if (!this._zoomRaf) this._zoomRaf = requestAnimationFrame(() => { this._zoomRaf = 0; this.render(); }); }
      }
    });
    const end = (e) => { pts.delete(e.pointerId); if (pts.size < 2) d0 = 0; };
    wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', end);
  }
  _bindPlotName() {
    const input = document.getElementById('plotNameInput');
    if (!input) return;
    input.value = this.scheme.plotName || '';
    input.addEventListener('input', () => { this.scheme.plotName = input.value; });
  }
  _plantEmoji(cultureName) {
    const n = norm(cultureName);
    const fromMap = PLANT_EMOJI[n];
    if (fromMap) return fromMap;
    const plant = this.plants.find(p => norm(p.name) === n);
    return (plant && plant.emoji) || '🌿';
  }
  _phaseDataFor(cultureName) {
    if (!this.phases || !cultureName) return null;
    if (this.phases[cultureName]) return this.phases[cultureName];
    const n = norm(cultureName);
    const key = Object.keys(this.phases).find(k => norm(k) === n);
    return key ? this.phases[key] : null;
  }
  _hasPhaseData(cultureName) { return !!this._phaseDataFor(cultureName); }
  _initialPhaseFor(obj, cropPhases) {
    const order = PHASE_ORDER.filter(ph => cropPhases[ph]);
    if (!order.length) return null;
    let first = order[0];
    const isPerennial = obj.type === 'tree' || obj.type === 'bush';
    const pd = obj.plantingDate;
    if (isPerennial && pd) {
      const py = parseInt(String(pd).slice(0, 4), 10);
      if (py < new Date().getFullYear()) {
        const skipped = order.find(ph => !['seed', 'seedling', 'planting'].includes(ph));
        if (skipped) first = skipped;
      }
    }
    return first;
  }
  _familyOf(c){ return familyOf(this.compat, c); }
  _pairResult(a,b){ return pairResult(this.compat, a, b); }
  _rectGap(A,B){
    const dx = Math.max(0, Math.max(A.x, B.x) - Math.min(A.x + A.w, B.x + B.w));
    const dy = Math.max(0, Math.max(A.y, B.y) - Math.min(A.y + A.l, B.y + B.l));
    return Math.sqrt(dx * dx + dy * dy);
  }
  _neighborPairs(){
    const beds = this.scheme.objects.filter(o => o.type === 'bed' && o.culture);
    const pairs = [];
    for (let i = 0; i < beds.length; i++) for (let j = i + 1; j < beds.length; j++) {
      if (this._rectGap(beds[i], beds[j]) <= 1.5) { const r = this._pairResult(beds[i].culture, beds[j].culture); if (r) pairs.push({ a: beds[i], b: beds[j], result: r }); }
    }
    return pairs;
  }
  _greenhousePairs(){
    const pairs = [];
    this.scheme.objects.forEach(o => {
      if (o.type !== 'greenhouse') return;
      const cs = (o.greenhouseBedCultures || []).filter(Boolean);
      for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
        const r = this._pairResult(cs[i], cs[j]);
        if (r) pairs.push({ a: { id: o.id, culture: cs[i] }, b: { id: o.id, culture: cs[j] }, result: r, gh: o.id, where: 'в теплице «' + o.name + '»' });
      }
    });
    return pairs;
  }
  _pushHistory(obj){ const year = new Date().getFullYear(); obj.history = (obj.history || []).filter(h => h.year !== year); obj.history.push({ year, culture: obj.culture }); }
  _prevHistory(obj){ const year = new Date().getFullYear(); return (obj.history || []).filter(h => h.year < year).sort((a,b) => b.year - a.year)[0] || null; }
  _rotationWarnings(){
    const out = [];
    this.scheme.objects.forEach(o => {
      if (o.type !== 'bed' || !o.culture) return;
      const fam = this._familyOf(o.culture); if (!fam) return;
      const prev = this._prevHistory(o);
      if (prev && this._familyOf(prev.culture) === fam) out.push(`Грядка «${o.name}»: в ${prev.year} росло «${prev.culture}» (та же семья ${fam}) — не рекомендуется сажать «${o.culture}» подряд.`);
    });
    return out;
  }
  _sunShadeDir(){ const map = { N:[0,1], S:[0,-1], E:[-1,0], W:[1,0], NE:[-1,1], SW:[1,-1], NW:[1,1], SE:[-1,-1] }; return map[this.scheme.sunDir || 'S'] || map.S; }
  _shadeRects(){
    const dir = this._sunShadeDir(); const dx = dir[0], dy = dir[1]; const rects = [];
    this.scheme.objects.forEach(c => {
      const h = c.height_m || 0; if (h <= 0) return;
      const L = h * 0.9;
      if (c.type === 'building') {
        let x = c.x, y = c.y, w = c.w, l = c.l;
        if (dx > 0) w += L; else if (dx < 0) { x -= L; w += L; }
        if (dy > 0) l += L; else if (dy < 0) { y -= L; l += L; }
        rects.push({ x, y, w, l });
      } else if (c.type === 'tree' || c.type === 'bush') {
        if (dx > 0) rects.push({ x: c.x + c.w, y: c.y, w: L, l: c.l });
        else if (dx < 0) rects.push({ x: c.x - L, y: c.y, w: L, l: c.l });
        if (dy > 0) rects.push({ x: c.x, y: c.y + c.l, w: c.w, l: L });
        else if (dy < 0) rects.push({ x: c.x, y: c.y - L, w: c.w, l: L });
      }
    });
    return rects;
  }
  _pointInRect(px, py, r){ return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.l; }
  _lightZoneFor(obj){
    const rects = this._shadeRects(); const step = 0.5; let total = 0, shaded = 0;
    for (let py = obj.y + step / 2; py < obj.y + obj.l; py += step)
      for (let px = obj.x + step / 2; px < obj.x + obj.w; px += step) { total++; if (rects.some(r => this._pointInRect(px, py, r))) shaded++; }
    if (total === 0) return 'full_sun';
    const f = shaded / total;
    if (f < 0.25) return 'full_sun';
    if (f <= 0.6) return 'partial_shade';
    return 'full_shade';
  }
  _lightViolations(){
    const zoneLabel = { full_sun:'солнечная зона', partial_shade:'лёгкая полутень', full_shade:'тень' };
    const reqLabel = { full_sun:'солнечное место', partial_shade:'лёгкая полутень', full_shade:'тень' };
    const out = [];
    this.scheme.objects.forEach(o => {
      if (!['bed','tree','bush'].includes(o.type) || !o.culture) return;
      const plant = this.plants.find(p => norm(p.name) === norm(o.culture));
      if (!plant || !Array.isArray(plant.light_requirements) || !plant.light_requirements.length) return;
      const zone = this._lightZoneFor(o);
      const req = plant.light_requirements.map(r => String(r).trim());
      if (!req.includes(zone)) out.push({ obj: o, culture: o.culture, zone, zoneText: zoneLabel[zone] || zone, reqText: req.map(r => reqLabel[r] || r).join(' / ') });
    });
    return out;
  }
  _openCompatModal(){
    const modal = document.getElementById('compatModal'); const overlay = document.getElementById('compatOverlay');
    if (!modal || !overlay) return;
    let html = '<div class="modal-head"><h2>🤝 Совместимость и севооборот</h2><button type="button" class="m-close" id="compatClose">✕</button></div>';
    if (this._pairs.length) {
      html += this._pairs.map(p => {
        const icon = p.result === 'bad' ? '⚠' : '✅';
        const txt = p.result === 'bad' ? 'плохая совместимость (конфликт/общие болезни)' : 'хорошая совместимость (помогают друг другу)';
        const where = p.where ? ` ${p.where}` : '';
        return `<div class="m-row">${icon} <b>${p.a.culture}</b> ↔ <b>${p.b.culture}</b>${where} — ${txt}</div>`;
      }).join('');
    } else html += '<div class="m-row">Соседних грядок с культурами не найдено либо сочетания нейтральны.</div>';
    const rot = this._rotationWarnings();
    if (rot.length) html += '<div class="m-section">Севооборот</div>' + rot.map(w => `<div class="m-row">⚠ ${w}</div>`).join('');
    const lv = this._lightViolations();
    if (lv.length) html += '<div class="m-section">☀ Световые зоны</div>' + lv.map(v => `<div class="m-row">🌥 «${v.culture}» (${v.obj.name}): требует ${v.reqText}, но зона — ${v.zoneText}.</div>`).join('');
    modal.innerHTML = html; overlay.classList.remove('hidden');
    const hc = modal.querySelector('#compatClose'); if (hc) hc.addEventListener('click', () => overlay.classList.add('hidden'));
  }
  _lightInfo(plant){
    if (!plant || !Array.isArray(plant.light_requirements) || !plant.light_requirements.length) return null;
    const map = { full_sun:'солнечное место', partial_shade:'допустима лёгкая полутень', full_shade:'теневыносливо' };
    return plant.light_requirements.map(r => map[r] || r).join(', ');
  }
  _neighborsOf(culture){
    const c = String(culture).trim().toLowerCase(); const good = [], bad = [];
    if (this.compat) {
      (this.compat.good || []).forEach(p => { if (p[0] === c) good.push(p[1]); else if (p[1] === c) good.push(p[0]); });
      (this.compat.bad || []).forEach(p => { if (p[0] === c) bad.push(p[1]); else if (p[1] === c) bad.push(p[0]); });
    }
    return { good, bad };
  }
  _refHtml(culture){
    const plantRec = this.plants.find(p => norm(p.name) === norm(culture));
    const light = this._lightInfo(plantRec); const nb = this._neighborsOf(culture);
    let html = '<div style="grid-column:1/-1;display:flex;flex-direction:column;gap:3px;font-size:12px;background:rgba(138,155,110,.08);border-radius:10px;padding:8px 10px">';
    html += '<b>📖 Справка:</b>';
    if (light) html += `<div>☀ Свет: ${light}</div>`;
    if (nb.good.length) html += `<div>✅ Хорошие соседи: ${nb.good.join(', ')}</div>`;
    if (nb.bad.length) html += `<div>⛔ Плохие соседи: ${nb.bad.join(', ')}</div>`;
    const fam = this._familyOf(culture);
    if (fam) html += `<div>🔄 Севооборот: семья ${fam} — не сажайте подряд после культур той же семьи</div>`;
    if (!light && !nb.good.length && !nb.bad.length && !fam) html += '<div>Нет справочных данных.</div>';
    html += '</div>';
    return html;
  }
  _phaseLegendHtml(order){
    return `<div class="phase-legend">${order.map(ph => `<span class="pl-item"><span class="pl-ico">${PHASE_META[ph].icon}</span>${PHASE_META[ph].label}</span>`).join('')}</div>`;
  }
  /* ---------- 3.7/3.18: схема посадки/урожай грядки теплицы — блок ВСЕГДА ---------- */
  _ghPlantingHtml(obj, i, culture) {
    const pRef = plantingRef(this.planting, culture);
    const bedsN = obj.greenhouseBedCount || 1;
    const area = Math.max(0.5, (obj.w * obj.l) / bedsN * 0.6);
    const est = pRef ? estimateCount(pRef, { kind: 'greenhouseBed', areaM2: area }) : null;
    const counts = obj.greenhouseBedPlantedCounts || []; const yields = obj.greenhouseBedYields || [];
    const count = counts[i] != null ? counts[i] : (est ? est.count : null);
    const estKg = pRef ? estimateYieldKg(pRef, count) : null;
    return `<div style="grid-column:1/-1;display:flex;flex-direction:column;gap:5px;font-size:12px;background:rgba(232,160,92,.10);border-radius:10px;padding:8px 10px">` +
      `<b>🌱 Схема посадки:</b>` +
      (pRef
        ? `<div>Интервал в ряду ${pRef.spacing_cm} см, между рядами ${pRef.row_spacing_cm} см · грядка ≈ ${Math.round(area*10)/10} м² → около <b>${est ? est.count : '—'}</b> раст.${pRef.note ? ` · ${pRef.note}` : ''}</div>`
        : `<div style="color:#9A635E">Для культуры «${culture}» нет схемы посадки в справочнике — расчётный урожай недоступен (проверьте data/planting.json).</div>`) +
      `<label style="display:flex;align-items:center;gap:6px;font:700 12px 'Manrope',sans-serif;color:var(--ink-soft-2)">Посажено растений <input class="opGhPlanted" data-i="${i}" type="number" min="0" step="1" style="width:90px;border:none;border-radius:8px;padding:6px 8px;background:#fff;box-shadow:var(--shadow-s)" value="${count != null ? count : ''}" /></label>` +
      `<div>Оценка урожая: <b>${estKg != null ? '≈ ' + estKg + ' кг' : '—'}</b></div>` +
      `<label style="display:flex;align-items:center;gap:6px;font:700 12px 'Manrope',sans-serif;color:var(--ink-soft-2)">Фактический урожай, кг <input class="opGhYield" data-i="${i}" type="number" min="0" step="0.1" style="width:90px;border:none;border-radius:8px;padding:6px 8px;background:#fff;box-shadow:var(--shadow-s)" value="${yields[i] != null ? yields[i] : ''}" placeholder="—" /></label>` +
      `</div>`;
  }
  /* ---------- журнал заметок ---------- */
  _noteIcon(id){ return `<svg class="ic-site" aria-hidden="true" style="width:14px;height:14px;vertical-align:-2px;flex:none;margin-top:2px"><use href="#${id}"></use></svg>`; }
  _addNote(obj, type, text){
    obj.notes = obj.notes || [];
    const last = obj.notes[obj.notes.length - 1];
    if (last && last.type === type && last.text === text) return;
    const id = obj.notes.reduce((m,n) => Math.max(m, n.id||0), 0) + 1;
    obj.notes.push({ id, date: toDateStrLocal(new Date()), type, text, auto:true });
  }
  addNote(objId, type, text){
    const obj = this.scheme.objects.find(o => o.id === objId);
    if (!obj) return;
    this._addNote(obj, type, text);
    if (obj.id === this.selectedObjId) this._renderPanel();
  }
  _notesHtml(obj){
    const all = (obj.notes || []).slice().sort((a,b) => (b.date||'').localeCompare(a.date||'') || ((b.id||0)-(a.id||0)));
    const present = [];
    all.forEach(n => {
      const grp = (n.type === 'planting' || n.type === 'phase') ? 'auto' : n.type;
      if (!present.includes(grp)) present.push(grp);
    });
    const filter = this._notesFilter;
    const filtered = filter ? all.filter(n => (filter === 'auto' ? (n.type==='planting'||n.type==='phase') : n.type === filter)) : all;
    const shown = this._notesExpanded ? filtered : filtered.slice(0, 5);
    const editing = this._editingNoteId != null ? (all.find(n => n.id === this._editingNoteId) || null) : null;
    const chip = (val, label, active) =>
      `<button type="button" class="nf-chip" data-nf="${val}" style="border:1px solid rgba(63,62,58,.15);border-radius:999px;padding:2px 8px;font:600 11px 'Manrope',sans-serif;cursor:pointer;background:${active?'#8A9B6E':'#fff'};color:${active?'#fff':'#3F3E3A'};">${label}</button>`;
    const chips = chip('', 'Все', !filter) + present.map(g => chip(g, g==='auto' ? 'Авто' : (NOTE_TYPES[g]?NOTE_TYPES[g].label:g), filter===g)).join('');
    const rows = shown.map(n => {
      const t = NOTE_TYPES[n.type] || NOTE_TYPES.other;
      return `<div style="display:flex;align-items:flex-start;gap:6px;font-size:12px;background:rgba(138,155,110,.08);border-radius:8px;padding:6px 8px;margin-top:4px">` +
        this._noteIcon(t.icon) +
        `<span style="flex:1;color:${n.auto ? '#C0392B' : 'inherit'}"><b>${fmtDateRu(n.date)}</b> · ${t.label}: ${escHtml(n.text)}</span>` +
        `<button type="button" class="note-edit" data-id="${n.id}" title="Редактировать заметку" style="border:none;background:none;cursor:pointer;color:#5E7247;font-size:13px;line-height:1;padding:0 2px;">✎</button>` +
        `<button type="button" class="note-del" data-id="${n.id}" title="Удалить заметку" style="border:none;background:none;cursor:pointer;color:#9A635E;font-size:14px;line-height:1;padding:0 2px;">✕</button>` +
        `</div>`;
    }).join('');
    const moreBtn = filtered.length > 5
      ? `<button type="button" class="note-toggle" style="border:none;background:none;cursor:pointer;color:#5E7247;font:600 11px 'Manrope',sans-serif;padding:4px 0;">${this._notesExpanded ? 'свернуть' : 'показать все (' + filtered.length + ')'}</button>`
      : '';
    const today = toDateStrLocal(new Date());
    const isBuilding = obj.type === 'building';
    let keys = MANUAL_NOTE_TYPES.filter(k => isBuilding ? true : k !== 'house');
    if (editing && !keys.includes(editing.type)) keys = keys.concat([editing.type]);
    const defType = editing ? editing.type : (isBuilding ? 'house' : keys[0]);
    const defDate = editing ? editing.date : today;
    const defText = editing ? editing.text : '';
    const opts = keys.map(k => `<option value="${k}" ${k === defType ? 'selected' : ''}>${NOTE_TYPES[k].label}</option>`).join('');
    return `<details class="notes-box" ${this._notesOpen ? 'open' : ''} style="grid-column:1/-1;margin-top:8px">` +
      `<summary style="cursor:pointer;font:700 12px 'Manrope',sans-serif;color:var(--ink-soft-2);display:flex;align-items:center;gap:6px;list-style:none">${this._noteIcon('si-history')} Журнал объекта (${all.length})</summary>` +
      `<div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0;">${chips}</div>` +
        (rows || '<div style="font-size:12px;color:var(--ink-soft-2);margin-top:4px">Заметок пока нет.</div>') +
        moreBtn +
        `<div class="op-note-form" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">` +
          (editing ? `<span style="flex-basis:100%;font:700 11px 'Manrope',sans-serif;color:#9A635E;">Редактирование заметки</span>` : '') +
          `<input id="opNoteDate" type="date" value="${defDate}" style="border:none;border-radius:8px;padding:6px 8px;background:#fff;box-shadow:var(--shadow-s);font:600 12px 'Manrope',sans-serif"/>` +
          `<select id="opNoteType" style="border:none;border-radius:8px;padding:6px 8px;background:#fff;box-shadow:var(--shadow-s);font:600 12px 'Manrope',sans-serif">${opts}</select>` +
          `<input id="opNoteText" type="text" maxlength="120" value="${escHtml(defText)}" placeholder="Заметка…" style="flex:1;min-width:120px;border:none;border-radius:8px;padding:6px 8px;background:#fff;box-shadow:var(--shadow-s);font:600 12px 'Manrope',sans-serif"/>` +
          `<button type="button" id="opNoteAdd" style="border:none;border-radius:8px;padding:6px 12px;background:var(--olive-deep);color:#fff;font:700 12px 'Manrope',sans-serif;cursor:pointer">${editing ? 'Сохранить' : 'Добавить'}</button>` +
          (editing ? `<button type="button" id="opNoteCancel" style="border:none;border-radius:8px;padding:6px 12px;background:#fff;color:#9A635E;font:700 12px 'Manrope',sans-serif;cursor:pointer;box-shadow:var(--shadow-s);">Отмена</button>` : '') +
        `</div>` +
      `</div></details>`;
  }
  _bindNotes(obj){
    const opExtra = document.getElementById('opExtra');
    if (!opExtra) return;
    const det = opExtra.querySelector('details.notes-box');
    if (det) det.addEventListener('toggle', () => { this._notesOpen = det.open; });
    opExtra.querySelectorAll('.nf-chip').forEach(ch => ch.addEventListener('click', () => {
      this._notesFilter = ch.dataset.nf || null;
      this._renderPanel();
    }));
    const tog = opExtra.querySelector('.note-toggle');
    if (tog) tog.addEventListener('click', () => { this._notesExpanded = !this._notesExpanded; this._renderPanel(); });
    opExtra.querySelectorAll('.note-edit').forEach(btn => btn.addEventListener('click', () => {
      this._editingNoteId = Number(btn.dataset.id);
      this._notesOpen = true;
      this._renderPanel();
    }));
    const cancelBtn = opExtra.querySelector('#opNoteCancel');
    if (cancelBtn) cancelBtn.addEventListener('click', () => { this._editingNoteId = null; this._renderPanel(); });
    const addBtn = opExtra.querySelector('#opNoteAdd');
    if (addBtn) {
      addBtn.addEventListener('mousedown', (e) => e.preventDefault());
      addBtn.addEventListener('click', () => {
        const d = document.getElementById('opNoteDate');
        const t = document.getElementById('opNoteType');
        const x = document.getElementById('opNoteText');
        const text = (x.value || '').trim();
        if (!text) { x.focus(); return; }
        const date = d.value || toDateStrLocal(new Date());
        const type = t.value || 'other';
        if (this._editingNoteId != null) {
          const n = (obj.notes || []).find(nn => nn.id === this._editingNoteId);
          if (n) { n.date = date; n.type = type; n.text = text; n.auto = false; }
          this._editingNoteId = null;
        } else {
          obj.notes = obj.notes || [];
          const id = obj.notes.reduce((m,n) => Math.max(m, n.id||0), 0) + 1;
          obj.notes.push({ id, date, type, text, auto:false });
        }
        this._notesOpen = true;
        this._renderPanel();
      });
    }
    opExtra.querySelectorAll('.note-del').forEach(btn => btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      if (!confirm('Удалить заметку?')) return;
      obj.notes = (obj.notes || []).filter(n => (n.id||0) !== id);
      if (this._editingNoteId === id) this._editingNoteId = null;
      this._renderPanel();
    }));
  }
  render() {
    const pn = document.getElementById('plotNameInput');
    if (pn && document.activeElement !== pn) pn.value = this.scheme.plotName || '';
    this._pairs = this._neighborPairs().concat(this._greenhousePairs());
    this._badIds = new Set(); this._ghBadIds = new Set();
    this._pairs.forEach(p => { if (p.result === 'bad') { if (p.gh != null) this._ghBadIds.add(p.gh); else { this._badIds.add(p.a.id); this._badIds.add(p.b.id); } } });
    const lightViol = this._lightViolations();
    this._lightBadIds = new Set(lightViol.map(v => v.obj.id));
    this._compatNotes = new Map();
    this._pairs.forEach(p => {
      if (p.result !== 'bad') return;
      if (p.gh != null) { const arr = this._compatNotes.get(p.gh) || []; arr.push(`«${p.a.culture}» и «${p.b.culture}» — плохая совместимость (внутри теплицы)`); this._compatNotes.set(p.gh, arr); }
      else {
        const a1 = this._compatNotes.get(p.a.id) || []; a1.push(`«${p.b.culture}» — плохая совместимость (соседняя грядка)`); this._compatNotes.set(p.a.id, a1);
        const a2 = this._compatNotes.get(p.b.id) || []; a2.push(`«${p.a.culture}» — плохая совместимость (соседняя грядка)`); this._compatNotes.set(p.b.id, a2);
      }
    });
    this._lightNotes = new Map();
    lightViol.forEach(v => this._lightNotes.set(v.obj.id, `зона: ${v.zoneText}, требует: ${v.reqText}`));
    const wrap = this.plotBox.parentElement;
    const avail = Math.max(120, wrap.clientWidth - 40);
    const basePpm = Math.max(14, Math.min(avail / this.scheme.widthM, 420 / this.scheme.lengthM));
    this.ppm = basePpm * (this.zoom || 1);
    this.plotBox.style.margin = (this.zoom > 1) ? '0' : 'auto';
    this.plotBox.style.width = Math.round(this.scheme.widthM * this.ppm) + 'px';
    this.plotBox.style.height = Math.round(this.scheme.lengthM * this.ppm) + 'px';
    this.plotEl.innerHTML = this.scheme.objects.map(o => {
      const vis = this._objectVisual(o);
      const emptyCls = (o.culture || (o.greenhouseBedCultures||[]).some(Boolean)) ? '' : 'o-empty';   // 3.75.1: паттерн — только пустым клумбам
      return `<div class="obj o-${o.type} ${emptyCls} ${o.id === this.selectedObjId ? 'selected' : ''}" data-id="${o.id}" title="${o.name}${vis.tip ? ' • ' + vis.tip : ''}" style="left:${o.x * this.ppm}px; top:${o.y * this.ppm}px; width:${o.w * this.ppm}px; height:${o.l * this.ppm}px;">${vis.html}</div>`;
    }).join('');
    if (this.shadesVisible) {
      const shade = computeShade(this.scheme);
      drawShade(this.shadeCanvas, this.scheme, shade, this.ppm, this._gridStepEffective());
    } else {
      this._drawGridOnly();
    }
    this._positionSunMarker();
    this._renderPanel();
    this._renderObjList();
  }
  _positionSunMarker() {
    const m = document.getElementById('sunMarker'); if (!m) return;
    const p = SUN_MARKER_POS[this.scheme.sunDir || 'S'] || SUN_MARKER_POS.S;
    m.style.left = p.left; m.style.top = p.top; m.style.transform = p.transform;
  }
  _objectVisual(o) {
    const minPx = Math.min(o.w, o.l) * this.ppm;
    const fontSize = Math.max(16, minPx * 0.5);
    if (o.type === 'greenhouse') {
      const bedCultures = (o.greenhouseBedCultures || []).filter(Boolean);
      const bedPhases = (o.greenhouseBedPhases || []).filter(bp => bp && bp.phase && PHASE_META[bp.phase]);
      if (bedCultures.length || bedPhases.length) {
        const n = Math.max(bedCultures.length, 1);
        const iconSize = Math.max(12, Math.min(minPx * 0.6, (minPx / Math.ceil(Math.sqrt(n))) * 0.62)) * 1.2;
        const plantIcons = bedCultures.map(c => cropIconHTML(c, iconSize) || `<span style="font-size:${iconSize}px;line-height:1">${this._plantEmoji(c)}</span>`).join('');
        const phaseBadges = bedPhases.map(bp => { const pm = PHASE_META[bp.phase]; return `<span class="phase-badge gh-phase-badge" style="background:${pm.color}" title="Фаза: ${pm.label}${bp.phase_started ? ' (с ' + fmtDateRu(bp.phase_started) + ')' : ''}">${pm.icon}</span>`; }).join('');
        const culturesStr = bedCultures.join(', ');
        let html = '';
        if (plantIcons) html += `<span class="greenhouse-plants">${plantIcons}</span>`;
        if (phaseBadges) html += `<span class="gh-phases">${phaseBadges}</span>`;
        let tip = culturesStr ? `Теплица · ${culturesStr}` : 'Теплица';
        if (this._ghBadIds && this._ghBadIds.has(o.id)) { const notes = (this._compatNotes.get(o.id) || []).join('; '); html += `<span class="phase-badge" style="background:#E53935;left:auto;right:4px" title="Совместимость: ${notes || 'конфликт внутри теплицы'}">⚠</span>`; tip += ' · ⚠ совместимость'; }
        return { html, tip };
      }
      return { html: `<span style="font-size:${fontSize}px;line-height:1;display:inline-flex;align-items:center;justify-content:center">${typeIcon('greenhouse', fontSize)}</span>`, tip: 'Теплица' };
    }
    if ((o.type === 'bed' || o.type === 'tree' || o.type === 'bush' || o.type === 'flowerbed') && o.culture) {   // 3.75
      const plantEmoji = this._plantEmoji(o.culture);
      const iconHtml = cropIconHTML(o.culture, Math.min(fontSize, minPx * 0.8) * 1.2);
      let html = iconHtml || `<span style="font-size:${Math.min(fontSize, minPx * 0.8)}px;line-height:1">${plantEmoji}</span>`;
      let tip = o.culture;
      if (o.type !== 'flowerbed' && this._hasPhaseData(o.culture) && o.phase && PHASE_META[o.phase]) { const pm = PHASE_META[o.phase]; html += `<span class="phase-badge" style="background:${pm.color}" title="Фаза: ${pm.label}${o.phase_started ? ' (с ' + fmtDateRu(o.phase_started) + ')' : ''}">${pm.icon}</span>`; tip = `${o.culture} · ${pm.label}`; }
      if (o.type === 'bed' && this._badIds.has(o.id)) { const notes = (this._compatNotes.get(obj_id_safe(this._compatNotes, o.id)) || []).join('; '); html += `<span class="phase-badge" style="background:#E53935;left:auto;right:4px" title="Совместимость: ${notes || 'конфликт'}">⚠</span>`; tip += ' · ⚠ совместимость'; }
      if (this._lightBadIds && this._lightBadIds.has(o.id)) { const ln = this._lightNotes.get(o.id) || ''; html += `<span class="phase-badge" style="background:#E67E22;left:auto;top:auto;right:4px;bottom:4px" title="Свет: ${ln || 'недопустимая зона'}">🌥</span>`; tip += ' · 🌥 свет'; }
      if (o.type === 'flowerbed') {   // 3.75: бейджи клумбы — цветёт сейчас / укрыто на зиму (семантика V3)
      const pRec = this.plants.find(p => norm(p.name) === norm(o.culture));
      const bl = pRec && pRec.flower_tasks && Array.isArray(pRec.flower_tasks.bloom) ? pRec.flower_tasks.bloom : null;
      const mNow = new Date().getMonth() + 1;
      if (bl && mNow >= bl[0] && mNow <= bl[1]) { html += `<span class="phase-badge" style="background:#D795AC;left:auto;right:4px" title="Цветёт сейчас"><svg class="ic-site" style="width:12px;height:12px"><use href="#si-bloom-badge"></use></svg></span>`; tip += ' · цветёт'; }
      const cy = String(new Date().getFullYear());
      const covered = Object.keys(this.scheme.completedTasks||{}).some(k => k.startsWith(cy + '-') && k.split('|')[1] === String(o.id) && k.split('|').slice(2).join('|').startsWith('Укрыть многолетник'));
      if (covered) { html += `<span class="phase-badge" style="background:#8A9B6E;left:auto;top:auto;right:4px;bottom:4px" title="Укрыто на зиму"><svg class="ic-site" style="width:12px;height:12px"><use href="#si-cover"></use></svg></span>`; tip += ' · укрыто'; }
      }
      return { html, tip };
    }
    return { html: `<span style="font-size:${fontSize}px;line-height:1;display:inline-flex;align-items:center;justify-content:center">${typeIcon(o.type, fontSize)}</span>`, tip: '' };
  }
  _renderPanel() {
    const obj = this.scheme.objects.find(o => o.id === this.selectedObjId);
    const panel = document.getElementById('objPanel');
    const show = !!obj && (!this._isMobile() || this._panelOpen);
    panel.classList.toggle('hidden', !show);
    if (!show) return;
    document.getElementById('opName').value = obj.name;
    document.getElementById('opW').value = obj.w;
    document.getElementById('opL').value = obj.l;
    document.getElementById('objInfo').textContent = `${OBJ_TYPES[obj.type].label} · ${fmtNum(obj.w)}×${fmtNum(obj.l)} м` + (obj.height_m ? ` · h ${fmtNum(obj.height_m)} м` : '');
    const isCaster = ['building', 'greenhouse', 'tree', 'bush'].includes(obj.type);
    document.getElementById('opHeightWrap').classList.toggle('hidden', !isCaster);
    if (isCaster) document.getElementById('opHeight').value = obj.height_m || OBJ_TYPES[obj.type].h || 2;
    const isPlant = ['bed', 'tree', 'bush', 'flowerbed'].includes(obj.type);   // 3.75
    document.getElementById('opCultureWrap').classList.toggle('hidden', !isPlant);
    const rotSel = document.getElementById('opRotate');
    if (rotSel) {
      rotSel.value = (obj.w > obj.l) ? 'h' : 'v';
      rotSel.disabled = (obj.w === obj.l);
      rotSel.onchange = () => this._rotateSelected(rotSel.value);
    }
    const opExtra = document.getElementById('opExtra');
    let extraHtml = '';
    let mode = null;
    if (isPlant) {
      const isFlowerish = p => /цветок|декор/.test(p.type) || !!p.flower || !!p.decor || !!(p.flower_tasks && typeof p.flower_tasks === 'object');   // 3.83: признак цветочной культуры по флагам, а не только по строке типа
      const cultures = this.plants.filter( p => obj.type === 'tree' ? p.type.includes('дерево') : obj.type === 'bush' ? (p.type.includes('кустарник') || p.type.includes('декор') || isFlowerish(p)) : obj.type === 'flowerbed' ? (isFlowerish(p) && !p.type.includes('компаньон')) : /овощ|зелень|ягода/.test(p.type));   // 3.83
      if (obj.culture && !cultures.some(p => p.name === obj.culture)){   // 3.83: посаженная культура ВСЕГДА есть в селекте (региональное исключение или редакционный тип не должны её прятать)
        const src = this.plants.find(p => p.name === obj.culture);
        cultures.unshift(src || { name: obj.culture, type: '' });
      }
      document.getElementById('opCulture').innerHTML = '<option value="">— не выбрана —</option>' + cultures.map(p => `<option value="${p.name}" ${p.name === obj.culture ? 'selected' : ''}>${p.name}</option>`).join('');
      if (obj.culture) {
        mode = 'plant';
        extraHtml += `<div class="op-section-title">Культура и сроки</div>`;   // 3.13
        extraHtml += `<label style="grid-column:1/-1">Дата посадки <input id="opPlantDate" type="date" value="${obj.plantingDate || ''}" /></label>`;
        extraHtml += `<button type="button" id="opPlantCard" class="btn-card" style="grid-column:1/-1">📖 Карточка растения: ${obj.culture}</button>`;
        if (obj.type === 'bed') {
          const fam = this._familyOf(obj.culture); const prev = this._prevHistory(obj);
          if (fam) extraHtml += `<div style="grid-column:1/-1;font-size:12px;color:var(--ink-soft-2)">Семья: ${fam}${prev ? ` · в ${prev.year}: ${prev.culture}` : ''}</div>`;
          if (prev && fam && this._familyOf(prev.culture) === fam) extraHtml += `<div style="grid-column:1/-1;font-size:12px;color:#C0392B">⚠ Севооборот: не рекомендуется сажать «${obj.culture}» после «${prev.culture}» (та же семья).</div>`;
        }
        const warns = [];
        (this._compatNotes.get(obj.id) || []).forEach(s => warns.push('⚠ Совместимость: ' + s));
        const ln = this._lightNotes.get(obj.id); if (ln) warns.push('🌥 Свет: ' + ln);
        if (warns.length) extraHtml += `<div class="op-section-title">Совместимость и свет</div>` + `<div style="grid-column:1/-1;display:flex;flex-direction:column;gap:3px;font-size:12px;background:rgba(217,165,160,.15);border-radius:10px;padding:8px 10px;color:#9A635E">` + warns.map(w => `<div>${w}</div>`).join('') + `</div>`;   // 3.13
        extraHtml += this._refHtml(obj.culture);
        // 3.7/3.18 + 3.75: блок урожая — всегда для культур, КРОМЕ клумбы (у цветов нет урожайности)
        if (obj.type !== 'flowerbed') {
        const pRef = plantingRef(this.planting, obj.culture);
        const kind = (obj.type === 'tree' || obj.type === 'bush') ? 'perennial' : 'bed';
        const est = pRef ? estimateCount(pRef, { kind, wM: obj.w, lM: obj.l }) : null;
        const count = obj.planted_count != null ? obj.planted_count : (est ? est.count : null);
        const estKg = pRef ? estimateYieldKg(pRef, count) : null;
        const detail = (est && est.rows) ? `→ ${est.rows} ряд(а) × ${est.perRow} = <b>${est.count}</b> раст.` : (est ? `→ <b>${est.count}</b> раст.` : '');
        extraHtml += `<div style="grid-column:1/-1;display:flex;flex-direction:column;gap:5px;font-size:12px;background:rgba(232,160,92,.10);border-radius:10px;padding:8px 10px"><b>🌱 Схема посадки:</b>` +
          (pRef
            ? `<div>Интервал в ряду ${pRef.spacing_cm} см, между рядами ${pRef.row_spacing_cm} см${detail}${pRef.note ? ` · ${pRef.note}` : ''}</div>`
            : `<div style="color:#9A635E">Для культуры «${obj.culture}» нет схемы посадки в справочнике — расчётный урожай недоступен (проверьте data/planting.json).</div>`) +
          `<label style="display:flex;align-items:center;gap:6px;font:700 12px 'Manrope',sans-serif;color:var(--ink-soft-2)">Посажено растений <input id="opPlantedCount" type="number" min="0" step="1" style="width:90px;border:none;border-radius:8px;padding:6px 8px;background:#fff;box-shadow:var(--shadow-s)" value="${count != null ? count : ''}" /></label>` +
          `<div>Оценка урожая: <b>${estKg != null ? '≈ ' + estKg + ' кг' : '—'}</b></div>` +
          `<label style="display:flex;align-items:center;gap:6px;font:700 12px 'Manrope',sans-serif;color:var(--ink-soft-2)">Фактический урожай, кг <input id="opActualYield" type="number" min="0" step="0.1" style="width:90px;border:none;border-radius:8px;padding:6px 8px;background:#fff;box-shadow:var(--shadow-s)" value="${obj.actual_yield_kg != null ? obj.actual_yield_kg : ''}" placeholder="по окончании плодоношения" /></label></div>`;
        } else {   // 3.77: инфо-блок клумбы + строка непрерывности цветения по всему цветнику
        const pRecF = this.plants.find(pp => norm(pp.name) === norm(obj.culture));
        const ft = (pRecF && pRecF.flower_tasks) || {};
        const MN = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
        const blArr = Array.isArray(ft.bloom) ? ft.bloom : null;
        const bloomF = blArr ? MN[blArr[0]-1] + '–' + MN[blArr[1]-1] : null;
        const covAll = new Set();
        (this.scheme.objects||[]).forEach(oo=>{
          if (oo.type !== 'flowerbed' || !oo.culture) return;
          const pp = this.plants.find(x=>norm(x.name)===norm(oo.culture));
          const bb = pp && pp.flower_tasks && Array.isArray(pp.flower_tasks.bloom) ? pp.flower_tasks.bloom : null;
          if (bb) for (let m=bb[0]; m<=bb[1]; m++) covAll.add(m);
        });
        const gapsF = [4,5,6,7,8,9,10].filter(m=>!covAll.has(m));
        extraHtml += `<div style="grid-column:1/-1;display:flex;flex-direction:column;gap:3px;font-size:12px;background:rgba(138,155,110,.10);border-radius:10px;padding:8px 10px"><b>🌸 Клумба:</b>` +
          (bloomF ? `<div>Цветение: ${bloomF}</div>` : '') +
          `<div>Непрерывность цветника IV–X: ${gapsF.length ? 'не закрыты ' + gapsF.map(m=>MN[m-1]).join(', ') : 'закрыта полностью ✓'}</div>` +
          `<div>Задачи посева, высадки, удаления отцветших соцветий, обрезки и укрытия Календарь строит автоматически (флаги flower_tasks).</div></div>`;
        }
        const cropPhases = this._phaseDataFor(obj.culture);
        if (cropPhases && obj.type !== 'flowerbed') {
          const order = PHASE_ORDER.filter(ph => cropPhases[ph]);
          const curIdx = order.indexOf(obj.phase);
          extraHtml += `<div class="op-section-title">Фазы</div>`;   // 3.13
          extraHtml += `<div class="phase-controls" style="grid-column:1/-1"><span style="font:700 12px 'Manrope',sans-serif;color:var(--ink-soft-2)">Фаза:</span>${order.map((ph, i) => { let cls = 'ph'; if (curIdx >= 0 && i < curIdx) cls += ' ph-past'; else if (i === curIdx) cls += ' ph-current'; else cls += ' ph-next'; return `<button type="button" class="${cls}" data-phase="${ph}" ${curIdx >= 0 && i <= curIdx ? 'disabled' : ''} title="${PHASE_META[ph].label}">${PHASE_META[ph].icon}</button>`; }).join('')}<span style="flex-basis:100%;font-size:11.5px;color:var(--ink-soft-2)">💡 Меняйте вручную фазы растения для уточнения фазового календаря</span></div>`;
          extraHtml += this._phaseLegendHtml(order);
        }
      }
    }
    if (obj.type === 'greenhouse') {
      mode = 'greenhouse';
      extraHtml += `<div class="op-section-title">Грядки теплицы</div>`;   // 3.13
      const count = obj.greenhouseBedCount || 1;
      extraHtml += `<label style="grid-column:1/-1">Грядок в теплице <select id="opGhCount"><option value="1" ${count === 1 ? 'selected' : ''}>1</option><option value="2" ${count === 2 ? 'selected' : ''}>2</option><option value="3" ${count === 3 ? 'selected' : ''}>3</option><option value="4" ${count === 4 ? 'selected' : ''}>4</option></select></label>`;
      for (let i = 0; i < count; i++) {
        const c = (obj.greenhouseBedCultures || [])[i] || '';
        const d = (obj.greenhouseBedPlantingDates || [])[i] || '';
        const cultures = this.plants.filter(p => /овощ|зелень|ягода/.test(p.type));
        extraHtml += `<div class="op-bed"><span class="op-bed-title">Грядка ${i + 1}</span><label>Культура <select class="opGhCulture" data-i="${i}"><option value="">— не выбрана —</option>${cultures.map(p => `<option value="${p.name}" ${p.name === c ? 'selected' : ''}>${p.name}</option>`).join('')}</select></label><label>Дата посадки <input class="opGhDate" data-i="${i}" type="date" value="${d}" /></label>${c ? `<button type="button" class="btn-card gh-plant-card" data-i="${i}" style="grid-column:1/-1">📖 Карточка: ${c}</button>` : ''}${c ? this._refHtml(c) : ''}${c ? this._ghPlantingHtml(obj, i, c) : ''}${c && this._phaseDataFor(c) ? this._renderGhPhaseControls(obj, i, c) : ''}</div>`;
      }
      const ghWarns = (this._compatNotes.get(obj.id) || []);
      if (ghWarns.length) extraHtml = `<div style="grid-column:1/-1;display:flex;flex-direction:column;gap:3px;font-size:12px;background:rgba(217,165,160,.15);border-radius:10px;padding:8px 10px;color:#9A635E">` + ghWarns.map(w => `<div>⚠ Совместимость: ${w}</div>`).join('') + `</div>` + extraHtml;
    }
    extraHtml += this._notesHtml(obj);
    opExtra.innerHTML = extraHtml;
    opExtra.classList.toggle('hidden', !extraHtml.trim());
    if (mode === 'plant') {
      const plantDateInput = document.getElementById('opPlantDate');
      if (plantDateInput) plantDateInput.addEventListener('change', (e) => { obj.plantingDate = e.target.value || null; });
      const plantCardBtn = document.getElementById('opPlantCard');
      if (plantCardBtn) plantCardBtn.addEventListener('click', () => { if (this.onOpenPlantCard) this.onOpenPlantCard(obj.culture); });
      opExtra.querySelectorAll('.ph-next').forEach(btn => btn.addEventListener('click', () => this._changePhase(obj, btn.dataset.phase)));
      const pcInput = document.getElementById('opPlantedCount');
      if (pcInput) pcInput.addEventListener('change', (e) => { const v = parseInt(e.target.value, 10); obj.planted_count = isNaN(v) ? null : v; this._renderPanel(); });
      const ayInput = document.getElementById('opActualYield');
      if (ayInput) ayInput.addEventListener('change', (e) => {
        const v = parseFloat(e.target.value);
        obj.actual_yield_kg = isNaN(v) ? null : v;
        if (obj.actual_yield_kg != null) { obj.yield_date = toDateStrLocal(new Date()); this._addNote(obj, 'harvest', `Фактический урожай: ${obj.actual_yield_kg} кг`); }
        this._renderPanel();
      });
    }
    if (mode === 'greenhouse') {
      document.getElementById('opGhCount').addEventListener('change', (e) => { this._setGreenhouseBedCount(obj, parseInt(e.target.value, 10)); this.render(); if (this.onPhaseChange) this.onPhaseChange(); });
      opExtra.querySelectorAll('.opGhCulture').forEach(sel => sel.addEventListener('change', () => {
        const i = parseInt(sel.dataset.i, 10); const newCulture = sel.value || null;
        obj.greenhouseBedCultures = obj.greenhouseBedCultures || []; obj.greenhouseBedPhases = obj.greenhouseBedPhases || []; obj.greenhouseBedPlantingDates = obj.greenhouseBedPlantingDates || [];
        obj.greenhouseBedCultures[i] = newCulture;
        const cropPhases = this._phaseDataFor(newCulture);
        if (newCulture && cropPhases) { const first = PHASE_ORDER.find(ph => cropPhases[ph]); if (first) obj.greenhouseBedPhases[i] = { phase: first, phase_started: toDateStrLocal(new Date()), phase_history: [{ phase: first, started: toDateStrLocal(new Date()), ended: null }] }; if (!obj.greenhouseBedPlantingDates[i]) obj.greenhouseBedPlantingDates[i] = toDateStrLocal(new Date()); }
        else obj.greenhouseBedPhases[i] = null;
        this.render(); if (this.onPhaseChange) this.onPhaseChange();
      }));
      opExtra.querySelectorAll('.opGhDate').forEach(inp => inp.addEventListener('change', () => { obj.greenhouseBedPlantingDates = obj.greenhouseBedPlantingDates || []; obj.greenhouseBedPlantingDates[parseInt(inp.dataset.i, 10)] = inp.value || null; }));
      opExtra.querySelectorAll('.gh-plant-card').forEach(btn => btn.addEventListener('click', () => { const c = (obj.greenhouseBedCultures || [])[parseInt(btn.dataset.i, 10)]; if (c && this.onOpenPlantCard) this.onOpenPlantCard(c); }));
      opExtra.querySelectorAll('.gh-phase-btn.ph-next').forEach(btn => btn.addEventListener('click', () => { this._changeGreenhouseBedPhase(obj, parseInt(btn.dataset.i, 10), btn.dataset.phase); }));
      opExtra.querySelectorAll('.opGhPlanted').forEach(inp => inp.addEventListener('change', () => { const i = parseInt(inp.dataset.i, 10); const v = parseInt(inp.value, 10); (obj.greenhouseBedPlantedCounts = obj.greenhouseBedPlantedCounts || [])[i] = isNaN(v) ? null : v; this._renderPanel(); }));
      opExtra.querySelectorAll('.opGhYield').forEach(inp => inp.addEventListener('change', () => { const i = parseInt(inp.dataset.i, 10); const v = parseFloat(inp.value); (obj.greenhouseBedYields = obj.greenhouseBedYields || [])[i] = isNaN(v) ? null : v; if (obj.greenhouseBedYields[i] != null) this._addNote(obj, 'harvest', `Фактический урожай: ${obj.greenhouseBedYields[i]} кг (грядка ${i + 1})`); this._renderPanel(); }));
    }
    this._bindNotes(obj);
  }
  _renderGhPhaseControls(obj, bedIndex, culture) {
    const cropPhases = this._phaseDataFor(culture); if (!cropPhases) return '';
    const bedPhase = (obj.greenhouseBedPhases || [])[bedIndex];
    const curPhase = bedPhase ? bedPhase.phase : null;
    const order = PHASE_ORDER.filter(ph => cropPhases[ph]);
    const curIdx = order.indexOf(curPhase);
    return `<div class="phase-controls" style="grid-column:1/-1"><span style="font:700 12px 'Manrope',sans-serif;color:var(--ink-soft-2)">Фаза:</span>` +
      order.map((ph, i) => { let cls = 'ph gh-phase-btn'; if (curIdx >= 0 && i < curIdx) cls += ' ph-past'; else if (i === curIdx) cls += ' ph-current'; else cls += ' ph-next'; return `<button type="button" class="${cls}" data-i="${bedIndex}" data-phase="${ph}" ${curIdx >= 0 && i <= curIdx ? 'disabled' : ''} title="${PHASE_META[ph].label}">${PHASE_META[ph].icon}</button>`; }).join('') +
      `<span style="flex-basis:100%;font-size:11.5px;color:var(--ink-soft-2)">💡 Меняйте вручную фазы растения для уточнения фазового календаря</span></div>` +
      this._phaseLegendHtml(order);
  }
  _setGreenhouseBedCount(obj, newCount) {
    newCount = Math.max(1, Math.min(4, newCount));
    obj.greenhouseBedCount = newCount;
    if (!obj.greenhouseBedCultures) obj.greenhouseBedCultures = [];
    if (!obj.greenhouseBedPlantingDates) obj.greenhouseBedPlantingDates = [];
    if (!obj.greenhouseBedPhases) obj.greenhouseBedPhases = [];
    while (obj.greenhouseBedCultures.length < newCount) { obj.greenhouseBedCultures.push(null); obj.greenhouseBedPlantingDates.push(null); obj.greenhouseBedPhases.push(null); }
    obj.greenhouseBedCultures.length = newCount; obj.greenhouseBedPlantingDates.length = newCount; obj.greenhouseBedPhases.length = newCount;
  }
  _changePhase(obj, newPhase) {
    const cropPhases = this._phaseDataFor(obj.culture); if (!cropPhases || !cropPhases[newPhase]) return;
    const order = PHASE_ORDER.filter(ph => cropPhases[ph]);
    const curIdx = order.indexOf(obj.phase); const newIdx = order.indexOf(newPhase);
    if (newIdx <= curIdx) return;
    const today = toDateStrLocal(new Date());
    (obj.phase_history = obj.phase_history || []).forEach(h => { if (!h.ended) h.ended = today; });
    obj.phase = newPhase; obj.phase_started = today;
    obj.phase_history.push({ phase: newPhase, started: today, ended: null });
    this._addNote(obj, 'phase', `Фаза: ${PHASE_META[newPhase].label}`);
    this.render(); if (this.onPhaseChange) this.onPhaseChange();
  }
  _changeGreenhouseBedPhase(obj, bedIndex, newPhase) {
    const culture = (obj.greenhouseBedCultures || [])[bedIndex];
    const cropPhases = this._phaseDataFor(culture); if (!culture || !cropPhases || !cropPhases[newPhase]) return;
    const order = PHASE_ORDER.filter(ph => cropPhases[ph]);
    const bedPhase = (obj.greenhouseBedPhases || [])[bedIndex];
    const curIdx = order.indexOf(bedPhase ? bedPhase.phase : null); const newIdx = order.indexOf(newPhase);
    if (newIdx <= curIdx) return;
    const today = toDateStrLocal(new Date());
    if (!obj.greenhouseBedPhases[bedIndex]) obj.greenhouseBedPhases[bedIndex] = { phase: newPhase, phase_started: today, phase_history: [{ phase: newPhase, started: today, ended: null }] };
    else { const bp = obj.greenhouseBedPhases[bedIndex]; (bp.phase_history = bp.phase_history || []).forEach(h => { if (!h.ended) h.ended = today; }); bp.phase = newPhase; bp.phase_started = today; bp.phase_history.push({ phase: newPhase, started: today, ended: null }); }
    this._addNote(obj, 'phase', `Фаза: ${PHASE_META[newPhase].label} (грядка ${bedIndex + 1})`);
    this.render(); if (this.onPhaseChange) this.onPhaseChange();
  }
  advancePhaseForBed(bedId, bedIndex, newPhase) {
    const obj = this.scheme.objects.find(o => o.id === bedId); if (!obj) return;
    if (bedIndex === null || bedIndex === undefined) this._changePhase(obj, newPhase);
    else this._changeGreenhouseBedPhase(obj, bedIndex, newPhase);
  }
  selectAndShow(objId) {
    const obj = this.scheme.objects.find(o => o.id === objId); if (!obj) return;
    this.selectedObjId = objId; this._panelOpen = true; this._editingNoteId = null;
    this._fireObjectHint(obj);   // 3.8
    this.render();
    const panel = document.getElementById('objPanel');
    if (panel && !panel.classList.contains('hidden')) panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  _setCulture() {
    const obj = this.scheme.objects.find(o => o.id === this.selectedObjId); if (!obj) return;
    const prev = obj.culture;
    obj.culture = document.getElementById('opCulture').value || null;
    if (obj.culture && obj.culture !== prev) {
      if (!obj.plantingDate) obj.plantingDate = toDateStrLocal(new Date());
      if (obj.type === 'bed') this._pushHistory(obj);
      this._addNote(obj, 'planting', `Культура: ${obj.culture}`);
      const cropPhases = this._phaseDataFor(obj.culture);
      if (cropPhases && !obj.phase && obj.type !== 'flowerbed') { const first = this._initialPhaseFor(obj, cropPhases); if (first) { obj.phase = first; obj.phase_started = obj.plantingDate || toDateStrLocal(new Date()); obj.phase_history = [{ phase: first, started: obj.phase_started, ended: null }]; } }
    }
    this.render(); if (this.onPhaseChange) this.onPhaseChange();
  }
  addNewObjectForPlant(plantName, plantType) {
  const typeKey = this._getPlantTypeKey(plantType);
  if (typeKey === 'дерево') this._createObjectWithCulture('tree', plantName);
  else if (typeKey === 'кустарник') this._createObjectWithCulture('bush', plantName);
  else if (typeKey === 'цветник') this._createObjectWithCulture('flowerbed', plantName);   // 3.75
  else this._showBedOrGreenhouseChoice(plantName);
  }
  _getPlantTypeKey(plantType) { const t = (plantType || '').toLowerCase(); if (t.includes('цветок') || t.includes('декор') || t.includes('flowerbed') || t.includes('клумб')) return 'цветник'; if (t.includes('дерево')) return 'дерево'; if (t.includes('кустарник')) return 'кустарник'; return 'овощ'; }   // 3.75
  _createObjectWithCulture(objType, plantName) {
    const obj = this.addObject(objType);
    if (obj) {
      obj.culture = plantName; obj.plantingDate = toDateStrLocal(new Date());
      if (obj.type === 'bed') this._pushHistory(obj);
      this._addNote(obj, 'planting', `Культура: ${plantName}`);
      const cropPhases = this._phaseDataFor(plantName);
      if (cropPhases && !obj.phase && obj.type !== 'flowerbed') { const first = this._initialPhaseFor(obj, cropPhases); if (first) { obj.phase = first; obj.phase_started = obj.plantingDate || toDateStrLocal(new Date()); obj.phase_history = [{ phase: first, started: obj.phase_started, ended: null }]; } }
      this.selectedObjId = obj.id; this._panelOpen = true; this.render(); if (this.onPhaseChange) this.onPhaseChange();
    }
  }
  _createGreenhouseWithCulture(plantName) {
    const obj = this.addObject('greenhouse');
    if (obj) {
      obj.greenhouseBedCount = 1; obj.greenhouseBedCultures = [plantName]; obj.greenhouseBedPlantingDates = [toDateStrLocal(new Date())]; obj.greenhouseBedPhases = [null];
      this._addNote(obj, 'planting', `Культура: ${plantName} (грядка 1)`);
      const cropPhases = this._phaseDataFor(plantName);
      if (cropPhases) { const first = PHASE_ORDER.find(ph => cropPhases[ph]); if (first) obj.greenhouseBedPhases[0] = { phase: first, phase_started: toDateStrLocal(new Date()), phase_history: [{ phase: first, started: toDateStrLocal(new Date()), ended: null }] }; }
      this.selectedObjId = obj.id; this._panelOpen = true; this.render(); if (this.onPhaseChange) this.onPhaseChange();
    }
  }
  _showBedOrGreenhouseChoice(plantName) {
    const overlay = document.createElement('div');
    overlay.className = 'plant-detail-overlay';
    overlay.innerHTML = `<div class="plant-detail-modal"><div class="plant-detail-head"><h3>Куда посадить «${plantName}»?</h3><button type="button" class="plant-detail-close">✕</button></div><div class="plant-detail-actions"><button type="button" class="btn btn-olive" id="chooseBed">🥕 Грядка</button><button type="button" class="btn btn-olive" id="chooseGreenhouse">🌱 Теплица</button></div></div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('.plant-detail-close').addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    overlay.querySelector('#chooseBed').addEventListener('click', () => { this._createObjectWithCulture('bed', plantName); overlay.remove(); });
    overlay.querySelector('#chooseGreenhouse').addEventListener('click', () => { this._createGreenhouseWithCulture(plantName); overlay.remove(); });
  }
  _renderObjList() {
    const listEl = document.getElementById('objList');
    if (!this.scheme.objects.length) {
      // 3.6: пустое состояние + кнопка загрузки демо-участка (обработчик — делегирование в main.js)
      const base = emptyStateHTML({ icon:'<svg class="ic-site" aria-hidden="true" style="width:44px;height:44px"><use href="#si-house"/></svg>', title:'Схема пока пуста', text:'Добавьте объекты вручную или загрузите готовый пример участка.' });
      listEl.innerHTML = base.replace(/<\/div>\s*$/, '<button type="button" class="btn btn-olive empty-state-action" data-load-demo="1"><svg class="ic-site" aria-hidden="true" style="width:18px;height:18px;vertical-align:-3px"><use href="#si-map"></use></svg> Загрузить демо-участок</button></div>');
      return;
    }
    // 3.8: чипы сгруппированы по типу объекта, внутри группы — по алфавиту
    const GROUPS = [ ['building','Постройки'], ['greenhouse','Теплицы'], ['bed','Грядки'], ['tree','Деревья'], ['bush','Кустарники'], ['flowerbed','Клумбы'] ];   // 3.75
    const chip = (o) => {
      let extra = '';
      if (o.type === 'greenhouse') extra = `· грядок: ${o.greenhouseBedCount || 0}`;
      else if (o.culture) extra = `· ${o.culture}`;
      const nNotes = (o.notes || []).length;
      if (nNotes) extra += ` · заметок: ${nNotes}`;
      return `<button type="button" class="obj-chip ${o.id === this.selectedObjId ? 'selected' : ''}" data-id="${o.id}">${typeIcon(o.type, 16)} ${o.name}${extra}</button>`;
    };
    let html = '';
    GROUPS.forEach(([type, title]) => {
      const arr = this.scheme.objects.filter(o => o.type === type)
        .sort((a,b) => String(a.name).localeCompare(String(b.name), 'ru'));
      if (!arr.length) return;
      html += `<div class="obj-group-title">${title}</div>` + arr.map(chip).join('');
    });
    listEl.innerHTML = html;
  }
  _gapOk(o, gap = 0.5){ return this.scheme.objects.every(other => other.id === o.id || this._rectGap(o, other) >= gap - 0.001); }
  _findSpot(o) {
    const step = Math.max(this.scheme.gridStepM, 0.5);
    for (let y = 0; y <= this.scheme.lengthM - o.l + 0.001; y += step) for (let x = 0; x <= this.scheme.widthM - o.w + 0.001; x += step) { o.x = x; o.y = y; if (objValid(this.scheme, o) && this._gapOk(o)) return; }
    for (let y = 0; y <= this.scheme.lengthM - o.l + 0.001; y += step) for (let x = 0; x <= this.scheme.widthM - o.w + 0.001; x += step) { o.x = x; o.y = y; if (objValid(this.scheme, o)) return; }
    o.x = 0; o.y = 0;
  }
  _bind() {
    document.getElementById('plotW').addEventListener('change', () => { this.scheme.widthM = clampNum(Number(document.getElementById('plotW').value) || 12, 4, 60); this.render(); });
    document.getElementById('plotL').addEventListener('change', () => { this.scheme.lengthM = clampNum(Number(document.getElementById('plotL').value) || 8, 4, 60); this.render(); });
    document.getElementById('sunDir').addEventListener('change', () => { this.scheme.sunDir = document.getElementById('sunDir').value || 'S'; this.render(); });
    document.querySelectorAll('.pal-btn[data-add]').forEach(b => b.addEventListener('click', () => this.addObject(b.dataset.add)));
    const compatBtn = document.getElementById('compatBtn'); if (compatBtn) compatBtn.addEventListener('click', () => this._openCompatModal());
    const shadesToggle = document.getElementById('shadesToggle');
    if (shadesToggle) shadesToggle.addEventListener('change', () => this.setShadesVisible(shadesToggle.checked));
    const gridHideToggle = document.getElementById('gridHideToggle');
    if (gridHideToggle) gridHideToggle.addEventListener('change', () => this.setGridVisible(!gridHideToggle.checked));
    document.getElementById('objDelete').addEventListener('click', () => this.deleteSelected());
    document.getElementById('opName').addEventListener('change', () => this._renameSelected());
    ['opW', 'opL'].forEach(id => document.getElementById(id).addEventListener('change', () => this._updateGeom()));
    document.getElementById('opHeight').addEventListener('change', () => this._updateHeight());
    document.getElementById('opCulture').addEventListener('change', () => this._setCulture());
    document.getElementById('objList').addEventListener('click', e => {
      const chip = e.target.closest('.obj-chip'); if (!chip) return;
      this.selectedObjId = Number(chip.dataset.id); this._panelOpen = true; this._editingNoteId = null;
      this._fireObjectHint(this.scheme.objects.find(o => o.id === this.selectedObjId));   // 3.8
      this.render();
    });
    this.plotEl.addEventListener('pointerdown', e => this._onPointerDown(e));
    document.addEventListener('pointermove', e => this._onPointerMove(e));
    document.addEventListener('pointerup', () => this._onPointerUp());
  }
  _onPointerDown(e) {
    const el = e.target.closest('.obj');
    if (!el) {
      const nowEmpty = Date.now();
      if (this._lastEmptyTap && (nowEmpty - this._lastEmptyTap) < 500) { this._lastEmptyTap = 0; this.zoom = 1; const wrap = this.plotBox ? this.plotBox.parentElement : null; if (wrap) { wrap.scrollLeft = 0; wrap.scrollTop = 0; } }
      else this._lastEmptyTap = nowEmpty;
      this.selectedObjId = null; this._panelOpen = false;
      try { window.dispatchEvent(new CustomEvent('sg-object-deselect')); } catch(e){}   // 3.8
      this.render(); return;
    }
    this._lastEmptyTap = 0;
    const id = Number(el.dataset.id); const now = Date.now();
    const isDouble = (this.lastTapId === id && (now - this.lastTapTime) < 400);
    this.lastTapId = id; this.lastTapTime = now;
    this.selectedObjId = id;
    this._fireObjectHint(this.scheme.objects.find(o => o.id === id));   // 3.8
    if (isDouble) { this.lastTapId = null; this.lastTapTime = 0; this.drag = null; this._panelOpen = true; this._editingNoteId = null; this.render(); const panel = document.getElementById('objPanel'); if (panel && !panel.classList.contains('hidden')) panel.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    this._panelOpen = !this._isMobile(); this.render();
    const obj = this.scheme.objects.find(o => o.id === id);
    this.drag = { id, startX: e.clientX, startY: e.clientY, origX: obj.x, origY: obj.y, lastX: obj.x, lastY: obj.y };
    e.preventDefault();
  }
  addObject(type) {
    const t = OBJ_TYPES[type]; if (!t) return;
    const maxId = this.scheme.objects.reduce((m,o) => Math.max(m, o.id||0), 0);
    if (!Number.isFinite(this.scheme.nextId) || this.scheme.nextId <= maxId) this.scheme.nextId = maxId + 1;
    const obj = { id: this.scheme.nextId++, type, name: this.nextUniqueName(this.scheme, t.label), culture: null, plantingDate: null, w: Math.min(t.w, this.scheme.widthM), l: Math.min(t.l, this.scheme.lengthM), x: 0, y: 0 };
    if (t.h) obj.height_m = t.h;
    if (type === 'greenhouse') { obj.greenhouseBedCount = 1; obj.greenhouseBedCultures = [null]; obj.greenhouseBedPlantingDates = [null]; obj.greenhouseBedPhases = [null]; }
    this._findSpot(obj);
    this.scheme.objects.push(obj);
    this.selectedObjId = obj.id; this._panelOpen = !this._isMobile();
    this._fireObjectHint(obj);   // 3.8
    this.render();
    // 3.12: анимация появления + «прожектор» + авто-скролл к объекту при зуме
    const el = this.plotEl.querySelector(`.obj[data-id="${obj.id}"]`);
    if (el) {
      el.classList.add('obj-just-added', 'obj-flash');
      setTimeout(() => el.classList.remove('obj-just-added', 'obj-flash'), 1300);
      if (this.zoom > 1) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    return obj;
  }
  deleteSelected() {
    // 3.12: короткая анимация исчезновения, затем фактическое удаление
    const id = this.selectedObjId;
    const el = this.plotEl.querySelector(`.obj[data-id="${id}"]`);
    const doDelete = () => {
      this.scheme.objects = this.scheme.objects.filter(o => o.id !== id);
      this.selectedObjId = null; this._panelOpen = false; this.render();
      try { window.dispatchEvent(new CustomEvent('sg-object-deleted')); } catch(e){}   // main: вибро + history.commit
    };
    if (el) { el.classList.add('obj-removing'); setTimeout(doDelete, 160); } else doDelete();
  }
  _renameSelected() {
    const obj = this.scheme.objects.find(o => o.id === this.selectedObjId); if (!obj) return;
    const v = document.getElementById('opName').value.trim();
    if (!v) { document.getElementById('opName').value = obj.name; return; }
    if (this.scheme.objects.some(o => o.id !== obj.id && norm(o.name) === norm(v))) { alert('Имя занято — выберите другое'); document.getElementById('opName').value = obj.name; return; }
    obj.name = v; this.render();
  }
  _updateGeom() {
    const obj = this.scheme.objects.find(o => o.id === this.selectedObjId); if (!obj) return;
    obj.w = clampNum(Number(document.getElementById('opW').value) || obj.w, 0.3, this.scheme.widthM);
    obj.l = clampNum(Number(document.getElementById('opL').value) || obj.l, 0.3, this.scheme.lengthM);
    this.render();
  }
  _updateHeight() {
    const obj = this.scheme.objects.find(o => o.id === this.selectedObjId); if (!obj) return;
    obj.height_m = clampNum(Number(document.getElementById('opHeight').value) || OBJ_TYPES[obj.type].h || 2, 0.5, 15);
    this.render();
  }
  _onPointerMove(e) {
    if (!this.drag) return;
    const obj = this.scheme.objects.find(o => o.id === this.drag.id); if (!obj) return;
    const step = this.scheme.gridStepM;
    let x = Math.round((this.drag.origX + (e.clientX - this.drag.startX) / this.ppm) / step) * step;
    let y = Math.round((this.drag.origY + (e.clientY - this.drag.startY) / this.ppm) / step) * step;
    x = clampNum(x, 0, this.scheme.widthM - obj.w); y = clampNum(y, 0, this.scheme.lengthM - obj.l);
    obj.x = x; obj.y = y;
    const valid = objValid(this.scheme, obj);
    if (valid) { this.drag.lastX = x; this.drag.lastY = y; }
    const el = this.plotEl.querySelector(`.obj[data-id="${obj.id}"]`);
    if (el) { el.style.left = `${x * this.ppm}px`; el.style.top = `${y * this.ppm}px`; el.classList.toggle('invalid', !valid); }
  }
  _onPointerUp() {
    if (!this.drag) return;
    const obj = this.scheme.objects.find(o => o.id === this.drag.id);
    if (obj && !objValid(this.scheme, obj)) {
      obj.x = this.drag.lastX; obj.y = this.drag.lastY;
      try { window.dispatchEvent(new CustomEvent('sg-drag-invalid')); } catch(e){}   // 3.12: вибро-ошибка
    }
    this.drag = null; this.render();
  }
}
function obj_id_safe(map, id){ return id; }