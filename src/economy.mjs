import { UNIT, potatoes, limit } from './bignumber.mjs';
import {
    TOOLS, PRODUCERS, UPGRADE, GROWTH, WORK, effect, COMBO,
    MILESTONES, MILESTONE_PERCENT, OFFLINE_HOURS, CRIT, SPECIAL,
} from './config.mjs';

const producers = new Map(PRODUCERS.map(item => [item.id, item]));
const prices = new Map();
const percent = (n, pct) => n * BigInt(pct) / 100n;

function extend(table) {
    const { numerator, denominator, sum } = table;
    const cost = (numerator + denominator - 1n) / denominator;
    sum.push(sum[sum.length - 1] + cost * UNIT);
    table.numerator *= GROWTH.numerator;
    table.denominator *= GROWTH.denominator;
}

export function unlockAt(s, producer) {
    return percent(producer.unlock, 100 - effect(s,'patents'));
}

function bulk(state, producer, quantity) {
    const n = state.producers[producer.id];
    const factor = 100 - effect(state,'discount');
    let table = prices.get(producer.id);
    // Discounts apply before the per-unit ceiling, including for MAX.
    if (table?.factor !== factor) {
        table = { sum:[0n], numerator:producer.cost / UNIT * BigInt(factor), denominator:100n, factor };
        prices.set(producer.id, table);
    }
    const sum = table.sum;
    let count = quantity;
    if (quantity === 'max') {
        while (sum.length <= n + 1 || sum[sum.length - 1] - sum[n] <= state.balance) extend(table);
        let low = n, high = sum.length - 1;
        while (low + 1 < high) {
            const mid = Math.floor((low + high) / 2);
            if (sum[mid] - sum[n] <= state.balance) low = mid;
            else high = mid;
        }
        count = low - n;
    }
    const end = n + Math.max(1, count);
    while (sum.length <= end) extend(table);
    const cost = sum[end] - sum[n];
    const unlocked = state.cycle >= unlockAt(state,producer);
    return { cost, count, unlocked, owned: false, canBuy: unlocked && cost <= state.balance };
}

export function permanentCost(item, level) {
    return item.cost * BigInt(1 + level + Math.floor(level * level / 3));
}

export function quote(state, id, quantity = 1) {
    const producer = producers.get(id);
    if (producer && [1, 10, 100, 'max'].includes(quantity)) return bulk(state, producer, quantity);
    const tool = TOOLS.findIndex(item => item.id === id);
    const item = Object.hasOwn(UPGRADE,id) && UPGRADE[id];
    let unlocked = true, owned = false, budget = state.balance, cost;
    if (quantity !== 1 || (tool < 0 && !item)) {
        return { count: 0, cost: 0n, unlocked: false, owned: false, canBuy: false };
    }
    if (tool !== -1) {
        owned = state.tool >= tool;
        unlocked = state.tool >= tool - 1;
        cost = TOOLS[tool].cost;
    } else if (item.group) {
        owned = state.permanent[id] >= item.max;
        budget = state.starch;
        cost = permanentCost(item,state.permanent[id]);
    } else {
        const level = state.upgrades[id];
        owned = level >= item.max;
        unlocked = (!item.producer || state.producers[item.producer] > 0) &&
            (!item.tech || state.permanent.blueprints >= item.tech) &&
            (id !== 'batch' || TOOLS[state.tool].power >= WORK);
        cost = item.cost * BigInt(item.growth) ** BigInt(level);
    }
    return { count: 1, cost, unlocked, owned, canBuy: unlocked && !owned && cost <= budget };
}

export function purchase(state, id, quantity) {
    const { canBuy, cost, count } = quote(state, id, quantity);
    if (!canBuy) return false;
    if (Object.hasOwn(state.permanent, id)) {
        state.starch -= cost;
        state.spent = limit(state.spent + cost);
        state.permanent[id]++;
    } else {
        state.balance -= cost;
        const tool = TOOLS.findIndex(item => item.id === id);
        if (tool !== -1) state.tool = tool;
        else if (Object.hasOwn(state.producers, id)) state.producers[id] += count;
        else state.upgrades[id]++;
    }
    return true;
}

export function combo(s) {
    return Math.max(0, s.chain - Math.max(0, s.at - s.lastClick - COMBO.grace) * COMBO.max / COMBO.decay);
}
export function comboBonus(s) {
    return Math.floor(Math.max(0,combo(s)-COMBO.start) * (COMBO.bonus + effect(s,'tempo') + effect(s,'rhythm')) / (COMBO.max-COMBO.start));
}
export function goldBonus(s) {
    return SPECIAL.bonus + effect(s,'luck') + effect(s,'gilding');
}
export function boostDuration(s) {
    return SPECIAL.duration + effect(s,'rush') * 1000;
}
export function power(s) {
    const base = TOOLS[s.tool].power;
    let pct = 100 + effect(s,'polish') + comboBonus(s);
    if (s.upgrades.teamwork) {
        const total = Object.values(s.producers).reduce((a,b) => a+b,0);
        pct += effect(s,'teamwork') * Math.floor(total / UPGRADE.teamwork.every);
    }
    if (base >= WORK) pct += effect(s,'batch') + effect(s,'crates');
    if (s.at < s.boosts.manual) pct += goldBonus(s);
    return (base + effect(s,'training')) * pct * (100 + effect(s,'muscle')) / 10000;
}
export function criticalChance(s) {
    return (CRIT.chance + effect(s,'focus') + effect(s,'precision')) / 100;
}
export function criticalMultiplier(s) {
    return (CRIT.multiplier + effect(s,'edge') + effect(s,'keen')) / 100;
}
export function specialChance(s) {
    return (SPECIAL.chance + effect(s,'selection') + effect(s,'mutation')) / 100;
}
export function offlineHours(s) {
    return OFFLINE_HOURS + effect(s,'pantry') + effect(s,'freezer');
}
export function startingBalance(s) {
    return potatoes(effect(s,'capital'));
}

export function producerBonus(s, id) {
    const milestone = MILESTONE_PERCENT + effect(s,'milestones');
    const milestones = MILESTONES.filter(n => s.producers[id] >= n).length;
    const otherTypes = s.permanent.network ? PRODUCERS.filter(p=>p.id!==id && s.producers[p.id]).length : 0;
    return effect(s,id+'Boost') + effect(s,'logistics') + effect(s,id+'Mastery') +
        milestones * milestone + effect(s,'network') * otherTypes +
        effect(s,'line1') + effect(s,'line2') + effect(s,'line3');
}

function baseRate(s, producer) {
    const local = percent(producer.rate, 100 + producerBonus(s,producer.id));
    return percent(local, 100 + effect(s,'efficiency'));
}

export function producerRate(s, id) {
    const value = baseRate(s, producers.get(id));
    return s.at < s.boosts.production ? percent(value,100 + goldBonus(s)) : value;
}

export function passive(s, offline = false) {
    let total = 0n;
    for (const producer of PRODUCERS) {
        const count = s.producers[producer.id];
        if (count) total += baseRate(s, producer) * BigInt(count);
    }
    return offline ? percent(total,100 + effect(s,'night')) : total;
}

export function rate(s, offline = false) {
    const base = passive(s,offline);
    return s.at < s.boosts.production ? percent(base,100 + goldBonus(s)) : base;
}
