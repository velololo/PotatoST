import { UNIT } from './bignumber.mjs';
import {
    TOOLS, PRODUCERS, PERMANENT, UPGRADES, UPGRADE, GROWTH,
    MILESTONES, MILESTONE_FACTOR, OFFLINE_HOURS, CRIT, SPECIAL,
} from './config.mjs';

// sum[n] stores the cost of the first n units, with each price individually
// rounded up *before* adding. Integer division keeps 1.15 exact even for n>5000.
const prices = new Map(PRODUCERS.map(item => [
    item.id, { sum: [0n], numerator: item.cost / UNIT, denominator: 1n },
]));

function extend(table) {
    const { numerator, denominator, sum } = table;
    const cost = (numerator + denominator - 1n) / denominator;
    sum.push(sum[sum.length - 1] + cost * UNIT);
    table.numerator *= GROWTH.numerator;
    table.denominator *= GROWTH.denominator;
}

function bulk(state, producer, quantity) {
    const n = state.producers[producer.id];
    const table = prices.get(producer.id);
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
    const unlocked = state.cycle >= producer.unlock;
    return { cost, count, unlocked, owned: false, canBuy: unlocked && cost <= state.balance };
}

export function quote(state, id, quantity = 1) {
    const producer = PRODUCERS.find(item => item.id === id);
    if (producer && [1, 10, 100, 'max'].includes(quantity)) return bulk(state, producer, quantity);

    const tool = TOOLS.findIndex(item => item.id === id);
    const permanent = PERMANENT.find(item => item.id === id);
    const upgrade = UPGRADES.find(item => item.id === id);
    let unlocked = true, owned = false, budget = state.balance, cost;
    if (quantity !== 1 || (tool < 0 && !upgrade && !permanent)) {
        return { count: 0, cost: 0n, unlocked: false, owned: false, canBuy: false };
    }
    if (tool !== -1) {
        owned = state.tool >= tool;
        unlocked = state.tool >= tool - 1;
        cost = TOOLS[tool].cost;
    } else if (permanent) {
        owned = state.permanent[id] >= permanent.max;
        budget = state.starch;
        cost = permanent.cost * (1n + BigInt(state.permanent[id]));
    } else {
        owned = state.upgrades.includes(id);
        unlocked = !upgrade.producer || state.producers[upgrade.producer] > 0;
        cost = upgrade.cost;
    }
    return { count: 1, cost, unlocked, owned, canBuy: unlocked && !owned && cost <= budget };
}

export function purchase(state, id, quantity) {
    const { canBuy, cost, count } = quote(state, id, quantity);
    if (!canBuy) return false;
    if (Object.hasOwn(state.permanent, id)) {
        state.starch -= cost;
        state.permanent[id]++;
    } else {
        state.balance -= cost;
        const tool = TOOLS.findIndex(item => item.id === id);
        if (tool !== -1) state.tool = tool;
        else if (Object.hasOwn(state.producers, id)) state.producers[id] += count;
        else state.upgrades.push(id);
    }
    return true;
}

export function power(state) {
    let base = TOOLS[state.tool].power * (1 + state.permanent.muscle * UPGRADE.muscle.extra);
    if (state.upgrades.includes('teamwork')) {
        const total = Object.values(state.producers).reduce((a, b) => a + b, 0);
        base += Math.floor(total / UPGRADE.teamwork.group);
    }
    return base * (state.at < state.boosts.manual ? SPECIAL.multiplier : 1);
}

export function criticalChance(state) {
    return CRIT.chance + (state.upgrades.includes('focus') ? UPGRADE.focus.chance : 0);
}

export function specialChance(state) {
    return SPECIAL.chance + state.permanent.mutation * UPGRADE.mutation.chance;
}

export function offlineHours(state) {
    return OFFLINE_HOURS + (state.upgrades.includes('pantry') ? UPGRADE.pantry.hours : 0)
        + state.permanent.freezer * UPGRADE.freezer.hours;
}

function baseRate(state, producer) {
    const { id } = producer;
    let amount = producer.rate;
    for (const threshold of MILESTONES) {
        if (state.producers[id] >= threshold) amount *= MILESTONE_FACTOR;
    }
    if (state.upgrades.includes(id + 'Boost')) amount *= UPGRADE[id + 'Boost'].factor;
    if (state.upgrades.includes('logistics')) amount *= UPGRADE.logistics.factor;
    const bonus = BigInt(state.permanent.efficiency) * UPGRADE.efficiency.percent;
    return amount * (100n + bonus) / 100n;
}

function timed(state, value) {
    return state.at < state.boosts.production ? value * BigInt(SPECIAL.multiplier) : value;
}

export function producerRate(state, id) {
    return timed(state, baseRate(state, PRODUCERS.find(item => item.id === id)));
}

export function passive(state) {
    let total = 0n;
    for (const producer of PRODUCERS) {
        const count = state.producers[producer.id];
        if (count) total += baseRate(state, producer) * BigInt(count);
    }
    return total;
}

export function rate(state) {
    return timed(state, passive(state));
}
