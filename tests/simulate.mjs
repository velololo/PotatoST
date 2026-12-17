// Run with node tests/simulate.mjs. No mock prices, awards, clocks or peels.
import assert from 'node:assert/strict';
import {
    createState, advance, click, buy, quote, rate, encode, decode, stage, prestigeReward,
    UNIT, HOUR, TOOLS, STAGES, PRODUCERS, UPGRADES,
} from '../src/engine.mjs';

function randomSource(seed) {
    return () => {
        seed = (1664525 * seed + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

function shop(s, active) {
    if (!s.tool) return buy(s, 'sharp');
    if (!s.producers.granny) return buy(s, 'granny');
    if (active && s.tool < TOOLS.length - 1 && buy(s, TOOLS[s.tool + 1].id)) return true;
    // Prefer the best marginal payback among affordable automation purchases.
    let best, gain = 0n, cost = 1n;
    for (const { id } of [...PRODUCERS, ...UPGRADES]) {
        const q = quote(s, id);
        if (!q.canBuy) continue;
        const copy = {
            ...s, producers: { ...s.producers }, upgrades: [...s.upgrades], achievements: [...s.achievements],
        };
        buy(copy, id);
        const delta = rate(copy) - rate(s);
        if (delta * cost > gain * q.cost) {
            best = id;
            gain = delta;
            cost = q.cost;
        }
    }
    return best ? buy(s, best) : false;
}

function simulate({ clicks = 1.5, active = true, seed = 731 }) {
    const s = createState(0);
    const random = randomSource(seed);
    const stages = {}, producers = {}, tools = {};
    let tenMinutes;
    for (let second = 1; second <= 7_200; second++) {
        advance(s, second * 1000);
        if (active || !s.producers.granny) {
            const count = Math.floor(second * clicks) - Math.floor((second - 1) * clicks);
            for (let i = 0; i < count; i++) click(s, random);
        }
        // Opening purchases at first opportunity, then a short shopping visit every 10 s.
        if (!s.producers.granny || second % 10 === 0) {
            while (shop(s, active)) {
                if (!s.producers.granny) continue;
                if (second % 10) break;
            }
        }
        for (let i = 0; i <= stage(s); i++) stages[STAGES[i].id] ??= second;
        for (let i = 1; i <= s.tool; i++) tools[TOOLS[i].id] ??= second;
        for (const { id } of PRODUCERS) if (s.producers[id]) producers[id] ??= second;
        if (second === 600) tenMinutes = { rate: String(rate(s)), cycle: String(s.cycle) };
        if (second >= 600 && prestigeReward(s) > 0n && s.producers.singularity > 0) break;
    }
    assert.ok(prestigeReward(s) > 0n && s.producers.singularity > 0);
    assert.ok(s.manual + s.auto === s.lifetime && s.balance >= 0n);
    console.log(JSON.stringify({ clicks, active, seed, stages, producers, tools, tenMinutes }));
    return s;
}

const active = simulate({});
const idle = simulate({ active: false });
assert.ok(active.at < idle.at);
simulate({ clicks: 1 });
simulate({ clicks: 2 });
simulate({ clicks: 3 });

// A long-running player returns at the offline limit, reinvests in the
// singularity and reloads the save. Storage never sees a floating-point amount.
let state = idle;
for (let visit = 0; visit < 365 * 3; visit++) {
    const previous = state.lifetime;
    const income = advance(state, state.at + 8 * HOUR);
    buy(state, 'singularity', 'max');
    state = decode(encode(state));
    assert.equal(state.lifetime, previous + income);
    assert.ok(state.balance >= 0n);
    assert.equal(advance(state, state.at), 0n);
}
assert.ok(state.lifetime / UNIT > BigInt(Number.MAX_SAFE_INTEGER));
console.log(JSON.stringify({
    days: 365, singularities: state.producers.singularity,
    lifetime: String(state.lifetime / UNIT), rate: String(rate(state) / UNIT),
}));

// Quantify variation from golden potatoes and critical peels at a fixed pace.
const tools = [], grannies = [];
for (let run = 1; run <= 32; run++) {
    const random = randomSource(Math.imul(0x9e3779b1, run));
    const s = createState(0);
    for (let second = 1; second <= 180 && !s.producers.granny; second++) {
        advance(s, second * 1000);
        const count = second % 2 ? 1 : 2;
        for (let i = 0; i < count; i++) click(s, random);
        if (!s.tool && buy(s, 'sharp')) tools.push(second);
        if (s.tool && buy(s, 'granny')) grannies.push(second);
    }
}
function distribution(array, minimum, maximum) {
    assert.equal(array.length, 32);
    array.sort((a, b) => a - b);
    const median = (array[15] + array[16]) / 2;
    assert.ok(median >= minimum && median <= maximum);
    return {
        min: array[0], median, max: array[31],
        within: array.filter(n => n >= minimum && n <= maximum).length,
    };
}
console.log(JSON.stringify({ runs: 32, first: distribution(tools, 30, 90), granny: distribution(grannies, 60, 180) }));
