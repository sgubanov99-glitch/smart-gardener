// scripts/add-refs-3321.mjs — одноразовая миграция справочников под регионализацию 3.32.1
import fs from 'node:fs';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const write = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n');
const norm = s => String(s || '').trim().toLowerCase();

/* регионы открытого грунта: культуры без поля regions = универсальные (все 5 регионов) */
const REGIONS_MAP = {
  'арбуз': ['south','central','ural','sib'],
  'дыня': ['south','central','ural'],
  'виноград': ['south','central','ural','sib']
};
const NEW_PLANTS = [
 { name:'Абрикос', type:'дерево', regions:['south','central'], sowing_timing:'посадка: апрель или сентябрь', harvest_timing:'июль–август', care:{ watering:'умеренный, не заливать корневую шейку', fertilizer:'весна — азот, осень — калий и фосфор', pruning:'санитарная и формирующая, избегать загущения', other:'защищённое от северных ветров место, укрытие молодых деревьев на зиму' }, diseases:['монилиоз','клястероспориоз','тля'], light_requirements:['full_sun'] },
 { name:'Персик', type:'дерево', regions:['south'], sowing_timing:'посадка: март–апрель или сентябрь (только юг)', harvest_timing:'июль–сентябрь', care:{ watering:'регулярно в засуху, за 2 недели до сбора прекратить', fertilizer:'калий и фосфор в плодоношении', pruning:'ежегодная формирующая «чашей», санитарная', other:'пристенная культура или юг; весенняя защита от курчавости' }, diseases:['курчавость листьев','монилиоз','мучнистая роса'], light_requirements:['full_sun'] },
 { name:'Кукуруза сладкая', type:'овощ', regions:['central','south','nw','ural'], sowing_timing:'май (почва 10–12 °C), второй срок — начало июня', harvest_timing:'июль–сентябрь (молочная спелость)', care:{ watering:'обильно в цветении и наливе зерна', fertilizer:'азот на старте, калий в цветении', pruning:null, other:'сажать блоком от 4 рядов для опыления; ранние сорта для СЗ/Урала' }, diseases:['пузырчатая головня','фузариоз','кукурузный мотылёк'], light_requirements:['full_sun'] },
 { name:'Батат', type:'овощ', regions:['south','central'], sowing_timing:'рассада-черенки с марта; высадка в грунт — конец мая–июнь', harvest_timing:'сентябрь–октябрь (строго до заморозков)', care:{ watering:'умеренно, за 2–3 недели до уборки прекратить', fertilizer:'калий, без избытка азота', pruning:'прищипка плетей при сильном разрастании', other:'тёплая грядка и мульча; не давать плетям укореняться в междоузлиях' }, diseases:['чёрная гниль','фузариоз','паутинный клещ'], light_requirements:['full_sun'] },
 { name:'Базилик', type:'зелень', regions:['south','central','nw'], sowing_timing:'рассада: апрель; в грунт/теплицу: конец мая–июнь', harvest_timing:'июль–сентябрь (срезка верхушек)', care:{ watering:'регулярно тёплой водой, без перелива', fertilizer:'умеренно каждые 3–4 недели', pruning:'прищипка верхушек для ветвления, удаление цветоносов', other:'теплолюбив, гибнет при 0 °C: юг — грунт, север — теплица/горшок' }, diseases:['чёрная ножка','фузариоз','серая гниль'], light_requirements:['full_sun'] },
 { name:'Подсолнух', type:'овощ', regions:['central','south','ural','sib'], sowing_timing:'май (почва прогреется до 8–10 °C)', harvest_timing:'сентябрь (тыльная сторона корзинки пожелтеет)', care:{ watering:'обильно в цветение и налив семян', fertilizer:'фосфорно-калийная в бутонизацию', pruning:null, other:'сажать с северной стороны грядок — высокий, даёт тень' }, diseases:['ложная мучнистая роса','белая гниль','подсолнечная огнёвка'], light_requirements:['full_sun'] },
 { name:'Актинидия', type:'кустарник', regions:['nw','central','ural','sib'], sowing_timing:'посадка: апрель–май или сентябрь', harvest_timing:'август–сентябрь (ягоды поспевают неодновременно)', care:{ watering:'регулярно, любит влажный воздух и мульчу', fertilizer:'весна — азот, лето — калий', pruning:'санитарная и формирующая на шпалере; не резать весной в сокодвижение', other:'шпалера обязательна; пара мужское+женское; для Сибири — сорта актинидии коломикта' }, diseases:['мучнистая роса','филлостиктоз','плодовая гниль'], light_requirements:['full_sun','partial_shade'] },
 { name:'Ревень', type:'овощ (многолетний)', regions:['central','nw','ural','sib','south'], sowing_timing:'посадка: апрель или сентябрь (делёнкой)', harvest_timing:'май–июль (черешки, до массового стрелкования)', care:{ watering:'умеренно, в засуху обильнее', fertilizer:'органика весной и после сборов', pruning:'удаление цветоносов', other:'снимать не более 1/3 черешков за раз; после июля накапливается щавелевая кислота' }, diseases:['серая гниль','рамуляриоз','аскохитоз'], light_requirements:['full_sun','partial_shade'] },
 { name:'Топинамбур', type:'овощ', regions:['sib','ural','central','nw'], sowing_timing:'апрель–май (клубни)', harvest_timing:'сентябрь–ноябрь (можно оставить в почве до весны)', care:{ watering:'в засуху умеренно', fertilizer:'минимум, калий осенью', pruning:null, other:'ограничивать распространение — агрессивен; сажать с севера (высокая тень)' }, diseases:['белая гниль','альтернариоз','мучнистая роса'], light_requirements:['full_sun'] },
 { name:'Дайкон', type:'овощ', regions:['central','sib','ural','south'], sowing_timing:'июль (основной срок), май (ранние сорта)', harvest_timing:'сентябрь–октябрь', care:{ watering:'регулярно, иначе корнеплоды грубеют', fertilizer:'без свежего навоза, калий в середине роста', pruning:null, other:'короткий день снижает стрелкование; глубокая рыхлая почва' }, diseases:['кила','ложная мучнистая роса','бактериоз'], light_requirements:['full_sun','partial_shade'] },
 { name:'Лук-порей', type:'овощ', regions:['nw','central','ural'], sowing_timing:'рассада: март; в грунт: май', harvest_timing:'сентябрь–октябрь (можно оставить под снег)', care:{ watering:'регулярно', fertilizer:'азот в первой половине сезона, калий во второй', pruning:null, other:'окучивание 2–3 раза за сезон для отбеленной ножки' }, diseases:['ржавчина','пероноспороз','шейковая гниль'], light_requirements:['full_sun'] },
 { name:'Инжир', type:'дерево', regions:['south'], sowing_timing:'посадка: апрель (саженец) или черенками в марте', harvest_timing:'август–сентябрь (первая волна), октябрь (вторая)', care:{ watering:'умеренно, после укоренения засухоустойчив', fertilizer:'калий и фосфор, минимум азота', pruning:'формировка кустом, омолаживающая', other:'только юг; укрывная культура: пригибание и укрытие на зиму' }, diseases:['церкоспориоз','серая гниль','инжирная огнёвка'], light_requirements:['full_sun'] }
];
const PHASES_NEW = {
 'абрикос':{ planting:{label:'Посадка саженца',duration_days:14,tasks:[{name:'Посадка саженца',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Весенний рост',duration_days:35,tasks:[{name:'Подкормка азотная',offset_days:0,category:'fertilizing',priority:'medium',frequency:'once_per_14_days'}]}, flowering:{label:'Цветение',duration_days:12,tasks:[{name:'Обработка от монилиоза',offset_days:2,category:'protection',priority:'medium',frequency:null}]}, fruiting:{label:'Плодоношение',duration_days:30,tasks:[{name:'Сбор урожая',offset_days:5,category:'harvest',priority:'high',frequency:'every_3_days'}]}, senescence:{label:'Подготовка к зиме',duration_days:30,tasks:[{name:'Санитарная обрезка и побелка',offset_days:0,category:'care',priority:'medium',frequency:null}]} },
 'персик':{ planting:{label:'Посадка саженца',duration_days:14,tasks:[{name:'Посадка саженца',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост побегов',duration_days:35,tasks:[{name:'Подкормка',offset_days:0,category:'fertilizing',priority:'medium',frequency:'once_per_14_days'}]}, flowering:{label:'Цветение',duration_days:12,tasks:[{name:'Обработка от курчавости',offset_days:2,category:'protection',priority:'high',frequency:null}]}, fruiting:{label:'Плодоношение',duration_days:30,tasks:[{name:'Сбор урожая',offset_days:5,category:'harvest',priority:'high',frequency:'every_2_days'}]}, senescence:{label:'Подготовка к зиме',duration_days:30,tasks:[{name:'Обрезка «чашей» и укрытие',offset_days:0,category:'care',priority:'medium',frequency:null}]} },
 'кукуруза сладкая':{ seed:{label:'Посев семян',duration_days:7,tasks:[{name:'Посев блоком в прогретую почву',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост',duration_days:40,tasks:[{name:'Полив и подкормка азотом',offset_days:0,category:'watering',priority:'medium',frequency:'every_7_days'}]}, flowering:{label:'Цветение (метёлка)',duration_days:15,tasks:[{name:'Подкормка калийная',offset_days:0,category:'fertilizing',priority:'high',frequency:'once_per_10_days'}]}, fruiting:{label:'Молочная спелость',duration_days:25,tasks:[{name:'Сбор початков',offset_days:5,category:'harvest',priority:'high',frequency:'every_3_days'}]}, senescence:{label:'Завершение сезона',duration_days:10,tasks:[{name:'Уборка стеблей',offset_days:0,category:'care',priority:'medium',frequency:null}]} },
 'батат':{ seedling:{label:'Укоренение черенков',duration_days:35,tasks:[{name:'Полив черенков',offset_days:0,category:'watering',priority:'medium',frequency:'every_3_days'}]}, planting:{label:'Высадка в грунт',duration_days:10,tasks:[{name:'Высадка после заморозков',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост плетей',duration_days:45,tasks:[{name:'Полив и прищипка плетей',offset_days:0,category:'watering',priority:'medium',frequency:'every_7_days'}]}, fruiting:{label:'Налив клубней',duration_days:40,tasks:[{name:'Прекратить полив за 2–3 недели',offset_days:15,category:'care',priority:'medium',frequency:null}]}, senescence:{label:'Уборка до заморозков',duration_days:10,tasks:[{name:'Выкопка и просушка клубней',offset_days:0,category:'harvest',priority:'high',frequency:null}]} },
 'базилик':{ seed:{label:'Посев на рассаду',duration_days:8,tasks:[{name:'Посев в тёплый рассадник',offset_days:0,category:'planting',priority:'high',frequency:null}]}, seedling:{label:'Рассада',duration_days:30,tasks:[{name:'Пикировка и подкормка',offset_days:10,category:'fertilizing',priority:'medium',frequency:'once_per_14_days'}]}, planting:{label:'Высадка после заморозков',duration_days:10,tasks:[{name:'Высадка в грунт/теплицу',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост зелени',duration_days:40,tasks:[{name:'Прищипка верхушек и срезка',offset_days:5,category:'harvest',priority:'medium',frequency:'every_7_days'}]}, flowering:{label:'Цветение',duration_days:20,tasks:[{name:'Удаление цветоносов, срезка на специи',offset_days:0,category:'care',priority:'medium',frequency:'every_5_days'}]}, senescence:{label:'Завершение сезона',duration_days:10,tasks:[{name:'Уборка растений до холодов',offset_days:0,category:'harvest',priority:'medium',frequency:null}]} },
 'подсолнух':{ seed:{label:'Посев семян',duration_days:8,tasks:[{name:'Посев в прогретую почву',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост',duration_days:40,tasks:[{name:'Полив и прополка',offset_days:0,category:'watering',priority:'medium',frequency:'every_7_days'}]}, flowering:{label:'Цветение',duration_days:25,tasks:[{name:'Подкормка калийная',offset_days:0,category:'fertilizing',priority:'medium',frequency:'once_per_14_days'}]}, fruiting:{label:'Налив семян',duration_days:35,tasks:[{name:'Срезка корзинок',offset_days:20,category:'harvest',priority:'medium',frequency:null}]}, senescence:{label:'Завершение сезона',duration_days:10,tasks:[{name:'Уборка растительных остатков',offset_days:0,category:'care',priority:'medium',frequency:null}]} },
 'актинидия':{ planting:{label:'Посадка на шпалеру',duration_days:14,tasks:[{name:'Посадка пары (мужское+женское)',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост побегов',duration_days:40,tasks:[{name:'Полив и мульчирование',offset_days:0,category:'watering',priority:'medium',frequency:'every_7_days'}]}, flowering:{label:'Цветение',duration_days:12,tasks:[{name:'Контроль опыления',offset_days:2,category:'care',priority:'medium',frequency:null}]}, fruiting:{label:'Плодоношение',duration_days:30,tasks:[{name:'Сбор ягод',offset_days:5,category:'harvest',priority:'medium',frequency:'every_3_days'}]}, senescence:{label:'Подготовка к зиме',duration_days:30,tasks:[{name:'Санитарная обрезка после сокодвижения',offset_days:0,category:'care',priority:'medium',frequency:null}]} },
 'ревень':{ planting:{label:'Посадка делёнкой',duration_days:14,tasks:[{name:'Посадка корневища',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост розетки',duration_days:30,tasks:[{name:'Подкормка органикой',offset_days:0,category:'fertilizing',priority:'medium',frequency:'once_per_14_days'}]}, fruiting:{label:'Сбор черешков',duration_days:45,tasks:[{name:'Сбор черешков (не более 1/3 куста)',offset_days:0,category:'harvest',priority:'medium',frequency:'every_7_days'}]}, senescence:{label:'Покой',duration_days:30,tasks:[{name:'Удаление цветоносов',offset_days:0,category:'care',priority:'medium',frequency:null}]} },
 'топинамбур':{ planting:{label:'Посадка клубней',duration_days:14,tasks:[{name:'Посадка клубней',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост и окучивание',duration_days:60,tasks:[{name:'Окучивание',offset_days:10,category:'care',priority:'medium',frequency:'once_per_14_days'}]}, flowering:{label:'Цветение',duration_days:30,tasks:[{name:'Полив в засуху',offset_days:0,category:'watering',priority:'low',frequency:'every_10_days'}]}, fruiting:{label:'Налив клубней',duration_days:30,tasks:[{name:'Калийная подкормка',offset_days:0,category:'fertilizing',priority:'medium',frequency:null}]}, senescence:{label:'Уборка',duration_days:20,tasks:[{name:'Выкопка клубней (или оставить до весны)',offset_days:0,category:'harvest',priority:'medium',frequency:null}]} },
 'дайкон':{ seed:{label:'Посев семян',duration_days:5,tasks:[{name:'Посев в рыхлую почву',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост',duration_days:30,tasks:[{name:'Полив и прореживание',offset_days:5,category:'watering',priority:'medium',frequency:'every_5_days'}]}, fruiting:{label:'Налив корнеплода',duration_days:25,tasks:[{name:'Полив без пересушивания',offset_days:0,category:'watering',priority:'medium',frequency:'every_5_days'}]}, senescence:{label:'Уборка до заморозков',duration_days:10,tasks:[{name:'Выкопка и закладка на хранение',offset_days:0,category:'harvest',priority:'high',frequency:null}]} },
 'лук-порей':{ seedling:{label:'Рассада',duration_days:40,tasks:[{name:'Полив и подкормка рассады',offset_days:10,category:'fertilizing',priority:'medium',frequency:'once_per_14_days'}]}, planting:{label:'Высадка в грунт',duration_days:10,tasks:[{name:'Высадка с подрезкой корней и листьев',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост',duration_days:60,tasks:[{name:'Полив',offset_days:0,category:'watering',priority:'medium',frequency:'every_7_days'}]}, fruiting:{label:'Отбеливание ножки',duration_days:30,tasks:[{name:'Окучивание',offset_days:0,category:'care',priority:'medium',frequency:'once_per_10_days'}]}, senescence:{label:'Уборка',duration_days:15,tasks:[{name:'Уборка (часть можно оставить под снег)',offset_days:0,category:'harvest',priority:'medium',frequency:null}]} },
 'инжир':{ planting:{label:'Посадка саженца',duration_days:14,tasks:[{name:'Посадка в защищённое место',offset_days:0,category:'planting',priority:'high',frequency:null}]}, vegetative:{label:'Рост побегов',duration_days:35,tasks:[{name:'Полив и подкормка',offset_days:0,category:'fertilizing',priority:'medium',frequency:'once_per_14_days'}]}, flowering:{label:'Цветение (сиконии)',duration_days:15,tasks:[{name:'Контроль влажности, проветривание',offset_days:0,category:'care',priority:'medium',frequency:'every_7_days'}]}, fruiting:{label:'Две волны плодоношения',duration_days:40,tasks:[{name:'Сбор спелых соплодий',offset_days:5,category:'harvest',priority:'high',frequency:'every_3_days'}]}, senescence:{label:'Укрытие на зиму',duration_days:30,tasks:[{name:'Пригибание и укрытие',offset_days:0,category:'care',priority:'high',frequency:null}]} }
};
const PLANTING_NEW = {
 'абрикос':{spacing_cm:300,row_spacing_cm:400,yield_per_plant_kg:25,first_fruit_year:3,note:'Плодоносит с 3–4 года'},
 'персик':{spacing_cm:300,row_spacing_cm:400,yield_per_plant_kg:20,first_fruit_year:2,note:'Плодоносит с 2–3 года, недолговечен'},
 'кукуруза сладкая':{spacing_cm:30,row_spacing_cm:60,yield_per_plant_kg:0.25,note:'Блок от 4 рядов для опыления'},
 'батат':{spacing_cm:30,row_spacing_cm:70,yield_per_plant_kg:1.5,note:'3–5 клубней с куста при тёплой грядке'},
 'базилик':{spacing_cm:20,row_spacing_cm:30,yield_per_plant_kg:0.3,note:'Срезка верхушек продлевает сезон зелени'},
 'подсолнух':{spacing_cm:45,row_spacing_cm:70,yield_per_plant_kg:0.1,note:'Корзинка ≈100 г семян; сажать с северной стороны'},
 'актинидия':{spacing_cm:150,row_spacing_cm:200,yield_per_plant_kg:3,first_fruit_year:3,note:'Шпалера; мужское растение на 5–7 женских'},
 'ревень':{spacing_cm:70,row_spacing_cm:100,yield_per_plant_kg:1.2,first_fruit_year:2,note:'Продуктивен 3–5 лет на одном месте'},
 'топинамбур':{spacing_cm:40,row_spacing_cm:70,yield_per_plant_kg:2,note:'Клубни зимуют в почве; ограничивать распространение'},
 'дайкон':{spacing_cm:25,row_spacing_cm:40,yield_per_plant_kg:0.8,note:'Корнеплод 0.5–1.5 кг при глубокой рыхлой почве'},
 'лук-порей':{spacing_cm:15,row_spacing_cm:30,yield_per_plant_kg:0.2,note:'Отбеленная ножка формируется окучиванием'},
 'инжир':{spacing_cm:250,row_spacing_cm:300,yield_per_plant_kg:15,first_fruit_year:2,note:'Укрывная культура; две волны урожая'}
};
const GROUPS_ADD = { 'злаки':['кукуруза сладкая'], 'вьюнковые':['батат'], 'яснотковые':['базилик'], 'астровые':['подсолнух','топинамбур'], 'актинидиевые':['актинидия'], 'гречишные':['ревень'], 'тутовые':['инжир'], 'розоцветные':['абрикос','персик'], 'крестоцветные':['дайкон'], 'луковые':['лук-порей'] };
const RULES_ADD = [
 { crop_a:'подсолнух', crop_b:'картофель', relation:'bad', reason:'аллелопатия: подсолнух угнетает картофель' },
 { crop_a:'подсолнух', crop_b:'фасоль', relation:'bad', reason:'подсолнух угнетает бобовые' },
 { crop_a:'подсолнух', crop_b:'огурец', relation:'good', reason:'кулиса из подсолнуха защищает от ветра и суховеев' },
 { crop_a:'кукуруза сладкая', crop_b:'фасоль', relation:'good', reason:'опора для вьющихся и азот от бобовых' },
 { crop_a:'кукуруза сладкая', crop_b:'свёкла', relation:'bad', reason:'кукуруза угнетает рост свёклы' },
 { crop_a:'батат', crop_b:'картофель', relation:'bad', reason:'общие вредители и гнили клубней' },
 { crop_a:'базилик', crop_b:'томат', relation:'good', reason:'отпугивает тлю и белокрылку' },
 { crop_a:'дайкон', crop_b:'капуста', relation:'bad', reason:'общие вредители крестоцветных' },
 { crop_a:'лук-порей', crop_b:'морковь', relation:'good', reason:'взаимно отпугивают мух' },
 { crop_a:'абрикос', crop_b:'персик', relation:'bad', reason:'общие болезни (монилиоз, курчавость) — не сажать рядом' }
];
const ROTATION_ADD = [
 { previous:'кукуруза сладкая', next:'бобовые', recommendation:'хорошо' },
 { previous:'кукуруза сладкая', next:'кукуруза сладкая', recommendation:'плохо', reason:'утомление почвы и мотылёк' },
 { previous:'подсолнух', next:'паслёновые', recommendation:'плохо', reason:'общий патоген — склеротиния' },
 { previous:'батат', next:'батат', recommendation:'плохо', reason:'нематода и гнили клубней' },
 { previous:'батат', next:'бобовые', recommendation:'хорошо' },
 { previous:'базилик', next:'томат', recommendation:'хорошо', reason:'эфирные масла оздоравливают почву' },
 { previous:'дайкон', next:'капуста', recommendation:'плохо', reason:'крестоцветные после крестоцветных' },
 { previous:'дайкон', next:'томат', recommendation:'хорошо' },
 { previous:'лук-порей', next:'морковь', recommendation:'хорошо' },
 { previous:'лук-порей', next:'лук', recommendation:'плохо', reason:'луковые после луковых' }
];

/* ---------- слияние ---------- */
const plants = read('data/plants.json');
const have = new Set(plants.plants.map(p => norm(p.name)));
let added = 0, tagged = 0;
NEW_PLANTS.forEach(e => { e.region = e.region || 'Подмосковье'; if (!have.has(norm(e.name))) { plants.plants.push(e); have.add(norm(e.name)); added++; } });
Object.entries(REGIONS_MAP).forEach(([name, regs]) => { const it = plants.plants.find(p => norm(p.name) === norm(name)); if (it) { it.regions = regs; tagged++; } });
plants.plants.forEach(p => { if (p.regions && !p.region) p.region = 'Подмосковье'; });
write('data/plants.json', plants);

const phases = read('data/phases.json');
let ph = 0;
Object.entries(PHASES_NEW).forEach(([k, v]) => { if (!phases[k]) { phases[k] = v; ph++; } });
const GREENS = new Set(['укроп','петрушка','руккола','салат','шпинат','щавель','кинза','базилик']);
let sen = 0;
Object.entries(phases).forEach(([culture, body]) => {
  if (!body.senescence) { body.senescence = { label:'Завершение сезона', duration_days:10, tasks:[{ name: GREENS.has(norm(culture)) ? 'Финальная срезка и уборка грядки' : 'Уборка растений и очистка грядки', offset_days:0, category:'care', priority:'medium', frequency:null }] }; sen++; }
});
write('data/phases.json', phases);

const planting = read('data/planting.json');
let pl = 0;
Object.entries(PLANTING_NEW).forEach(([k, v]) => { if (!planting[k]) { planting[k] = v; pl++; } });
write('data/planting.json', planting);

const compat = read('data/compatibility.json');
let gr = 0, ru = 0, ro = 0;
Object.entries(GROUPS_ADD).forEach(([fam, names]) => {
  compat.groups[fam] = compat.groups[fam] || [];
  names.forEach(n => { if (!compat.groups[fam].includes(n)) { compat.groups[fam].push(n); gr++; } });
});
RULES_ADD.forEach(r => { if (!compat.rules.some(x => (x.crop_a === r.crop_a && x.crop_b === r.crop_b) || (x.crop_a === r.crop_b && x.crop_b === r.crop_a))) { compat.rules.push(r); ru++; } });
ROTATION_ADD.forEach(r => { if (!compat.rotation.some(x => x.previous === r.previous && x.next === r.next)) { compat.rotation.push(r); ro++; } });
write('data/compatibility.json', compat);
console.log(`plants +${added}, regions-тегов ${tagged}, phases +${ph}, senescence дозаполнена ${sen}, planting +${pl}, groups +${gr}, rules +${ru}, rotation +${ro}`);