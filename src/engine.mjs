import { award } from './achievements.mjs';
import { potatoes, increment, limit } from './bignumber.mjs';
import { VERSION } from './codec.mjs';
import { CRIT, FIRST_SEED, HOUR, PERMANENT, PRODUCERS, SPECIAL, WORK } from './config.mjs';
import { criticalChance, offlineHours, passive, power, purchase, rate, specialChance } from './economy.mjs';
import { newPotato, peelClick, peelSwipe, progress } from './peeling.mjs';
import { prestigeReward, resetCycle } from './prestige.mjs';
import { defaultSettings } from './settings.mjs';

export * from './config.mjs';
export { UNIT, format, potatoes } from './bignumber.mjs';
export { ACHIEVEMENTS, stage } from './achievements.mjs';
export { quote, criticalChance, offlineHours, power, producerRate, rate, specialChance } from './economy.mjs';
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
        producers: empty(PRODUCERS), tool: 0, upgrades: [], permanent: empty(PERMANENT),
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
    award(state);
    return amount;
}

// Integrate the capped interval once. Account for the overlap with a timed
// effect analytically and carry sub-unit fractions over to the next tick.
export function advance(state, now = Date.now()) {
    if (!validTime(now) || now <= state.at) return 0n;
    const elapsed = Math.min(now - state.at, offlineHours(state) * HOUR);
    const boosted = Math.min(elapsed, Math.max(0, state.boosts.production - state.at));
    const weighted = BigInt(elapsed + boosted * (SPECIAL.multiplier - 1));
    const accrued = passive(state) * weighted + BigInt(state.remainder);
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

// One draw per gesture. Remember its starting potato so a long motion cannot
// accidentally harvest new potatoes on subsequent pointermove events.
export function beginStroke(state, random = Math.random) {
    const crit = random() < criticalChance(state);
    return {
        potato: state.potato, crit, random, applied: false, removed: 0,
        work: power(state) * (crit ? CRIT.multiplier : 1),
    };
}

function noChange() {
    return { gained: 0n, critical: false, gold: null, changed: false };
}

function finishAction(state, stroke, count, previous) {
    if (!count && previous === progress(state.potato)) return noChange();
    const critical = stroke.crit && !stroke.applied;
    stroke.applied = true;
    if (critical) state.crits = increment(state.crits);
    let gold = null;
    let gained = potatoes(count);
    if (count) {
        if (state.potato.variant === 'gold') {
            state.golds = increment(state.golds);
            gold = pick(SPECIAL.bonuses, stroke.random);
            const production = rate(state);
            if (gold === 'production' && production === 0n) gold = 'bonus';
            if (gold === 'bonus') {
                gained += potatoes(SPECIAL.payout) + production * BigInt(SPECIAL.secondsOfProduction);
            } else {
                state.boosts[gold] = state.at + SPECIAL.duration;
            }
        }
        state.potato = nextPotato(state, stroke.random);
        gained = credit(state, gained, 'manual');
    } else if (critical) {
        award(state);
    }
    return { gained, critical, gold, changed: true };
}

export function click(state, random = Math.random) {
    const stroke = beginStroke(state, random);
    const before = progress(state.potato);
    const count = peelClick(state.potato, stroke.work);
    return finishAction(state, stroke, count, before);
}

export function swipe(state, stroke, x1, y1, x2, y2) {
    if (stroke.potato !== state.potato || ![x1, y1, x2, y2].every(Number.isFinite)) return noChange();
    const before = progress(state.potato);
    const used = state.potato.used;
    const count = peelSwipe(state.potato, stroke.work, x1, y1, x2, y2);
    stroke.removed += state.potato.used - used;
    if (count && stroke.work < WORK && stroke.removed === state.potato.used) award(state, 'oneStroke');
    return finishAction(state, stroke, count, before);
}
