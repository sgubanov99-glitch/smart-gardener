// src/core/autoNotes.js — авто-заметки Журнала из выполненных задач Календаря + bulk-делегаты
// (вынесено из main.js при дроблении, ревизия 3.63; поведение 2.189/3.43.9 сохранено 1:1)
// Ключ задачи date|bed_id|name парсится в тип заметки (planting/fertilizing/pruning/treatment/harvest/mowing/other);
// «полив» заметкой не становится; сидератные имена шлют цели siderate_sown_done/siderate_mow_done;
// bed_id вида N-gh:I / N:I даёт суффикс «(грядка I+1)»; bulk: снапшот до «Отметить задачи» → заметки только по новым ключам
export function createAutoNotes(ctx){
  // ctx: { getScheme, addNote, trackGoal, challengeTouch, questCheck }
  function autoNoteFromTask(key){
    const parts = String(key||'').split('|');
    if (parts.length < 3) return;
    const bid = parts[1];
    const name = parts.slice(2).join('|');
    const low = name.toLowerCase();
    if (low.includes('полив')) return;
    let type;
    if (low.includes('подкорм')) type = 'fertilizing';
    else if (low.includes('обработ') || low.includes('опрыск')) type = 'treatment';
    else if (low.includes('обрез') || low.includes('пасын')) type = 'pruning';
    else if (low.includes('сбор') || low.includes('урожай')) type = 'harvest';
    else if (low.includes('скос') || low.includes('срез')) type = 'mowing';   // 3.43.9: тип «Укос»
    else if (low.includes('посев') || low.includes('посадк') || low.includes('высад') || low.includes('рассад')) type = 'planting';
    else type = 'other';
    const m = String(bid).match(/^(\d+)(?:-gh|:)(\d+)$/);
    let objId, suffix = '';
    if (m){ objId = Number(m[1]); suffix = ` (грядка ${+m[2]+1})`; }
    else objId = Number(bid);
    if (!Number.isFinite(objId)) return;
    const scheme = ctx.getScheme();
    if (!scheme.objects.some(o => o.id === objId)) return;
    if (low.startsWith('посеять сидерат')) ctx.trackGoal('siderate_sown_done');
    if (low.startsWith('скосить сидерат') || low.startsWith('скосить озим')) ctx.trackGoal('siderate_mow_done');
    ctx.addNote(objId, type, `${name}${suffix}`);
    ctx.challengeTouch('note');
    ctx.trackGoal('note_added', { kind:'auto' });
    ctx.questCheck();
  }
  function init(){
    document.addEventListener('change', (e)=>{   // галочка задачи в Календаре → заметка в Журнал
      const cb = e.target.closest('input[data-task-key]');
      if (!cb || !cb.checked) return;
      autoNoteFromTask(cb.dataset.taskKey);
    });
    let bulkSnapshot = null;
    document.addEventListener('click', (e)=>{   // снапшот ДО массового отметания (capture — раньше view-обработчика)
      const btn = e.target.closest('button');
      if (!btn) return;
      if ((btn.textContent||'').includes('Отметить задачи')) {
        bulkSnapshot = new Set(Object.keys(ctx.getScheme().completedTasks||{}));
      }
    }, true);
    window.addEventListener('sg-tasks-bulk-done', ()=>{   // заметки только по вновь закрытым ключам
      if (!bulkSnapshot) return;
      const snap = bulkSnapshot; bulkSnapshot = null;
      Object.keys(ctx.getScheme().completedTasks||{}).forEach(key=>{
        if (!snap.has(key)) autoNoteFromTask(key);
      });
    });
  }
  return { autoNoteFromTask, init };
}