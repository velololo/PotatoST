import { potatoes, UNIT } from './bignumber.mjs';

export const WORK = 8;
export const FIRST_SEED = 731;
export const HOUR = 3_600_000;
export const OFFLINE_HOURS = 8;
export const PRESTIGE_THRESHOLD = potatoes(1_500_000);
export const STARCH_BASE = 6n;
export const CRIT = { chance: 2, multiplier: 200 };
export const COMBO = { max: 50, start: 8, grace: 8_000, decay: 40_000, bonus: 20 };
export const SPECIAL = {
    chance: 5,
    variants: ['gold', 'heart', 'purple', 'giant', 'sprout', 'face', 'cosmic'],
    bonuses: ['bonus', 'production', 'manual'],
    duration: 22_000, bonus: 50, payoutClicks: 6,
};

export const LEGACY_TOOLS = ['dull', 'sharp', 'peeler', 'pro', 'electric', 'laser', 'quantum'];
export const TOOLS = [
    // Price, base work and the existing illustration used for this tier.
    ['dull',                  0,        1],
    ['sharp',                18,        2],
    ['paring',               90,        3, 'sharp'],
    ['peeler',              150,        4],
    ['pro',                 240,        6],
    ['electric',            370,        8],
    ['twin',                580,       16, 'electric'],
    ['turbo',             1_050,       32, 'electric'],
    ['drum',              2_150,       64, 'machine'],
    ['beam',              4_650,      128, 'laser'],
    ['laser',             9_500,      256],
    ['prism',            20_800,      512, 'laser'],
    ['pulse',            50_000,    1_024, 'laser'],
    ['ion',             140_000,    2_048, 'quantum'],
    ['plasma',          420_000,    4_096, 'quantum'],
    ['photon',        1_500_000,    8_192, 'quantum'],
    ['quantum',       5_400_000,   16_384],
    ['quasar',       35_000_000,   32_768, 'quantum'],
    ['warp',        260_000_000,   65_536, 'quantum'],
    ['nova',      2_000_000_000,  131_072, 'quantum'],
    ['horizon',  15_000_000_000,  262_144, 'quantum'],
].map(([id, cost, power, art = id]) => ({ id, cost: potatoes(cost), power, art }));

export const MILESTONES = [10, 25, 50, 100, 150, 200];
export const MILESTONE_PERCENT = 15;
export const GROWTH = { numerator: 59n, denominator: 50n };
export const PRODUCERS = [
    // Price, hundredths per second, gross cycle production to discover.
    ['granny',                   100,           23,                0],
    ['battalion',                780,          184,              400],
    ['machine',                5_500,        1_150,            3_000],
    ['workshop',              40_000,        7_200,           22_000],
    ['mill',                 300_000,       44_000,          160_000],
    ['plant',              2_400_000,      125_000,        1_200_000],
    ['orbit',             50_000_000,      475_000,       35_000_000],
    ['planet',           650_000_000,    1_600_000,      400_000_000],
    ['galaxy',         8_000_000_000,    5_800_000,    5_000_000_000],
    ['singularity',   120_000_000_000,   18_000_000,   85_000_000_000],
].map(([id, cost, hundredths, unlock]) => ({
    id, cost: potatoes(cost), rate: potatoes(hundredths) / 100n,
    growth: Number(GROWTH.numerator) / Number(GROWTH.denominator), unlock: potatoes(unlock),
}));

// A level adds its effect to the same pool. Only the price grows geometrically.
function upgrade(id, cost, effect, max, growth, art, extra = {}) {
    return { id, cost: potatoes(cost), effect, max, growth, art, ...extra };
}
export const UPGRADES = [
    upgrade('training', 55, 2, 8, 7, 'sharp'),
    upgrade('polish', 155, 30, 23, 3, 'peeler'),
    upgrade('focus', 220, 2, 8, 7, 'focus'),
    upgrade('tempo', 380, 5, 6, 12, 'muscle'),
    upgrade('edge', 540, 25, 8, 9, 'pro'),
    upgrade('batch', 2_000, 25, 16, 4, 'electric'),
    upgrade('selection', 900, 1, 6, 10, 'mutation'),
    upgrade('luck', 1_350, 10, 6, 12, 'coin'),
    upgrade('rush', 4_500, 3, 5, 15, 'laser'),
    upgrade('teamwork', 2_500, 1, 1, 1, 'teamwork', { every: 10 }),
    upgrade('pantry', 15_000, 8, 1, 1, 'pantry', { auto: true }),
    upgrade('logistics', 50_000, 25, 1, 1, 'logistics', { auto: true }),
    ...[1,2,3].map(n => upgrade('line'+n, 25_000 * 100 ** (n-1), 55, 1, 1, 'plant', { auto:true, tech:n })),
    ...PRODUCERS.map(({ id, cost }) => ({
        id: id + 'Boost', cost: cost * 4n, producer: id, effect: 40, max: 1, growth: 1, auto:true, art: id+'Boost',
    })),
];

// Effect per level, maximum level, initial starch cost and icon.
function branch(group, items) {
    return items.map(([id,effect,max,cost,art=id]) => ({ id, effect, max, cost:BigInt(cost), group, art }));
}
export const PERMANENT = [
    ...branch('industry', [
        ['efficiency', 35, 40, 1], ['discount', 2, 20, 2, 'capital'],
        ['milestones', 4, 25, 2, 'statistics'], ['network', 2, 20, 2, 'teamwork'],
        ['night', 4, 20, 1, 'pantry'], ['freezer', 2, 20, 1],
        ['blueprints', 1, 3, 6, 'plant'],
        ...PRODUCERS.map(p => [p.id+'Mastery', 12, 24, 1, p.id]),
    ]),
    ...branch('hands', [
        ['muscle', 8, 30, 1], ['precision', 1, 15, 2, 'focus'],
        ['keen', 12, 25, 2, 'sharp'], ['rhythm', 3, 20, 1, 'peeler'],
        ['crates', 8, 25, 2, 'machine'], ['mutation', 1, 12, 2],
        ['gilding', 6, 15, 2, 'coin'],
    ]),
    ...branch('start', [
        ['capital', 25, 20, 1], ['heirloom', 1, 7, 3, 'electric'],
        ['crew', 1, 10, 2, 'granny'], ['patents', 4, 15, 1, 'logistics'],
    ]),
    ...branch('yield', [
        ['extract', 3, 20, 2, 'prestige'], ['harvest', 2, 15, 3, 'potato'],
        ['record', 5, 15, 2, 'achievements'],
    ]),
];
export const STAGES = [
    ['kitchen', 0], ['basin', 35], ['sacks', 450], ['depot', 6_000],
    ['factory', 85_000], ['complex', 1_500_000], ['station', 2_000_000_000],
    ['world', 15_000_000_000], ['intergalactic', 100_000_000_000], ['beyond', 1_000_000_000_000],
].map(([id, unlock]) => ({ id, unlock: potatoes(unlock) }));
export const UPGRADE = Object.fromEntries([...UPGRADES, ...PERMANENT].map(item => [item.id, item]));
export const effect = (s,id) => UPGRADE[id].effect * (s.upgrades[id] ?? s.permanent[id]);
