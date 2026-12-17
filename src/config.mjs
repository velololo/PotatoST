import { potatoes, UNIT } from './bignumber.mjs';

export const WORK = 8;
export const SWIPE = { overlap: 1.09, completion: 0.995 };
export const FIRST_SEED = 731;
export const HOUR = 3_600_000;
export const OFFLINE_HOURS = 8;
export const PRESTIGE_THRESHOLD = potatoes(1_000_000_000);
export const CRIT = { chance: 0.02, multiplier: 2 };
export const SPECIAL = {
    chance: 0.06,
    variants: ['gold', 'heart', 'purple', 'giant', 'sprout', 'face', 'cosmic'],
    bonuses: ['bonus', 'production', 'manual'],
    duration: 60_000,
    multiplier: 3,
    payout: 15,
    secondsOfProduction: 10,
};

export const TOOLS = [
    ['dull',             0,      1],
    ['sharp',           10,      2],
    ['peeler',          50,      4],
    ['pro',            250,      6],
    ['electric',     1_500,      8],
    ['laser',       50_000,    256],
    ['quantum',  5_000_000, 16_384],
].map(([id, cost, power]) => ({ id, cost: potatoes(cost), power }));

export const MILESTONES = [10, 25, 50, 100];
export const MILESTONE_FACTOR = 2n;
export const GROWTH = { numerator: 23n, denominator: 20n };

export const PRODUCERS = [
    // Price, potatoes per 10 s and the cumulative threshold for discovery.
    ['granny',                 15,           2,           0],
    ['battalion',             100,          15,          15],
    ['machine',               500,          80,         100],
    ['workshop',            3_000,         450,         500],
    ['mill',               20_000,       2_500,       3_000],
    ['plant',             150_000,      18_000,      20_000],
    ['orbit',           1_200_000,     120_000,     150_000],
    ['planet',         10_000_000,   1_000_000,   1_200_000],
    ['galaxy',        100_000_000,   9_000_000,  10_000_000],
    ['singularity', 1_000_000_000, 100_000_000, 100_000_000],
].map(([id, cost, perTen, unlock]) => ({
    id, cost: potatoes(cost), rate: potatoes(perTen) / 10n,
    growth: Number(GROWTH.numerator) / Number(GROWTH.denominator),
    unlock: potatoes(unlock),
}));

export const UPGRADES = [
    { id: 'focus', cost: potatoes(30), chance: 0.12 },
    { id: 'teamwork', cost: potatoes(900), group: 10 },
    { id: 'pantry', cost: potatoes(5_000), hours: 8 },
    { id: 'logistics', cost: potatoes(25_000), factor: 2n },
    ...PRODUCERS.map(({ id, cost }) => ({
        id: id + 'Boost', cost: cost * 6n, producer: id, factor: 2n,
    })),
];

export const PERMANENT = [
    { id: 'capital', cost: 1n, max: 10, start: 15n * UNIT },
    { id: 'muscle', cost: 1n, max: 10, extra: 1 },
    { id: 'efficiency', cost: 1n, max: 10, percent: 25n },
    { id: 'freezer', cost: 1n, max: 8, hours: 4 },
    { id: 'mutation', cost: 1n, max: 5, chance: 0.02 },
];

export const STAGES = [
    ['kitchen', 0], ['basin', 15], ['sacks', 100], ['depot', 500],
    ['factory', 3_000], ['complex', 20_000], ['station', 1_200_000],
    ['world', 10_000_000], ['intergalactic', 100_000_000], ['beyond', 1_000_000_000],
].map(([id, unlock]) => ({ id, unlock: potatoes(unlock) }));

export const UPGRADE = Object.fromEntries([...UPGRADES, ...PERMANENT].map(item => [item.id, item]));
