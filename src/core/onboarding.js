// src/core/onboarding.js — ПЕРВЫЙ ВХОД: welcome → туториал → демо-участок (вынесено из main.js при дроблении, ревизия 3.58)
// 3.6/3.7: цепочка по флагам sg-welcome-seen → sg-tutorial-seen → sg-demo-seen; «пропустить» = демо без туториала;
//      normalizeDemo проставляет фазы демо-объектам (greenhouseBedPhases / phase+phase_history) через schemeView-хелперы;
//      цели onboarding_completed{path: skip|full} и demo_loaded{source: menu|auto}; кнопка «демо» в списке объектов
import { PHASE_ORDER } from './phaseMachine.js';
import { todayISO } from './dates.js';

export function createOnboarding(ctx){
  // ctx: { lsGet, lsSet, getScheme, applyScheme, getTutorialView, getTutorialSlides,
  //        trackGoal, showToast, vibrate, deepTrim, phaseDataFor, initialPhaseFor }
  let onboardingSkip = false;
  let onboardingTracked = false;

  function demoStep(){
    if (ctx.lsGet('sg-demo-seen')) return;
    if (!onboardingTracked){ onboardingTracked = true; ctx.trackGoal('onboarding_completed', { path: onboardingSkip ? 'skip' : 'full' }); }
    ctx.lsSet('sg-demo-seen','1');
    if (ctx.getScheme().objects.length) return;
    loadDemo(false);
  }
  function showWelcome(){
    const ov = document.getElementById('welcomeOverlay');
    if (!ov) { demoStep(); return; }
    ov.classList.remove('hidden');
    const start = ov.querySelector('#welcomeStart');
    const skip = ov.querySelector('#welcomeSkip');
    if (start) start.addEventListener('click', ()=>{
      ctx.lsSet('sg-welcome-seen','1'); ov.classList.add('hidden');
      if (!ctx.lsGet('sg-tutorial-seen') && (ctx.getTutorialSlides()||[]).length) openTutorialThenDemo();
      else demoStep();
    }, { once:true });
    if (skip) skip.addEventListener('click', ()=>{
      onboardingSkip = true;
      ctx.lsSet('sg-welcome-seen','1'); ctx.lsSet('sg-tutorial-seen','1'); ov.classList.add('hidden');
      demoStep();
    }, { once:true });
  }
  function openTutorialThenDemo(){
    const ov = document.getElementById('tutorialOverlay');
    let fired = false;
    const finish = ()=>{ if (fired) return; fired = true; setTimeout(demoStep, 50); };
    if (ov && window.MutationObserver){
      const mo = new MutationObserver(()=>{ if (ov.classList.contains('hidden')) { mo.disconnect(); finish(); } });
      mo.observe(ov, { attributes:true, attributeFilter:['class'] });
    }
    const tv = ctx.getTutorialView();
    if (!(ctx.getTutorialSlides()||[]).length || !tv) { finish(); return; }
    tv.open(0);
  }
  function startOnboarding(){
    if (!ctx.lsGet('sg-welcome-seen')) { showWelcome(); return; }
    if (!ctx.lsGet('sg-tutorial-seen') && (ctx.getTutorialSlides()||[]).length) { openTutorialThenDemo(); return; }
    demoStep();
  }
  function normalizeDemo(demo){
    (demo.objects||[]).forEach(o=>{
      if (o.type === 'greenhouse'){
        (o.greenhouseBedCultures||[]).forEach((c,i)=>{
          if (!c) return;
          const cp = ctx.phaseDataFor(c);
          if (cp && !(o.greenhouseBedPhases||[])[i]){
            const first = PHASE_ORDER.find(ph=>cp[ph]);
            if (first){ const pd = (o.greenhouseBedPlantingDates||[])[i] || todayISO(); (o.greenhouseBedPhases = o.greenhouseBedPhases||[])[i] = { phase:first, phase_started:pd, phase_history:[{phase:first, started:pd, ended:null}] }; }
          }
        });
      } else if (o.culture && ['bed','tree','bush'].includes(o.type)){
        const cp = ctx.phaseDataFor(o.culture);
        if (cp && !o.phase){
          const first = ctx.initialPhaseFor(o, cp);
          if (first){ o.phase = first; o.phase_started = o.plantingDate || todayISO(); o.phase_history = [{phase:first, started:o.phase_started, ended:null}]; }
        }
      }
    });
  }
  async function loadDemo(replace){
    try {
      const res = await fetch('data/demo-scheme.json');
      if (!res.ok) throw new Error('demo fetch ' + res.status);
      const demo = ctx.deepTrim(await res.json());
      if (!demo || !Array.isArray(demo.objects) || !demo.objects.length) throw new Error('demo empty');
      if (replace && !confirm('Загрузить демо-участок поверх текущего плана?')) return;
      normalizeDemo(demo);
      ctx.applyScheme(demo);
      ctx.getScheme().demoMode = true;
      ctx.showToast('Загружен демо-участок — осмотритесь!');
      ctx.vibrate([10,30,10]);
      ctx.trackGoal('demo_loaded', { source: replace ? 'menu' : 'auto' });
    } catch(e){ console.warn('demo:', e); ctx.showToast('Не удалось загрузить демо-участок'); }
  }
  function init(){
    const ldb = document.getElementById('loadDemoBtn');
    if (ldb) ldb.addEventListener('click', ()=>loadDemo(true));
    document.addEventListener('click', (e)=>{ if (e.target.closest('#objList [data-load-demo]')) loadDemo(false); });
  }
  return { startOnboarding, loadDemo, init };
}