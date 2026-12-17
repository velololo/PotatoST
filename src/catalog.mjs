import { SERIES } from './achievements.mjs';
import { PRODUCERS, TOOLS, WORK } from './config.mjs';

const entries = [
    ['dull', 'Тупой советский нож', 'Dull Soviet knife'],
    ['sharp', 'Заточенный нож', 'Sharpened knife'],
    ['paring', 'Нож для глазков', 'Paring knife'],
    ['peeler', 'Овощечистка', 'Peeler'],
    ['pro', 'Профессиональная овощечистка', 'Pro peeler'],
    ['electric', 'Электрический нож', 'Electric knife'],
    ['twin', 'Двойное лезвие', 'Twin blade'],
    ['turbo', 'Турбонож', 'Turbo knife'],
    ['drum', 'Роторная чистилка', 'Rotary peeler'],
    ['beam', 'Световой резак', 'Light cutter'],
    ['laser', 'Лазерная овощечистка', 'Laser peeler'],
    ['prism', 'Призматический резак', 'Prism cutter'],
    ['pulse', 'Импульсный нож', 'Pulse knife'],
    ['ion', 'Ионный скальпель', 'Ion scalpel'],
    ['plasma', 'Плазменный нож', 'Plasma knife'],
    ['photon', 'Фотонная овощечистка', 'Photon peeler'],
    ['quantum', 'Квантовый нож', 'Quantum knife'],
    ['quasar', 'Квазарный резак', 'Quasar cutter'],
    ['warp', 'Варп-лезвие', 'Warp blade'],
    ['nova', 'Нож сверхновой', 'Supernova knife'],
    ['horizon', 'Лезвие горизонта событий', 'Event horizon blade'],

    // Producers
    ['granny', 'Бабушка', 'Grandma', 'Заодно накормит весь подъезд.', 'Feeds the whole block on the side.'],
    ['battalion', 'Батальон бабушек', 'Grandma battalion', 'Первый взвод уже ставит чайник.', 'First platoon has the kettle on.'],
    ['machine', 'Электрическая картофелечистка', 'Electric potato peeler', 'Работает даже без чая.', 'Works without a tea break.'],
    ['workshop', 'Картофельный цех', 'Potato workshop', 'Сдаёт смену без единого глазка.', 'No eye left behind.'],
    ['mill', 'Картофельный комбинат', 'Potato mill', 'Здесь кожуру вывозят вагонами.', 'Sends out trainloads of peels.'],
    ['plant', 'Автономный картофельный завод', 'Autonomous potato plant', 'Сам заказывает себе запчасти.', 'Orders its own spare parts.'],
    ['orbit', 'Орбитальный очиститель', 'Orbital peeler', 'Кожура сгорает в атмосфере.', 'The peels burn up on reentry.'],
    ['planet', 'Планетарная картофелеферма', 'Planetary potato farm', 'Урожай видно с соседней планеты.', 'Visible from the next planet.'],
    ['galaxy', 'Межгалактический комбинат', 'Intergalactic mill', 'Отгружает пюре световыми годами.', 'Ships mash by the light-year.'],
    ['singularity', 'Картофельный сингулятор', 'Potato singularity', 'За горизонтом событий кожуры нет.', 'No skin beyond the event horizon.'],

    // The UI appends current and next values from the same config as the engine.
    ['training','Набить руку','Knife skills','Добавка к силе инструмента','Extra base tool power'],
    ['polish','Зеркальная заточка','Mirror finish','Сила клика, %','Click power, %'],
    ['focus','Меткий рез','Steady hands','Шанс крита, п. п.','Critical chance, percentage points'],
    ['tempo','Кухонный ритм','Kitchen beat','Максимальный бонус комбо, п. п.','Maximum combo bonus, percentage points'],
    ['edge','По лезвию','On the edge','К множителю крита, п. п.','Extra critical damage, percentage points'],
    ['batch','Оптовая чистка','Bulk peeling','Сила пакетной чистки, %','Batch power, %'],
    ['selection','Сортовое разнообразие','Variety pack','Шанс особого клубня, п. п.','Special potato chance, percentage points'],
    ['luck','Позолота','Gold leaf','Сила золотого бонуса, п. п.','Golden bonus, percentage points'],
    ['rush','Второе дыхание','Second wind','К длительности золотого усиления, с','Extra golden boost duration, seconds'],
    ['teamwork','Вместе веселее','Many hands','Сила клика за 10 производителей, %','Click power per 10 producers, %'],
    ['pantry','Погреб','Root cellar','Дополнительные часы офлайн','Extra offline hours'],
    ['logistics','Картофельная магистраль','Potato express','Выпуск всех производителей, %','All producer output, %'],
    ['line1','Конвейер','Conveyor belt','Выпуск всех производителей, %','All producer output, %'],
    ['line2','Оптическая сортировка','Optical sorting','Выпуск всех производителей, %','All producer output, %'],
    ['line3','Нейроцех','Neural workshop','Выпуск всех производителей, %','All producer output, %'],

    ['efficiency','Семейный подряд','Family business','Бонус к автоматизации, %','Global automation bonus, %'],
    ['discount','Оптовый договор','Bulk contract','Скидка на производителей, %','Producer discount, %'],
    ['milestones','План перевыполнен','Over quota','Дополнительно за каждый рубеж, %','Extra output per milestone, %'],
    ['network','Кооперация','Cooperative','Бонус за каждый другой тип производителя, %','Output per other producer type owned, %'],
    ['night','Ночная смена','Night shift','Выпуск за время отсутствия, %','Offline output bonus, %'],
    ['freezer','Вечная мерзлота','Permafrost','Дополнительные часы офлайн','Extra offline hours'],
    ['blueprints','Чертежи автоматизации','Factory plans','Открыто технологий во вкладке улучшений','Technologies unlocked in Upgrades'],
    ['muscle','Мышечная память','Muscle memory','Бонус к ручной чистке, %','Total manual production bonus, %'],
    ['precision','Глазомер','Eagle eye','Шанс крита, п. п.','Critical chance, percentage points'],
    ['keen','Алмазная кромка','Diamond edge','К множителю крита, п. п.','Extra critical damage, percentage points'],
    ['rhythm','Метроном','Metronome','Максимальный бонус комбо, п. п.','Maximum combo bonus, percentage points'],
    ['crates','Ящиками','By the crate','Сила пакетной чистки, %','Batch power, %'],
    ['mutation','Селекция','Selective breeding','Шанс особого клубня, п. п.','Special potato chance, percentage points'],
    ['gilding','Золотой фонд','Gold reserve','Сила золотого бонуса, п. п.','Golden bonus, percentage points'],
    ['capital','Стартовый мешок','Starter sack','Картофель в начале следующего цикла','Starting potatoes next cycle'],
    ['heirloom','Фамильный нож','Family heirloom','Инструмент в начале следующего цикла','Starting tool next cycle'],
    ['crew','Группа поддержки','Support crew','Бабушки в начале следующего цикла','Grandmas at the start of the next cycle'],
    ['patents','Лицензия на картошку','Potato license','Снижение порога открытия производителей, %','Lower producer unlock thresholds, %'],
    ['extract','Двойной отжим','Double press','Бонус к награде за престиж, %','Prestige reward bonus, %'],
    ['harvest','Урожайный год','Bumper crop','Крахмал за каждый пройденный этап, %','Starch bonus per stage advanced, %'],
    ['record','Выше грядки','Raising the bar','Крахмал за новый рекорд цикла, %','Starch bonus for a new cycle record, %'],

    // Stages
    ['kitchen', 'Домашняя кухня', 'Home kitchen'],
    ['basin', 'Тазик картошки', 'A basin of potatoes'],
    ['sacks', 'Мешки картофеля', 'Sacks of potatoes'],
    ['depot', 'Овощебаза', 'Produce depot'],
    ['factory', 'Промышленный цех', 'Factory floor'],
    ['complex', 'Картофельный комбинат', 'Potato mill'],
    ['station', 'Орбитальная станция', 'Orbital station'],
    ['world', 'Картофельная планета', 'Potato planet'],
    ['intergalactic', 'Межгалактическое производство', 'Intergalactic production'],
    ['beyond', 'Картофельная сингулярность', 'Potato singularity'],

    // Achievements
    ['first', 'Первый клубень', 'First spud', 'Очистить одну картофелину.', 'Peel your first potato.'],
    ['approval', 'Бабушка одобряет', 'Grandma approves', 'Очистить 100 клубней вручную.', 'Peel 100 potatoes by hand.'],
    ['delegate', 'Делегирование', 'Delegation', 'Позвать первую бабушку.', 'Recruit your first grandma.'],
    ['capitalism', 'Картофельный капитализм', 'Potato capitalism', 'Очистить миллион клубней за цикл.', 'Produce a million potatoes in one cycle.'],
    ['professional', 'Картошка — это профессия', 'Professional peeler', 'Очистить 10 000 клубней вручную.', 'Peel 10,000 potatoes by hand.'],
    ['belarus', 'Беларусь смотрит с уважением', 'Belarus salutes you', 'Добраться до промышленного цеха.', 'Reach the factory floor.'],
    ['nasa', 'Картофельная программа NASA', 'NASA potato program', 'Запустить орбитальный очиститель.', 'Launch an orbital peeler.'],
    ['rebirth', 'Крахмальный ренессанс', 'Starch renaissance', 'Впервые начать новый цикл.', 'Start your second cycle.'],
    ['roleplay', 'Это вообще-то приложение для ролевых игр', 'This was supposed to be a roleplay app', 'Достичь картофельной сингулярности.', 'Reach the potato singularity.'],
    ['goldRush', 'Дороже золота', 'Worth its weight', 'Очистить золотую картофелину.', 'Peel a golden potato.'],
    ['lucky', 'Ловкость рук', 'Sleight of hand', 'Выполнить критическую чистку.', 'Land a critical peel.'],
    ['collector', 'Семейный праздник', 'Family reunion', 'Собрать 100 бабушек за один цикл.', 'Recruit 100 grandmas in one cycle.'],
    ['oneStroke', 'Одной лентой', 'One long ribbon', 'Довести комбо до максимума.', 'Build a full combo.'],
];

export const catalog = { ru: {}, en: {} };
for (const [id, ru, en, ruDesc, enDesc] of entries) {
    catalog.ru[id] = ru;
    catalog.en[id] = en;
    if (ruDesc) {
        catalog.ru[id + 'Desc'] = ruDesc;
        catalog.en[id + 'Desc'] = enDesc;
    }
}
for (const {id,power} of TOOLS) {
    const n = power >= WORK ? power / WORK : power;
    catalog.ru[id+'Desc'] = n.toLocaleString('ru')+(power >= WORK ? ' за клик' : ' ед. за действие');
    catalog.en[id+'Desc'] = n.toLocaleString('en')+(power >= WORK ? ' per click' : ' units per action');
}
for (const { id } of PRODUCERS) {
    for (const suffix of ['Boost','Mastery']) {
        catalog.ru[id + suffix] = catalog.ru[id];
        catalog.en[id + suffix] = catalog.en[id];
        catalog.ru[id + suffix + 'Desc'] = 'Добавка к выпуску каждой единицы, %';
        catalog.en[id + suffix + 'Desc'] = 'Output bonus per unit, %';
    }
}

// One title per milestone. Goal numbers are shared with the predicates.
const titles = {
    clicks:['Нажатий','Clicks','Размяли палец|Мышка просит отпуск|Барабанная дробь|Палец судьбы','Warmed up|Mouse needs a break|Drum roll|Finger of destiny'],
    manual:['Очищено вручную','Peeled by hand','Золотые руки|Личная овощебаза|Ручная работа в космосе','Golden hands|Personal potato depot|Handmade in space'],
    crits:['Критических чисток','Critical peels','Без промаха|В яблочко. Ой, в глазок|Режет сам воздух','Bullseye|Right in the eye|Cuts through air'],
    specials:['Особых клубней','Special potatoes','Картофельная редкость|Ботанический сад|Клубни из мультивселенной','Rare find|Botanical garden|Multiverse collection'],
    golds:['Золотых клубней','Golden potatoes','Клад в мундире|Картофельная лихорадка|Форт Клубнокс','Buried treasure|Gold fever|Fort Spud'],
    staff:['Производителей за цикл','Producers in a cycle','Бригада|Обед в три смены|Перепись картонаселения','The crew|Three lunch shifts|Potato census'],
    lifetime:['Всего очищено','Lifetime production','Пюре до горизонта|Планетарный гарнир|Вселенский суп','Endless mash|Planetary side dish|Universal soup'],
    resets:['Престижей','Prestiges','Опять сначала|День сурка в мундире|Вечный круговорот','Here we go again|Groundspud day|The eternal peel'],
    earned:['Получено крахмала','Starch earned','На кисель хватит|Белое золото|Крахмальный магнат','Pudding for two|White gold|Starch tycoon'],
    spent:['Потрачено крахмала','Starch spent','Первая смета|Инвестор года|Биржа клубней','Budget approved|Investor of the year|Spud exchange'],
    levels:['Постоянных уровней','Permanent levels','Есть корни|Родовое дерево|Вековой дуб','Putting down roots|Family tree|Old oak'],
    speed:['Автоматически в секунду','Automated per second','Можно отойти за чаем|Нож на пенсии|Бабушка управляет галактикой','Time for tea|Retired knife|Grandma runs the galaxy'],
};
for (const [key,,,goals] of SERIES) {
    const words = titles[key];
    for (const [i,lang] of ['ru','en'].entries()) {
        const names = words[2+i].split('|');
        goals.forEach((value,j)=>{
            const id = key+'Medal'+j;
            catalog[lang][id] = names[j];
            catalog[lang][id+'Desc'] = words[i]+' · '+value.toLocaleString(lang);
        });
    }
}
