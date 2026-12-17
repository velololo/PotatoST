import { MAX_DIGITS } from './bignumber.mjs';
import { TOOLS, PRODUCERS, PERMANENT, UPGRADES, UPGRADE, SPECIAL } from './config.mjs';
import { ACHIEVEMENTS } from './achievements.mjs';
import { validPotato } from './peeling.mjs';
import { validateSettings } from './settings.mjs';

export const VERSION = 2;
const amounts = ['balance', 'cycle', 'lifetime', 'manual', 'auto', 'starch'];
const counters = ['resets', 'golds', 'crits'];
const MAX_TIME = 8_640_000_000_000_000;

function check(ok) {
    if (!ok) throw new TypeError('Invalid PotatoST save');
}

function integer(n, max = Number.MAX_SAFE_INTEGER) {
    check(Number.isSafeInteger(n) && n >= 0 && n <= max);
    return n;
}

function record(obj) {
    check(obj && typeof obj === 'object' && !Array.isArray(obj));
}

function levels(obj, items) {
    record(obj);
    check(Object.keys(obj).length === items.length);
    // Guard the price table against pathological import sizes. 10,000 units
    // already cost more than 600 decimal digits with the configured growth.
    return Object.fromEntries(items.map(({ id, max }) => [id, integer(obj[id], max ?? 10_000)]));
}

function ids(list, items) {
    check(Array.isArray(list) && list.length <= items.length);
    check(list.every(id => items.some(item => item.id === id)) && list.length === new Set(list).size);
    return list;
}

function migrate(raw) {
    if (integer(raw.version) > VERSION) {
        throw Object.assign(new Error('Newer PotatoST save'), { code: 'future' });
    }
    // v1 predates golden effects and the fractional millisecond remainder.
    if (raw.version === 1) {
        raw.boosts ??= { manual: 0, production: 0 };
        raw.crits ??= 0;
        raw.golds ??= 0;
        raw.remainder ??= 0;
        raw.version = 2;
    }
    check(raw.version === VERSION);
    return raw;
}

export function encode(state) {
    return JSON.stringify(state, (_, value) => typeof value === 'bigint' ? value.toString() : value);
}

export function decode(text) {
    check(typeof text === 'string' && text.length <= 8_000_000);
    const parsed = JSON.parse(text);
    record(parsed);
    const raw = migrate(parsed);
    const state = { version: VERSION, at: integer(raw.at, MAX_TIME) };
    for (const key of amounts) {
        const value = raw[key];
        check(typeof value === 'string' && value.length <= MAX_DIGITS && /^(0|[1-9]\d*)$/.test(value));
        state[key] = BigInt(value);
    }
    for (const key of counters) state[key] = integer(raw[key]);
    state.remainder = integer(raw.remainder, 999);
    state.tool = integer(raw.tool, TOOLS.length - 1);
    state.permanent = levels(raw.permanent, PERMANENT);
    state.producers = levels(raw.producers, PRODUCERS);
    state.upgrades = ids(raw.upgrades, UPGRADES);
    state.achievements = ids(raw.achievements, ACHIEVEMENTS);
    record(raw.boosts);
    const deadline = state.at + SPECIAL.duration;
    state.boosts = {
        manual: integer(raw.boosts.manual, deadline),
        production: integer(raw.boosts.production, deadline),
    };
    check(state.cycle <= state.lifetime && state.manual + state.auto === state.lifetime);
    check(state.balance <= state.cycle + BigInt(state.permanent.capital) * UPGRADE.capital.start);
    check(validPotato(raw.potato));
    state.potato = raw.potato;
    state.settings = validateSettings(raw.settings);
    return state;
}
