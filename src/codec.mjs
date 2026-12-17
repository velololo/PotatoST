import { limit, MAX_DIGITS } from './bignumber.mjs';
import { TOOLS, PRODUCERS, PERMANENT, UPGRADES, LEGACY_TOOLS, COMBO } from './config.mjs';
import { startingBalance } from './economy.mjs';
import { ACHIEVEMENTS, award } from './achievements.mjs';
import { validPotato } from './peeling.mjs';
import { validateSettings } from './settings.mjs';

export const VERSION = 3;
const amounts = ['balance', 'cycle', 'lifetime', 'manual', 'auto', 'starch', 'earned', 'spent', 'recordCycle'];
const counters = ['resets', 'golds', 'crits', 'clicks', 'specials'];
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
    if (raw.version === 2) {
        const tool = LEGACY_TOOLS[integer(raw.tool,LEGACY_TOOLS.length-1)];
        raw.tool = TOOLS.findIndex(item => item.id === tool);
        const bought = ids(raw.upgrades,UPGRADES);
        raw.upgrades = Object.fromEntries(UPGRADES.map(u=>[u.id,Number(bought.includes(u.id))]));
        const legacyLevels = levels(raw.permanent, [
            {id:'capital',max:10}, {id:'muscle',max:10}, {id:'efficiency',max:10},
            {id:'freezer',max:8}, {id:'mutation',max:5},
        ]);
        raw.permanent = Object.fromEntries(PERMANENT.map(u=>[u.id,legacyLevels[u.id] ?? 0]));
        // In v2 every level cost 1, 2, ... n. Only golds were counted separately.
        const spent = Object.values(legacyLevels).reduce((a,n)=>a + n*(n+1)/2,0);
        check(typeof raw.starch === 'string' && raw.starch.length <= MAX_DIGITS && /^\d+$/.test(raw.starch));
        raw.spent = String(spent);
        raw.earned = String(limit(BigInt(raw.starch)+BigInt(spent)));
        raw.recordCycle = '0';
        raw.specials = raw.golds;
        raw.clicks = raw.chain = raw.lastClick = 0;
        check(raw.potato && (!raw.potato.used || Array.isArray(raw.potato.spans)));
        raw.version = VERSION;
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
    const previous = parsed.version;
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
    state.upgrades = levels(raw.upgrades, UPGRADES);
    state.lastClick = integer(raw.lastClick, state.at);
    check(Number.isFinite(raw.chain) && raw.chain >= 0 && raw.chain <= COMBO.max);
    state.chain = raw.chain;
    check(state.specials >= state.golds && state.recordCycle <= state.lifetime);
    state.achievements = ids(raw.achievements, ACHIEVEMENTS);
    record(raw.boosts);
    // Old boosts had up to a minute left. Keep their expiry.
    const deadline = state.at + 60_000;
    state.boosts = {
        manual: integer(raw.boosts.manual, deadline),
        production: integer(raw.boosts.production, deadline),
    };
    check(state.cycle <= state.lifetime && state.manual + state.auto === state.lifetime);
    check(state.balance <= state.cycle + startingBalance(state));
    check(validPotato(raw.potato));
    state.potato = raw.potato;
    state.settings = validateSettings(raw.settings);
    // Credit new milestones already evidenced by legacy statistics.
    if (previous < VERSION) award(state);
    return state;
}
