// src/core/dates.js — общие утилиты дат для вынесенных модулей (ревизия 3.50)
// main.js пока держит свои локальные копии (legacy), переводим на модуль по шагам:
// companions (3.50) → seasonEvents/winterTasks (3.51) → siderates (3.52)
export function todayISO(){ const d=new Date(); const p=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); }
export function addDaysISO2(iso,n){ const d=new Date(iso+'T00:00:00'); d.setDate(d.getDate()+n); const p=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); }
export function daysBetweenISO(a,b){ return Math.round((new Date(b) - new Date(a)) / 86400000); }