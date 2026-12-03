// scripts/add-siderates-342.mjs — идемпотентное слияние сидератов в plants/planting/compatibility
// fix 342.1: plants.json — объект с ключом "plants" (как читает main.js); форма документа сохраняется при записи
import fs from 'node:fs';
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const write = (f, d) => fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n');

const plantsDoc = read('data/plants.json');
const plants = Array.isArray(plantsDoc) ? plantsDoc : (plantsDoc.plants || (plantsDoc.plants = []));   // разыменование обёртки
const planting = read('data/planting.json');
const compat = read('data/compatibility.json');

const SID = [
  { name:'горчица белая',    type:'сидерат', sowing_timing:'август, сентябрь',  harvest_timing:'', light_requirements:['full_sun','partial_shade'], family:'brassicaceae',
    ref:{ spacing_cm:15, norm_g_m2:4,  mow_days:45, winter_hardy:false } },
  { name:'фацелия',          type:'сидерат', sowing_timing:'август, сентябрь',  harvest_timing:'', light_requirements:['full_sun','partial_shade'], family:'hydrophyllaceae',
    ref:{ spacing_cm:12, norm_g_m2:3,  mow_days:50, winter_hardy:false } },
  { name:'редька масличная', type:'сидерат', sowing_timing:'август, сентябрь',  harvest_timing:'', light_requirements:['full_sun'],                 family:'brassicaceae',
    ref:{ spacing_cm:15, norm_g_m2:4,  mow_days:45, winter_hardy:false } },
  { name:'овёс',             type:'сидерат', sowing_timing:'сентябрь, октябрь', harvest_timing:'', light_requirements:['full_sun','partial_shade'], family:'poaceae',
    ref:{ spacing_cm:10, norm_g_m2:9,  mow_days:0,  winter_hardy:true  } },
  { name:'рожь озимая',      type:'сидерат', sowing_timing:'сентябрь, октябрь', harvest_timing:'', light_requirements:['full_sun'],                 family:'poaceae',
    ref:{ spacing_cm:10, norm_g_m2:10, mow_days:0,  winter_hardy:true  } },
  { name:'вика озимая',      type:'сидерат', sowing_timing:'сентябрь',          harvest_timing:'', light_requirements:['full_sun','partial_shade'], family:'fabaceae',
    ref:{ spacing_cm:12, norm_g_m2:6,  mow_days:0,  winter_hardy:true  } }
];

for (const s of SID){
  const i = plants.findIndex(p => (p.name||'').trim().toLowerCase() === s.name);
  const entry = { name:s.name, type:s.type, sowing_timing:s.sowing_timing, harvest_timing:s.harvest_timing, light_requirements:s.light_requirements };
  if (i >= 0) plants[i] = Object.assign(plants[i], entry); else plants.push(entry);
  planting[s.name] = Object.assign(planting[s.name] || {}, s.ref, { yield_per_plant_kg:0, first_fruit_year:0 });
  compat.families = compat.families || {};
  compat.families[s.name] = s.family;
}

write('data/plants.json', plantsDoc);   // форма документа сохраняется (объект с ключом plants или массив — как было)
write('data/planting.json', planting);
write('data/compatibility.json', compat);
console.log('siderates merged:', SID.length, '→ всего культур в plants.json:', plants.length);