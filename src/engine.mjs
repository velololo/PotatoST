import { award } from './achievements.mjs';
import { potatoes, increment, limit } from './bignumber.mjs';
import { VERSION } from './codec.mjs';
import { COMBO, FIRST_SEED, HOUR, PERMANENT, PRODUCERS, SPECIAL, UPGRADES, WORK } from './config.mjs';
import { criticalChance, criticalMultiplier, combo, boostDuration, goldBonus, offlineHours, passive, power, purchase, rate, specialChance } from './economy.mjs';
import { newPotato, peelClick, progress } from './peeling.mjs';
import { prestigeReward, resetCycle } from './prestige.mjs';
import { defaultSettings } from './settings.mjs';

export * from './config.mjs';
export { UNIT, format, potatoes } from './bignumber.mjs';
export { ACHIEVEMENTS, stage } from './achievements.mjs';
export { quote, criticalChance, criticalMultiplier, combo, comboBonus, goldBonus, offlineHours, power, producerRate, rate, specialChance, unlockAt } from './economy.mjs';
export { progress, prestigeReward };
export { encode, decode } from './codec.mjs';

function empty(items) {
    return Object.fromEntries(items.map(({ id }) => [id, 0]));
}

function validTime(value) {
    return Number.isSafeInteger(value) && value >= 0 && value <= 8_640_000_000_000_000;
}

export function createState(now = Date.now()) {
    if (!validTime(now)) throw new RangeError('Invalid timestamp');
    return {
        version: VERSION, at: now,
        balance: 0n, cycle: 0n, lifetime: 0n, manual: 0n, auto: 0n, starch: 0n,
        resets: 0, crits: 0, golds: 0, remainder: 0,
        earned: 0n, spent: 0n, recordCycle: 0n,
        clicks: 0, specials: 0, chain: 0, lastClick: 0,
        producers: empty(PRODUCERS), tool: 0, upgrades: empty(UPGRADES), permanent: empty(PERMANENT),
        achievements: [], boosts: { manual: 0, production: 0 },
        potato: newPotato(FIRST_SEED, 'normal'), settings: { ...defaultSettings },
    };
}

function credit(state, amount, source) {
    const ceiling = state.balance > state.lifetime ? state.balance : state.lifetime;
    amount = limit(ceiling + amount) - ceiling;
    state[source] += amount;
    state.balance += amount;
    state.cycle += amount;
    state.lifetime += amount;
    award(state,false);
    return amount;
}

// Integrate the capped interval once. Account for the overlap with a timed
// effect analytically and carry sub-unit fractions over to the next tick.
export function advance(state, now = Date.now(), offline = false) {
    if (!validTime(now) || now <= state.at) return 0n;
    const elapsed = Math.min(now - state.at, offlineHours(state) * HOUR);
    const boosted = Math.min(elapsed, Math.max(0, state.boosts.production - state.at));
    const accrued = passive(state,offline) * BigInt(elapsed - boosted)
        + (boosted ? rate(state,offline) * BigInt(boosted) : 0n) + BigInt(state.remainder);
    const amount = accrued / 1000n;
    state.remainder = Number(accrued % 1000n);
    state.at = now;
    if (state.boosts.production <= now) state.boosts.production = 0;
    if (state.boosts.manual <= now) state.boosts.manual = 0;
    return amount > 0n ? credit(state, amount, 'auto') : 0n;
}

export function buy(state, id, quantity = 1) {
    if (!purchase(state, id, quantity)) return false;
    award(state);
    return true;
}

export function prestige(state) {
    const reward = prestigeReward(state);
    if (!reward) return 0n;
    award(state);
    resetCycle(state, createState(state.at), reward);
    award(state);
    return reward;
}

const pick = (items, random) => items[Math.floor(random() * items.length)];

function nextPotato(state, random) {
    const variant = random() < specialChance(state) ? pick(SPECIAL.variants, random) : 'normal';
    const seed = Math.floor(random() * 0x100000000);
    return newPotato(seed, variant, state.potato.carry);
}

// One input produces one roll, regardless of how often the display redraws.
export function click(s, random = Math.random) {
    const critical = random() < criticalChance(s);
    const strength = power(s);
    const count = peelClick(s.potato, strength * (critical ? criticalMultiplier(s) : 1));
    s.clicks = increment(s.clicks);
    s.chain = Math.min(COMBO.max, combo(s) + 1);
    s.lastClick = s.at;
    if (critical) s.crits = increment(s.crits);
    let gold = null;
    let gained = potatoes(count);
    if (count) {
        if (s.potato.variant !== 'normal') s.specials = increment(s.specials);
        if (s.potato.variant === 'gold') {
            s.golds = increment(s.golds);
            gold = pick(SPECIAL.bonuses, random);
            if (gold === 'production' && !passive(s)) gold = 'bonus';
            if (gold === 'bonus') {
                const bonus = strength / WORK * SPECIAL.payoutClicks * (100 + goldBonus(s)) / 100;
                gained += potatoes(Math.ceil(bonus));
            } else {
                s.boosts[gold] = s.at + boostDuration(s);
            }
        }
        s.potato = nextPotato(s, random);
        gained = credit(s, gained, 'manual');
    } else award(s,false);
    if (gold === 'production') award(s);
    return { gained, critical, gold, changed: true };
}
