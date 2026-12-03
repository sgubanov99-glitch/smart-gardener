// scripts/add-companions-335.mjs — ревизия 3.35: культуры-компаньоны (бархатцы, настурция, календула)
import fs from 'node:fs';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const write = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n');
const norm = s => String(s || '').trim().toLowerCase();

const PLANTS_ADD = [
 { name:'Бархатцы', type:'цветок (компаньон)', region:'Подмосковье', sowing_timing:'май в грунт или апрель на рассаду', harvest_timing:'июль–сентябрь (цветение для защиты и сушки)', care:{ watering:'умеренно, засухоустойчивы', fertilizer:'минимум, на бедной почве цветут обильнее', pruning:'удаление отцветших соцветий', other:'бордюр по краю грядок: отпугивает нематоду, белокрылку, тлю' }, diseases:['серая гниль','мучнистая роса'], light_requirements:['full_sun','partial_shade'] },
 { name:'Настурция', type:'цветок (компаньон)', region:'Подмосковье', sowing_timing:'май в грунт после заморозков', harvest_timing:'июнь–сентябрь (съедобные цветки и семена)', care:{ watering:'умеренно, без застоя', fertilizer:'без азота — иначе зелень в ущерб цветению', pruning:null, other:'культура-ловушка: стягивает тлю и капустницу на себя, сажать у капустных грядок' }, diseases:['серая гниль','пятнистости'], light_requirements:['full_sun'] },
 { name:'Календула', type:'цветок (компаньон)', region:'Подмосковье', sowing_timing:'апрель–май или под зиму', harvest_timing:'июнь–сентябрь (лепестки по мере цветения)', care:{ watering:'умеренно', fertilizer:'не требуется', pruning:'срезка соцветий продлевает цветение', other:'привлекает опылителей и златоглазок, оздоравливает почву от фитофторы' }, diseases:['мучнистая роса','чёрная пятнистость'], light_requirements:['full_sun','partial_shade'] }
];
const PHASES_ADD = {
 'бархатцы':{ seed:{label:'Посев семян',duration_days:6,tasks:[{name:'Посев в грунт/рассаду',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост',duration_days:30,tasks:[{name:'Полив в засуху',offset_days:0,category:'watering',priority:'low',frequency:'every_7_days'}]}, flowering:{label:'Цветение',duration_days:60,tasks:[{name:'Срезка отцветших соцветий',offset_days:10,category:'care',priority:'medium',frequency:'every_7_days'}]}, senescence:{label:'Завершение сезона',duration_days:10,tasks:[{name:'Уборка растений в компост',offset_days:0,category:'care',priority:'medium',frequency:null}]} },
 'настурция':{ seed:{label:'Посев семян',duration_days:8,tasks:[{name:'Посев после заморозков',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост плетей',duration_days:25,tasks:[{name:'Полив умеренный',offset_days:0,category:'watering',priority:'medium',frequency:'every_5_days'}]}, flowering:{label:'Цветение',duration_days:70,tasks:[{name:'Сбор съедобных цветков',offset_days:10,category:'harvest',priority:'low',frequency:'every_5_days'}]}, senescence:{label:'Завершение сезона',duration_days:10,tasks:[{name:'Уборка плетей',offset_days:0,category:'care',priority:'medium',frequency:null}]} },
 'календула':{ seed:{label:'Посев семян',duration_days:6,tasks:[{name:'Посев в грунт',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост',duration_days:30,tasks:[{name:'Прореживание',offset_days:10,category:'care',priority:'medium',frequency:null}]}, flowering:{label:'Цветение',duration_days:70,tasks:[{name:'Срезка соцветий',offset_days:10,category:'harvest',priority:'medium',frequency:'every_4_days'}]}, senescence:{label:'Завершение сезона',duration_days:10,tasks:[{name:'Уборка растений',offset_days:0,category:'care',priority:'medium',frequency:null}]} }
};
const PLANTING_ADD = {
 'бархатцы':{spacing_cm:20,row_spacing_cm:25,yield_per_plant_kg:0.02,note:'Бордюр по краю грядки, 4–6 растений на 1 м²'},
 'настурция':{spacing_cm:25,row_spacing_cm:30,yield_per_plant_kg:0.03,note:'Вьющиеся сорта — у шпалеры или краем грядки'},
 'календула':{spacing_cm:20,row_spacing_cm:25,yield_per_plant_kg:0.02,note:'Самосев возобновляет посадку на следующий год'}
};
const GROUPS_ADD = { 'астровые':['бархатцы','календула'], 'настурциевые':['настурция'] };
const RULES_ADD = [
 { crop_a:'бархатцы', crop_b:'томат', relation:'good', reason:'отпугивают нематоду и белокрылку' },
 { crop_a:'бархатцы', crop_b:'капуста', relation:'good', reason:'отпугивают капустную белянку' },
 { crop_a:'бархатцы', crop_b:'фасоль', relation:'bad', reason:'аллелопатия: бархатцы угнетают бобовые' },
 { crop_a:'настурция', crop_b:'капуста', relation:'good', reason:'ловушка для тли и капустницы' },
 { crop_a:'настурция', crop_b:'огурец', relation:'good', reason:'отпугивает вредителей бахчевых' },
 { crop_a:'календула', crop_b:'томат', relation:'good', reason:'привлекает опылителей, оздоравливает от фитофторы' },
 { crop_a:'календула', crop_b:'огурец', relation:'good', reason:'привлекает златоглазок и журчалок' }
];
const ROTATION_ADD = [
 { previous:'бархатцы', next:'томат', recommendation:'хорошо', reason:'снижает запас нематоды' },
 { previous:'бархатцы', next:'картофель', recommendation:'хорошо', reason:'оздоравливает почву' },
 { previous:'календула', next:'паслёновые', recommendation:'хорошо' },
 { previous:'настурция', next:'крестоцветные', recommendation:'хорошо' }
];

const plants = read('data/plants.json');
const have = new Set(plants.plants.map(p => norm(p.name)));
let added = 0;
PLANTS_ADD.forEach(e => { if (!have.has(norm(e.name))) { plants.plants.push(e); added++; } });
write('data/plants.json', plants);
const phases = read('data/phases.json'); let ph = 0;
Object.entries(PHASES_ADD).forEach(([k,v]) => { if (!phases[k]) { phases[k] = v; ph++; } });
write('data/phases.json', phases);
const planting = read('data/planting.json'); let pl = 0;
Object.entries(PLANTING_ADD).forEach(([k,v]) => { if (!planting[k]) { planting[k] = v; pl++; } });
write('data/planting.json', planting);
const compat = read('data/compatibility.json'); let gr=0, ru=0, ro=0;
Object.entries(GROUPS_ADD).forEach(([fam,names]) => { compat.groups[fam]=compat.groups[fam]||[]; names.forEach(n=>{ if(!compat.groups[fam].includes(n)){ compat.groups[fam].push(n); gr++; } }); });
RULES_ADD.forEach(r => { if (!compat.rules.some(x => (x.crop_a===r.crop_a&&x.crop_b===r.crop_b)||(x.crop_a===r.crop_b&&x.crop_b===r.crop_a))) { compat.rules.push(r); ru++; } });
ROTATION_ADD.forEach(r => { if (!compat.rotation.some(x => x.previous===r.previous&&x.next===r.next)) { compat.rotation.push(r); ro++; } });
write('data/compatibility.json', compat);
console.log(`companions: plants +${added}, phases +${ph}, planting +${pl}, groups +${gr}, rules +${ru}, rotation +${ro}`);