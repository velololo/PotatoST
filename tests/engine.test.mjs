import test from 'node:test';
import assert from 'node:assert/strict';
import {
    createState, advance, beginStroke, click, swipe, progress, quote, buy, power, rate, producerRate,
    criticalChance, specialChance, offlineHours, stage, prestige, prestigeReward, decode, encode, format,
    UNIT, WORK, HOUR, CRIT, PRESTIGE_THRESHOLD, TOOLS, STAGES, PRODUCERS, PERMANENT, UPGRADES, ACHIEVEMENTS,
} from '../src/engine.mjs';
import { newPotato } from '../src/peeling.mjs';
import { catalog } from '../src/catalog.mjs';
import { MAX_AMOUNT, integerSqrt } from '../src/bignumber.mjs';

const ordinary = () => 0.5;
const critical = () => 0;
const fund = (s, amount) => {
    s.balance += amount;
    s.cycle += amount;
    s.auto += amount;
    s.lifetime += amount;
    return s;
};

test('a potato pays exactly once, replaces itself and preserves partial work in JSON', () => {
    let s = createState(1234);
    for (let i = 1; i < WORK; i++) {
        assert.equal(click(s, ordinary).gained, 0n);
        assert.equal(progress(s.potato), i / WORK);
        s = decode(encode(s));
    }
    const last = s.potato;
    assert.equal(click(s, ordinary).gained, UNIT);
    assert.notEqual(s.potato.seed, last.seed);
    assert.equal(progress(s.potato), 0);
    assert.deepEqual([s.balance, s.manual, s.cycle, s.lifetime, s.auto], [UNIT, UNIT, UNIT, UNIT, 0n]);
    assert.deepEqual(s.achievements, ['first']);
});

test('one swipe rolls once, never pays for a clean area and cannot spill into a new potato', () => {
    const s = createState(0);
    const stroke = beginStroke(s, critical);
    assert.equal(swipe(s, stroke, 150, 0, 150, 300).critical, true);
    const saved = encode(s);
    assert.equal(swipe(s, stroke, 150, 300, 150, 0).changed, false);
    assert.equal(swipe(s, stroke, 0, Infinity, 150, 0).changed, false);
    assert.equal(encode(s), saved);
    for (let x = 20; x < 280; x += 20) swipe(s, stroke, x, 0, x, 300);
    assert.equal(s.manual, UNIT);
    assert.equal(s.crits, 1);
    assert.equal(swipe(s, stroke, 100, 10, 100, 300).changed, false);
    assert.equal(progress(s.potato), 0);
});

test('surplus work carries across partial, critical and batch peels in either mode', () => {
    const s = createState(0);
    for (let i = 0; i < 7; i++) click(s, ordinary);
    let first = true;
    const result = click(s, () => first ? (first = false, 0) : .5);
    assert.equal(result.critical, true);
    assert.equal(result.gained, UNIT);
    assert.equal(progress(s.potato), 1 / WORK);
    s.tool = TOOLS.length - 1;
    const batch = BigInt(power(s) / WORK) * UNIT;
    assert.equal(click(s, ordinary).gained, batch);
    const stroke = beginStroke(s, ordinary);
    assert.equal(swipe(s, stroke, 150, 0, 150, 300).gained, batch);
    assert.equal(s.manual, UNIT + batch * 2n);
    assert.equal(progress(s.potato), 1 / WORK);
    assert.deepEqual(decode(encode(s)), s);
});

test('a golden potato persists without a timer, with distinct bonus, manual and production rewards', () => {
    const s = createState(0);
    s.tool = TOOLS.findIndex(item => item.id === 'electric');
    click(s, critical);
    assert.equal(s.potato.variant, 'gold');
    advance(s, 100 * HOUR);
    const bonus = click(s, () => .1);
    assert.equal(bonus.gold, 'bonus');
    assert.equal(bonus.gained, 16n * UNIT);
    s.potato = newPotato(21, 'gold');
    assert.equal(click(s, () => .8).gold, 'manual');
    assert.equal(power(s), 24);
    const restored = decode(encode(s));
    advance(restored, restored.at + 60_000);
    assert.equal(power(restored), 8);
    assert.ok(buy(restored, 'granny'));
    restored.potato = newPotato(20, 'gold');
    assert.equal(click(restored, ordinary).gold, 'production');
    assert.equal(rate(restored), 600_000n);
    assert.equal(advance(restored, restored.at + 90_000), 42n * UNIT);
    assert.equal(rate(restored), 200_000n);
    assert.equal(restored.golds, 3);
    assert.equal(restored.achievements.filter(id => id === 'goldRush').length, 1);
});

test('elapsed time integrates production across boost expiry and is independent of tick schedule', () => {
    const s = fund(createState(0), 15n * UNIT);
    assert.ok(buy(s, 'granny'));
    s.boosts.production = 21_121;
    const replay = decode(encode(s));
    advance(s, 90_999);
    for (let t = 0; t < 90_999; t += 37) advance(replay, t);
    advance(replay, 90_999);
    assert.deepEqual(replay, s);
    assert.equal(s.auto, 15n * UNIT + 200n * (90_999n + 2n * 21_121n));
    for (const now of [-1, NaN, Infinity, 70_000, 90_999]) assert.equal(advance(replay, now), 0n);
    assert.deepEqual(replay, s);
    assert.equal(advance(s, 91_999), 200_000n);
});

test('offline catchup is capped once, with upgradable limit and no unclaimed backlog', () => {
    const s = fund(createState(123), 10_000n * UNIT);
    buy(s, 'granny');
    assert.equal(offlineHours(s), 8);
    assert.equal(advance(s, s.at + 36 * HOUR), 5_760n * UNIT);
    assert.equal(advance(s, s.at), 0n);
    assert.equal(advance(s, s.at + 1000), UNIT / 5n);
    assert.ok(buy(s, 'pantry'));
    s.starch = 1n;
    assert.ok(buy(s, 'freezer'));
    assert.equal(offlineHours(s), 20);
    s.boosts.production = s.at + 60_000;
    assert.equal(advance(s, s.at + 100 * HOUR), (14_400n + 24n) * UNIT);
    assert.equal(advance(decode(encode(s)), s.at), 0n);
});

test('unaffordable or locked purchases, unsupported quantities and duplicate upgrades are inert', () => {
    const s = createState(0);
    const saved = encode(s);
    for (const id of ['granny', 'sharp', '__proto__', 'toString', 'unknown', 'efficiency']) {
        for (const n of [1, 10, 100, 'max', '100', 3, 0, NaN, -1]) assert.equal(buy(s, id, n), false);
    }
    assert.equal(encode(s), saved);
    assert.deepEqual(quote(s, 'granny', 'max'), {
        cost: 15n * UNIT, count: 0, owned: false, unlocked: true, canBuy: false,
    });
    fund(s, 100_000n * UNIT);
    assert.equal(buy(s, 'electric'), false);
    assert.equal(buy(s, 'grannyBoost'), false);
    assert.equal(buy(s, 'granny', 100), false);
    assert.equal(buy(s, 'sharp'), true);
    assert.equal(buy(s, 'sharp'), false);
    assert.equal(buy(s, 'focus'), true);
    assert.equal(buy(s, 'focus'), false);
    assert.equal(s.cycle, 100_000n * UNIT);
    assert.equal(s.lifetime, s.cycle);
    assert.equal(s.balance, s.cycle - 40n * UNIT);
    assert.ok(criticalChance(s) > CRIT.chance);
});

test('every producer uses exact ceil(base × (23/20)^n) and bulk equals sequential purchases', () => {
    for (const item of PRODUCERS) {
        const s = fund(createState(0), 10n ** 50n);
        for (const qty of [1, 10, 100, 'max']) {
            const bulk = decode(encode(s));
            const { cost, count } = quote(bulk, item.id, qty);
            assert.ok(buy(bulk, item.id, qty));
            const old = s.balance;
            for (let i = 0; i < count; i++) {
                const n = BigInt(s.producers[item.id]);
                const divisor = 20n ** n;
                const correct = (item.cost / UNIT * 23n ** n + divisor - 1n) / divisor;
                assert.equal(quote(s, item.id).cost, correct * UNIT);
                assert.ok(buy(s, item.id));
            }
            assert.equal(old - s.balance, cost);
            assert.deepEqual(bulk, s);
        }
        assert.equal(buy(s, item.id), false);
        assert.equal(quote(s, item.id, 'max').count, 0);
    }
});

test('MAX includes a final exactly affordable producer and stops one micro-unit below', () => {
    const s = createState(0);
    const { cost } = quote(s, 'granny', 10);
    fund(s, cost - 1n);
    assert.equal(quote(s, 'granny', 'max').count, 9);
    fund(s, 1n);
    assert.equal(quote(s, 'granny', 'max').count, 10);
    assert.ok(buy(s, 'granny', 'max'));
    assert.equal(s.balance, 0n);
    assert.equal(s.cycle, cost);
    assert.ok(stage(s) >= 2);
    assert.ok(quote(s, 'machine').unlocked);
});

test('producer milestones stack with individual, global, permanent and synergy upgrades', () => {
    const s = fund(createState(0), 1_000_000n * UNIT);
    s.starch = 2n;
    assert.ok(buy(s, 'granny', 10));
    assert.equal(producerRate(s, 'granny'), 400_000n);
    assert.ok(buy(s, 'grannyBoost'));
    assert.ok(buy(s, 'logistics'));
    assert.ok(buy(s, 'efficiency'));
    assert.equal(rate(s), 20n * UNIT);
    assert.equal(power(s), 1);
    assert.ok(buy(s, 'teamwork'));
    assert.equal(power(s), 2);
    const before = specialChance(s);
    assert.ok(buy(s, 'mutation'));
    assert.ok(specialChance(s) > before);
});

test('prestige is optional, uses gross cycle production and keeps history and permanent levels', () => {
    const s = createState(1);
    assert.equal(prestige(s), 0n);
    fund(s, 9n * PRESTIGE_THRESHOLD - 1n);
    assert.equal(prestigeReward(s), 2n);
    fund(s, 1n);
    assert.ok(buy(s, 'sharp'));
    assert.ok(buy(s, 'orbit'));
    assert.ok(buy(s, 'focus'));
    s.settings.language = 'ru';
    s.boosts.manual = 30_000;
    assert.equal(stage(s), STAGES.length - 1);
    assert.equal(prestigeReward(s), 3n);
    assert.equal(prestige(s), 3n);
    assert.equal(s.starch, 3n);
    assert.equal(s.balance, 0n);
    assert.equal(s.cycle, 0n);
    assert.equal(s.tool, 0);
    assert.equal(rate(s), 0n);
    assert.equal(s.boosts.manual, 0);
    assert.equal(stage(s), 0);
    assert.deepEqual(s.upgrades, []);
    assert.equal(s.auto, 9n * PRESTIGE_THRESHOLD);
    assert.equal(s.settings.language, 'ru');
    assert.ok(buy(s, 'muscle'));
    assert.ok(buy(s, 'capital'));
    fund(s, PRESTIGE_THRESHOLD);
    assert.equal(prestige(s), 1n);
    assert.equal(s.balance, 15n * UNIT);
    assert.equal(s.cycle, 0n);
    assert.equal(power(s), 2);
    assert.equal(s.starch, 2n);
    assert.equal(s.resets, 2);
    assert.ok(buy(s, 'granny'));
    assert.equal(s.lifetime, 10n * PRESTIGE_THRESHOLD);
    for (const id of ['nasa', 'roleplay', 'rebirth', 'delegate']) {
        assert.equal(s.achievements.filter(k => k === id).length, 1);
    }
    assert.deepEqual(decode(encode(s)), s);
});

test('all achievement and catalog IDs exist in both languages and unlock only once', () => {
    const s = fund(createState(0), PRESTIGE_THRESHOLD);
    const stroke = beginStroke(s, ordinary);
    for (let x=35; x<284; x+=20) swipe(s,stroke,x,0,x,300);
    assert.ok(s.achievements.includes('oneStroke'));
    buy(s, 'granny', 100);
    buy(s, 'orbit');
    for (const item of TOOLS.slice(1)) buy(s, item.id);
    for (let i = 0; i < 12; i++) click(s, critical);
    prestige(s);
    assert.deepEqual([...s.achievements].sort(), ACHIEVEMENTS.map(item => item.id).sort());
    for (const lang of ['en', 'ru']) {
        for (const { id } of [...TOOLS, ...PRODUCERS, ...UPGRADES, ...PERMANENT, ...ACHIEVEMENTS]) {
            assert.ok(catalog[lang][id] && catalog[lang][id + 'Desc']);
        }
        for (const { id } of STAGES) assert.ok(catalog[lang][id]);
    }
});

test('one continuous swipe achievement excludes several strokes and instant tools', () => {
    const s = createState(0);
    for (let x=35; x<284 && !s.manual; x+=20) swipe(s,beginStroke(s,ordinary),x,0,x,300);
    assert.equal(s.manual,UNIT);
    s.tool = TOOLS.findIndex(item => item.id === 'electric');
    swipe(s,beginStroke(s,ordinary),150,0,150,300);
    assert.equal(s.manual,2n*UNIT);
    assert.ok(!s.achievements.includes('oneStroke'));
});

test('strict import validation, older schema migration and future schema rejection', () => {
    const s = createState(100);
    const raw = JSON.parse(encode(s));
    for (const patch of [
        { balance: '-1' }, { balance: 'NaN' }, { manual: '1' }, { starch: 1.1 },
        { auto: '1e500' }, { cycle: '2' }, { lifetime: '0'.repeat(513) },
        { tool: -1 }, { at: null }, { upgrades: ['unknown'] }, { achievements: ['first', 'first'] },
        { producers: { ...s.producers, granny: 10_001 } }, { permanent: { ...s.permanent, muscle: 11 } },
        { settings: { theme: 'bad' } }, { settings: { background: 'javascript:1' } },
        { boosts: { manual: s.at + 60_001, production: 0 } }, { remainder: 1000 }, { potato: {} },
    ]) assert.throws(() => decode(JSON.stringify({ ...raw, ...patch })));
    assert.throws(() => decode('[]'));
    assert.throws(() => decode(JSON.stringify({ ...raw, version: 3 })), { code: 'future' });
    raw.version = 1;
    for (const key of ['boosts', 'remainder', 'golds', 'crits']) delete raw[key];
    assert.deepEqual(decode(JSON.stringify(raw)), s);
});

test('large integer accounting, precise square roots and bounded formatting never use Number for money', () => {
    const n = 10n ** 350n;
    const s = fund(createState(0), n);
    assert.ok(buy(s, 'granny', 'max'));
    assert.ok(s.producers.granny > 5000 && s.balance > 0n);
    assert.equal(buy(s, 'granny'), false);
    const original = s.balance;
    const gained = advance(s, 1);
    assert.ok(gained > 0n && gained < UNIT * 100n);
    assert.equal(s.balance, original + gained);
    assert.deepEqual(decode(encode(s)), s);
    assert.equal(integerSqrt(n * n - 1n), n - 1n);
    assert.equal(format(n), '1e344');
    assert.equal(format(1_234n * UNIT, 'ru'), '1,23 тыс.');
    assert.equal(format(999_999n, 'en'), '0.99');
    assert.equal(format(0n), '0');
});

test('even a maximally large synthetic import survives income, critical completion and prestige', () => {
    const s = fund(createState(0), MAX_AMOUNT - 1n);
    s.starch = MAX_AMOUNT;
    s.resets = s.crits = s.golds = Number.MAX_SAFE_INTEGER;
    s.tool = TOOLS.length - 1;
    s.potato = newPotato(12, 'gold');
    const imported = decode(encode(s));
    assert.equal(click(imported, critical).gained, 1n);
    assert.ok(buy(imported, 'granny'));
    assert.equal(advance(imported, HOUR), 0n);
    assert.deepEqual(decode(encode(imported)), imported);
    prestige(imported);
    assert.deepEqual(decode(encode(imported)), imported);
});
