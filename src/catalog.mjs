import { PRODUCERS } from './config.mjs';

const entries = [
    // Tool names and base productivity
    ['dull', 'Тупой советский нож', 'Dull Soviet knife', '1 ед. за действие', '1 unit per action'],
    ['sharp', 'Заточенный нож', 'Sharpened knife', '2 ед. за действие', '2 units per action'],
    ['peeler', 'Овощечистка', 'Peeler', '4 ед. за действие', '4 units per action'],
    ['pro', 'Профессиональная овощечистка', 'Pro peeler', '6 ед. за действие', '6 units per action'],
    ['electric', 'Электрический нож', 'Electric knife', '1 клубень за раз', '1 potato per action'],
    ['laser', 'Лазерная овощечистка', 'Laser peeler', '32 клубня за раз', '32 potatoes per action'],
    ['quantum', 'Квантовый нож', 'Quantum knife', '2 048 клубней за раз', '2,048 potatoes per action'],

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

    // Upgrades
    ['focus', 'Меткий рез', 'Steady hands', '+12 п. п. к шансу критической чистки', '+12 percentage points to critical chance'],
    ['teamwork', 'Вместе веселее', 'Many hands', '+1 к силе чистки за каждые 10 производителей', '+1 peeling power per 10 producers'],
    ['pantry', 'Погреб', 'Root cellar', '+8 ч офлайн-дохода', '+8 hours of offline production'],
    ['logistics', 'Картофельная магистраль', 'Potato express', 'Всё автопроизводство ×2', 'All automated production ×2'],

    // Permanent upgrades
    ['capital', 'Стартовый мешок', 'Starter sack', '+15 клубней в начале следующего цикла', '+15 potatoes at the start of each new cycle'],
    ['muscle', 'Мышечная память', 'Muscle memory', '+100% к базовой силе инструмента', '+100% base tool power'],
    ['efficiency', 'Семейный подряд', 'Family business', '+25% к автопроизводству', '+25% automated production'],
    ['freezer', 'Вечная мерзлота', 'Permafrost', '+4 ч офлайн-дохода', '+4 hours of offline production'],
    ['mutation', 'Селекция', 'Selective breeding', '+2 п. п. к шансу особой картофелины', '+2 percentage points to special potato chance'],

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
    ['oneStroke', 'Одной лентой', 'One long ribbon', 'Снять всю кожуру за один непрерывный свайп без мгновенной чистки.', 'Peel a whole potato in one continuous swipe without instant peeling.'],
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
for (const { id } of PRODUCERS) {
    catalog.ru[id + 'Boost'] = catalog.ru[id];
    catalog.en[id + 'Boost'] = catalog.en[id];
    catalog.ru[id + 'BoostDesc'] = 'Производительность каждой единицы ×2';
    catalog.en[id + 'BoostDesc'] = 'Production per unit ×2';
}
