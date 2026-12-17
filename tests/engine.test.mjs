import test from 'node:test';
import assert from 'node:assert/strict';
import {
    createState, advance, combo, comboBonus, click, progress, quote, buy, power, rate, producerRate,
    criticalChance, specialChance, offlineHours, stage, prestige, prestigeReward, decode, encode, format,
    UNIT, WORK, HOUR, COMBO, GROWTH, PRESTIGE_THRESHOLD, TOOLS, STAGES, PRODUCERS, PERMANENT, UPGRADES, ACHIEVEMENTS,
} from '../src/engine.mjs';
import { newPotato } from '../src/peeling.mjs';
import { award } from '../src/achievements.mjs';
import { art } from '../src/art.mjs';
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

test('combo builds at one click per second, decays smoothly and never subtracts resources', () => {
    const s = createState(0);
    for(let i=1;i<=100;i++) {
        advance(s,1000*i);
        click(s,ordinary);
    }
    assert.equal(s.clicks,100);
    assert.equal(combo(s),COMBO.max);
    assert.equal(comboBonus(s),20);
    assert.equal(power(s),1.2);
    assert.ok(s.achievements.includes('oneStroke'));
    const balance=s.balance;
    advance(s,s.at+COMBO.grace);
    assert.equal(combo(s),COMBO.max);
    advance(s,s.at+COMBO.decay/2);
    assert.equal(combo(s),COMBO.max/2);
    advance(s,s.at+COMBO.decay/2);
    assert.equal(power(s),1);
    assert.equal(balance,s.balance);
    click(s,ordinary);
    assert.equal(combo(s),1);
});

test('rapid presses in the same millisecond are counted independently and carry work', () => {
    const s = createState(0);
    let work=0;
    for(let i=0;i<1000;i++){
        work+=Math.round(power(s)*1000);
        click(s,ordinary);
    }
    assert.equal(s.clicks,1000);
    assert.equal(s.balance,BigInt(Math.floor(work/8000))*UNIT);
    assert.equal(s.potato.used,work%8000);
});

test('surplus work carries across partial, critical and batch peels including fractional work', () => {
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
    assert.equal(s.manual, UNIT + batch);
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
    assert.equal(bonus.gained, 10n * UNIT);
    s.potato = newPotato(21, 'gold');
    assert.equal(click(s, () => .8).gold, 'manual');
    assert.equal(power(s), 12);
    const restored = decode(encode(s));
    advance(restored, restored.at + 60_000);
    assert.equal(power(restored), 8);
    fund(restored,100n*UNIT);
    assert.ok(buy(restored, 'granny'));
    restored.potato = newPotato(20, 'gold');
    assert.equal(click(restored, ordinary).gold, 'production');
    assert.equal(rate(restored), 345_000n);
    assert.equal(advance(restored, restored.at + 90_000), 23230000n);
    assert.equal(rate(restored), 230_000n);
    assert.equal(restored.golds, 3);
    assert.equal(restored.achievements.filter(id => id === 'goldRush').length, 1);
});

test('elapsed time integrates production across boost expiry and is independent of tick schedule', () => {
    const s = fund(createState(0), 100n * UNIT);
    assert.ok(buy(s, 'granny'));
    s.boosts.production = 21_121;
    const replay = decode(encode(s));
    advance(s, 90_999);
    for (let t = 0; t < 90_999; t += 37) advance(replay, t);
    advance(replay, 90_999);
    assert.deepEqual(replay, s);
    assert.equal(s.auto, 100n * UNIT + 230n * 90_999n + 115n * 21_121n);
    for (const now of [-1, NaN, Infinity, 70_000, 90_999]) assert.equal(advance(replay, now), 0n);
    assert.deepEqual(replay, s);
    assert.equal(advance(s, 91_999), 230_000n);
});

test('offline catchup is capped once, with upgradable limit and no unclaimed backlog', () => {
    const s = fund(createState(123), 20_000n * UNIT);
    buy(s, 'granny');
    assert.equal(offlineHours(s), 8);
    assert.equal(advance(s, s.at + 36 * HOUR), 6_624n * UNIT);
    assert.equal(advance(s, s.at), 0n);
    assert.equal(advance(s, s.at + 1000), 230_000n);
    assert.ok(buy(s, 'pantry'));
    s.starch = 1n;
    assert.ok(buy(s, 'freezer'));
    assert.equal(offlineHours(s), 18);
    s.boosts.production = s.at + 60_000;
    assert.equal(advance(s, s.at + 100 * HOUR), 14_910_900_000n);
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
        cost: 100n * UNIT, count: 0, owned: false, unlocked: true, canBuy: false,
    });
    fund(s, 100_000n * UNIT);
    assert.equal(buy(s, 'electric'), false);
    assert.equal(buy(s, 'grannyBoost'), false);
    assert.equal(buy(s, 'granny', 100), false);
    assert.equal(buy(s, 'sharp'), true);
    assert.equal(buy(s, 'sharp'), false);
    assert.equal(buy(s, 'focus'), true);
    assert.ok(quote(s,'focus').cost>220n*UNIT);
    assert.equal(s.cycle, 100_000n * UNIT);
    assert.equal(s.lifetime, s.cycle);
    assert.equal(s.balance, s.cycle - 238n * UNIT);
    assert.ok(criticalChance(s) > 0.02);
});

test('every producer uses exact ceil(base × (59/50)^n) and bulk equals sequential purchases', () => {
    for (const item of PRODUCERS) {
        const s = fund(createState(0), 10n ** 50n);
        for (const qty of [1, 10, 100, 'max']) {
            const bulk = decode(encode(s));
            const { cost, count } = quote(bulk, item.id, qty);
            assert.ok(buy(bulk, item.id, qty));
            const old = s.balance;
            for (let i = 0; i < count; i++) {
                const n = BigInt(s.producers[item.id]);
                const divisor = GROWTH.denominator ** n;
                const correct = (item.cost / UNIT * GROWTH.numerator ** n + divisor - 1n) / divisor;
                assert.equal(quote(s, item.id).cost, correct * UNIT);
                assert.ok(buy(s, item.id));
            }
            assert.equal(old - s.balance, cost);
            assert.deepEqual({...bulk,achievements:new Set(bulk.achievements)}, {...s,achievements:new Set(s.achievements)});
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
    assert.ok(quote(s, 'battalion').unlocked);
});

test('producer milestones stack with individual, global, permanent and synergy upgrades', () => {
    const s = fund(createState(0), 1_000_000n * UNIT);
    s.starch = 3n;
    assert.ok(buy(s, 'granny', 10));
    assert.equal(producerRate(s, 'granny'), 264_500n);
    assert.ok(buy(s, 'grannyBoost'));
    assert.ok(buy(s, 'logistics'));
    assert.ok(buy(s, 'efficiency'));
    assert.equal(rate(s), 5_589_000n);
    assert.equal(power(s), 1);
    assert.ok(buy(s, 'teamwork'));
    assert.equal(power(s), 1.01);
    const before = specialChance(s);
    assert.ok(buy(s, 'mutation'));
    assert.ok(specialChance(s) > before);
});

test('prestige previews use gross production, preserve history and never reward an immediate repeat', () => {
    const s = createState(0);
    assert.equal(prestige(s),0n);
    fund(s,PRESTIGE_THRESHOLD-1n);
    assert.equal(prestigeReward(s),0n);
    fund(s,1n);
    assert.equal(prestigeReward(s),6n);
    assert.ok(stage(s)<STAGES.length-1);
    buy(s,'sharp'); buy(s,'granny'); buy(s,'focus');
    s.settings.language='ru';
    s.boosts.manual=30_000;
    assert.equal(prestige(s),6n);
    assert.equal(prestige(s),0n);
    assert.equal(s.balance,0n);
    assert.equal(s.tool,0);
    assert.equal(s.upgrades.focus,0);
    assert.equal(rate(s),0n);
    assert.equal(stage(s),0);
    assert.equal(s.boosts.manual,0);
    assert.equal(s.auto,PRESTIGE_THRESHOLD);
    assert.equal(s.settings.language,'ru');
    assert.equal(s.recordCycle,PRESTIGE_THRESHOLD);
    assert.ok(buy(s,'capital'));
    assert.ok(buy(s,'crew'));
    assert.ok(buy(s,'heirloom'));
    assert.equal(s.spent,6n);
    assert.equal(s.earned,6n);
    fund(s,9n*PRESTIGE_THRESHOLD);
    assert.equal(prestige(s),18n);
    assert.equal(s.cycle,0n);
    assert.equal(s.balance,25n*UNIT);
    assert.equal(s.tool,1);
    assert.equal(s.producers.granny,1);
    assert.equal(s.starch,18n);
    assert.equal(prestige(s),0n);
    assert.equal(s.lifetime,10n*PRESTIGE_THRESHOLD);
    assert.deepEqual(decode(encode(s)),s);
});

test('long cycles pay progressively more and stage, record and extract bonuses are additive', ()=>{
    const s=createState(0);
    const amounts = [1,4,9,100,1600].map(n=>{
        fund(s,PRESTIGE_THRESHOLD*BigInt(n)-s.cycle);
        return prestigeReward(s);
    });
    assert.deepEqual(amounts,[6n,12n,18n,60n,120n]);
    s.starch=100n;
    for (const id of ['record','harvest','extract']) assert.ok(buy(s,id));
    assert.equal(prestigeReward(s),120n*BigInt(108+2*stage(s))/100n);
    const first=prestige(s);
    fund(s,PRESTIGE_THRESHOLD*1600n);
    assert.ok(prestigeReward(s)<first);
});

test('permanent perks control the transition, not reset count; discounts are rounded per unit',()=>{
    const s=fund(createState(0),10n**18n);
    s.earned=s.starch=500n;
    assert.ok(buy(s,'granny'));
    const base=rate(s);
    s.resets=500;
    assert.equal(rate(s),base);
    assert.equal(buy(s,'line1'),false);
    for(const id of ['blueprints','line1','efficiency','grannyMastery','discount','network','battalion','milestones','night']) assert.ok(buy(s,id),id);
    assert.equal(buy(s,'line2'),false);
    assert.ok(rate(s)>base);
    assert.equal(rate(s,true),rate(s)*104n/100n);
    const copy=decode(encode(s));
    assert.ok(buy(s,'granny',100));
    for(let i=0;i<100;i++) assert.ok(buy(copy,'granny'));
    assert.deepEqual({...s,achievements:new Set(s.achievements)}, {...copy,achievements:new Set(copy.achievements)});
    assert.equal(advance(s,1000,true),rate(s,true));
    const again=rate(s);
    buy(s,'muscle');
    assert.equal(rate(s),again);
    assert.equal(power(s),1.08);
});

test('every starch node has finite escalating costs, caps and spend accounting',()=>{
    const s=createState(0);
    s.earned=s.starch=1000000n;
    for (const item of PERMANENT) {
        let last=0n;
        for(let i=0;i<item.max;i++){
            const q=quote(s,item.id);
            assert.ok(q.cost>last);
            last=q.cost;
            assert.ok(buy(s,item.id));
        }
        assert.equal(buy(s,item.id),false);
    }
    assert.equal(s.spent+s.starch,s.earned);
    fund(s,PRESTIGE_THRESHOLD);
    prestige(s);
    assert.equal(prestige(s),0n);
    assert.ok(s.balance<PRESTIGE_THRESHOLD);
    assert.equal(prestige(s),0n);
    assert.deepEqual(decode(encode(s)),s);
});

test('each medal is attainable and unique with localized text and illustration', () => {
    const s = fund(createState(0), 10n**24n);
    s.manual=s.auto=s.lifetime/2n;
    s.chain=COMBO.max;
    s.clicks=s.crits=s.golds=s.specials=s.resets=1e6;
    s.earned=s.spent=100000n;
    for(const p of PERMANENT) s.permanent[p.id]=p.max;
    for(const p of PRODUCERS) s.producers[p.id]=150;
    award(s);
    award(s);
    assert.deepEqual([...s.achievements].sort(), ACHIEVEMENTS.map(item=>item.id).sort());
    for (const lang of ['en','ru']) {
        for(const {id,art:icon,medal} of [...TOOLS,...PRODUCERS,...UPGRADES,...PERMANENT,...ACHIEVEMENTS]){
            assert.ok(catalog[lang][id] && catalog[lang][id+'Desc'],id);
            assert.match(art(icon||id,medal),/^<svg/);
        }
        for(const {id} of STAGES) assert.ok(catalog[lang][id]);
    }
});

test('strict import validation, older schema migration and future schema rejection', () => {
    const s = createState(100);
    const raw = JSON.parse(encode(s));
    for (const patch of [
        { balance: '-1' }, { balance: 'NaN' }, { manual: '1' }, { starch: 1.1 },
        { auto: '1e500' }, { cycle: '2' }, { lifetime: '0'.repeat(513) },
        { tool: -1 }, { at: null }, { upgrades: ['unknown'] }, { achievements: ['first', 'first'] },
        { producers: { ...s.producers, granny: 10_001 } }, { permanent: { ...s.permanent, muscle: 31 } },
        { settings: { theme: 'bad' } }, { settings: { background: 'javascript:1' } },
        { boosts: { manual: s.at + 60_001, production: 0 } }, { remainder: 1000 }, { potato: {} },
    ]) assert.throws(() => decode(JSON.stringify({ ...raw, ...patch })));
    assert.throws(() => decode('[]'));
    assert.throws(() => decode(JSON.stringify({ ...raw, version: 4 })), { code: 'future' });
    for (const patch of [{chain:51},{lastClick:101},{earned:'-1'},{upgrades:{...s.upgrades,tempo:7}}]) {
        assert.throws(()=>decode(JSON.stringify({...raw,...patch})));
    }
});

test('large integer accounting, precise square roots and bounded formatting never use Number for money', () => {
    const n = 10n ** 350n;
    const s = fund(createState(0), n);
    assert.ok(buy(s, 'granny', 'max'));
    assert.ok(s.producers.granny > 4000 && s.balance > 0n);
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
    s.starch = s.earned = s.spent = MAX_AMOUNT;
    s.resets = s.crits = s.golds = s.specials = Number.MAX_SAFE_INTEGER;
    s.tool = TOOLS.length - 1;
    s.potato = newPotato(12, 'gold');
    const imported = decode(encode(s));
    assert.equal(click(imported, critical).gained, 1n);
    assert.ok(buy(imported, 'granny'));
    assert.ok(buy(imported, 'efficiency'));
    assert.equal(imported.spent, MAX_AMOUNT);
    assert.equal(advance(imported, HOUR), 0n);
    assert.deepEqual(decode(encode(imported)), imported);
    prestige(imported);
    assert.deepEqual(decode(encode(imported)), imported);
});
