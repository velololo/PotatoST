// Reproducible runs against the live engine. No substituted prices, rolls or production.
import assert from 'node:assert/strict';
import {
    createState, advance, click, buy, quote, rate, stage, prestige, prestigeReward, power,
    criticalChance, criticalMultiplier, UNIT, TOOLS, STAGES, PRODUCERS, UPGRADES, PERMANENT, PRESTIGE_THRESHOLD,
} from '../src/engine.mjs';
import { purchase } from '../src/economy.mjs';
import { randomSource } from '../src/shape.mjs';

const manual = UPGRADES.filter(u => !u.auto);
const machines = [...PRODUCERS, ...UPGRADES.filter(u => u.auto)];
const marks = [300, 900, 1800, 3600, 10800, 36000, 86400, 129600, 172800, 259200, 345600];

function bestMachine(s) {
    // Use the real shop on a copy, skipping only the medal checks.
    let best, roi = 0;
    const before = rate(s);
    for (const { id } of machines) {
        const q = quote(s, id);
        if (q.owned || !q.unlocked || id === 'pantry') continue;
        const copy = { ...s, balance:q.cost, producers:{...s.producers}, upgrades:{...s.upgrades} };
        assert(purchase(copy, id, 1));
        const ratio = Number(rate(copy) - before) / Number(q.cost);
        if (ratio > roi) {
            roi = ratio;
            best = { id, cost:q.cost };
        }
    }
    return best;
}

function bestManual(s) {
    let best, priority = Infinity;
    const next = TOOLS[s.tool + 1];
    for (const { id } of next ? [next, ...manual] : manual) {
        const q = quote(s, id);
        if (q.owned || !q.unlocked) continue;
        const score = Number(q.cost) * (id === next?.id ? 0.65 : 1);
        if (score < priority) {
            priority = score;
            best = { id, cost:q.cost };
        }
    }
    return best;
}

// "share" is a spending preference of this simulated player, never an income rule.
function shopping(s, ledger, share) {
    for (;;) {
        let item;
        if (!s.tool) item = 'sharp';
        else if (!s.producers.granny && !s.upgrades.training && share < 100) item = 'training';
        else if (!s.producers.granny) item = 'granny';
        else {
            const budget = s.cycle * BigInt(share) / 100n - ledger.auto;
            const hand = share < 100 && bestManual(s);
            const machine = bestMachine(s);
            if (machine && (!hand || budget >= machine.cost)) item = machine.id;
            else if (machine && budget > 0n && hand.cost > s.balance - budget) break;
            else if (hand) item = hand.id;
        }
        const prev = s.balance;
        if (!item || !buy(s, item)) break;
        if (machines.some(p => p.id === item)) ledger.auto += prev - s.balance;
        ledger.count++;
        ledger.maxGap = Math.max(ledger.maxGap, s.at - ledger.previous);
        ledger.previous = s.at;
    }
}

const priority = {
    industry:['efficiency','discount','milestones','network','blueprints','plantMastery','orbitMastery','planetMastery','galaxyMastery','singularityMastery'],
    hands:['muscle','precision','keen','crates','rhythm','gilding'],
    start:['heirloom','crew','capital','patents'],
    yield:['extract','harvest','record'],
};

function invest(s, style) {
    const weights = style === 'hands' ? [1,6,2,2] : style === 'industry' ? [8,1,1,2] : [5,3,2,2];
    let best;
    do {
        best = null;
        let least = Infinity;
        for (const item of PERMANENT) {
            const { cost, canBuy } = quote(s, item.id);
            if (!canBuy) continue;
            const order = priority[item.group].indexOf(item.id);
            const score = Number(cost) * (order === -1 ? 6 : 1 + order * 0.35) / weights[Object.keys(priority).indexOf(item.group)];
            if (score < least) {
                least = score;
                best = item.id;
            }
        }
        if (best) assert(buy(s, best));
    } while (best);
}

const fmt = x => Number((Number(x) / Number(UNIT)).toPrecision(7));
const percent = (a, b) => b ? Math.round(Number(a) * 1000 / Number(b)) / 10 : 0;
const multiplier = (a, b) => b ? Number((Number(a) / Number(b)).toFixed(2)) : 1;
const expected = s => power(s) * (1 + criticalChance(s) * (criticalMultiplier(s) - 1));

function snapshot(t, s, highest, reward, passive) {
    const base = { ...s, permanent:createState(s.at).permanent, upgrades:{ ...s.upgrades } };
    for (const u of UPGRADES) if (u.tech) base.upgrades[u.id] = 0;
    return {
        t, total:fmt(s.lifetime), cycle:fmt(s.cycle), manual:percent(s.manual, s.lifetime), auto:percent(s.auto, s.lifetime),
        stage:stage(s) + 1, best:highest + 1, reward:Number(reward), resets:s.resets,
        earned:Number(s.earned), spent:Number(s.spent), levels:Object.values(s.permanent).reduce((a,b) => a+b),
        power:power(s), rate:fmt(rate(s, passive)), autoX:multiplier(rate(s, passive), rate(base, passive)),
        handX:multiplier(expected(s), expected(base)),
    };
}

function run({ name='mixed', cps=3, share=36, style='mix', seed=731, until=86400, reset=true, idle=Infinity, quick=false, sample=false }) {
    const s = createState(0), random = randomSource(seed), rows = [], cycles = [], events = {};
    const ledger = { auto:0n, count:0, previous:0, maxGap:0 };
    let last = 0n, m = 0n, target = PRESTIGE_THRESHOLD, highest = 0;
    let lastOpportunity = 0, longestWait = 0;
    for (let t = 1; t <= until; t++) {
        const passive = t > idle;
        if (!passive) {
            for (let c = 1; c <= cps; c++) {
                advance(s, (t - 1) * 1000 + Math.round(c * 1000 / cps));
                click(s, random);
            }
        } else if (t % 60 === 0) advance(s, t * 1000, true);
        else continue;
        if (!events.first && !passive) {
            // Distinguish saving for a chosen item from having no affordable purchase.
            const next = TOOLS[s.tool + 1];
            const available = (next && quote(s, next.id).canBuy)
                || manual.some(u => quote(s, u.id).canBuy)
                || machines.some(u => quote(s, u.id).canBuy);
            longestWait = Math.max(longestWait, t - lastOpportunity);
            if (available) lastOpportunity = t;
        }
        if (!s.producers.granny || t % 10 === 0) shopping(s, ledger, passive ? 100 : share);
        if (s.tool) events.knife ??= t;
        if (s.producers.granny) events.granny ??= t;
        highest = Math.max(highest, stage(s));
        for (let i = 1; i <= highest; i++) events[STAGES[i].id] ??= t;
        const reward = prestigeReward(s);
        if (reward) {
            events.first ??= { t, manual:percent(s.manual, s.lifetime), power:power(s), rate:fmt(rate(s)),
                count:ledger.count, maxGap:ledger.maxGap / 1000, longestWait };
            if (s.resets === 1) events.second ??= t - cycles[0].t;
            if (sample) break;
        }
        if (t === idle) {
            // Completely unattended for a day, no reinvestment and no intermediate wakeups.
            const unattended = { rate:fmt(rate(s, true)), rows:[] };
            // Each checkpoint is a separate return from the same save, so
            // intermediate observations never restart the eight-hour allowance.
            for (const seconds of new Set([...marks.filter(m => t < m && m <= 86400), t + 86400])) {
                const copy = { ...s, boosts:{...s.boosts}, achievements:[...s.achievements] };
                const gain = advance(copy, seconds * 1000, true);
                const row = snapshot(seconds, copy, Math.max(highest, stage(copy)), prestigeReward(copy), true);
                unattended.rows.push({ ...row, gain:fmt(gain) });
                assert.equal(advance(copy, copy.at, true), 0n);
            }
            events.away = unattended;
        }
        if (marks.includes(t) || t === until) rows.push(snapshot(t, s, highest, reward, passive));
        if (reset && s.cycle >= target && t % 10 === 0) {
            cycles.push({ t, cycle:fmt(s.cycle), hand:percent(s.manual-m, s.lifetime-last), reward:Number(reward), best:stage(s)+1 });
            assert.equal(prestige(s), reward);
            assert.equal(prestige(s), 0n);
            invest(s, style);
            last = s.lifetime;
            m = s.manual;
            ledger.auto = 0n;
            if (!quick) target = target * 5n / 2n;
            if (target > STAGES.at(-1).unlock) target = STAGES.at(-1).unlock;
            if (PERMANENT.every(u => s.permanent[u.id] === u.max)) {
                events.full = t;
                rows.push(snapshot(t, s, highest, 0n, passive));
                break;
            }
        }
    }
    assert.equal(s.manual + s.auto, s.lifetime);
    assert.equal(s.starch + s.spent, s.earned);
    if (name === 'mixed' && until >= 3600) {
        assert(events.knife >= 30 && events.knife <= 60);
        assert(events.granny >= 120 && events.granny <= 300);
        assert(events.first.t >= 1800 && events.first.t <= 3600);
        assert(events.first.manual >= 80 && events.first.manual <= 90);
        assert(!events.station || events.station >= 10800);
    }
    if (name === 'long' && until >= 360000) assert(events.full > 24 * 3600);
    return { name, events, rows, cycles, permanent:s.permanent };
}

const scenarios = [
    { name:'mixed' }, { name:'slow', cps:1 }, { name:'fast', cps:5 },
    { name:'hands', share:12, style:'hands' }, { name:'industry', share:70, style:'industry' },
    { name:'idle', idle:900, reset:false }, { name:'single', reset:false },
    { name:'long', idle:86400, until:360000 }, { name:'quick', quick:true },
];
if (process.argv[2] === '--sample') {
    for (let seed = 731; seed < 755; seed++) {
        const { events } = run({ seed, sample:true, until:7200 });
        console.log(JSON.stringify({ seed, ...events }));
    }
} else {
    for (const params of scenarios) {
        if (process.argv[2] && !process.argv[2].split(',').includes(params.name)) continue;
        console.log(JSON.stringify(run({ ...params, until:Number(process.argv[3]) || params.until || 86400 })));
    }
}
