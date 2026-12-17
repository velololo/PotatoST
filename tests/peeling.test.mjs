import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_SEED, SPECIAL, WORK } from '../src/config.mjs';
import { hitTest, newPotato, peelClick, skinSpans, progress, validPotato } from '../src/peeling.mjs';
import { renderPotato, updatePotato } from '../src/potato.mjs';
import { shape } from '../src/shape.mjs';

test('seeded normal and special potatoes take exactly WORK clicks', () => {
    for (const variant of ['normal', ...SPECIAL.variants]) {
        const potato = newPotato(2356552107, variant);
        assert.equal(hitTest(potato, 150, 150), true);
        assert.equal(hitTest(potato, 3, 5), false);
        for (let i = 0; i < WORK; i++) {
            assert.equal(progress(potato), i / WORK);
            assert.ok(validPotato(potato));
            assert.equal(peelClick(potato, 1), i === WORK - 1 ? 1 : 0);
        }
        assert.equal(progress(potato), 1);
        assert.equal(potato.carry, 0);
        assert.equal(peelClick(potato, WORK), 0);
        assert.equal(validPotato(potato), false);
    }
});

test('fractional carry survives different silhouettes and very large batches', () => {
    const p = newPotato(FIRST_SEED);
    peelClick(p, WORK - 1);
    assert.equal(peelClick(p, 3), 1);
    const q = newPotato(54, 'heart', p.carry);
    assert.equal(progress(q), 2 / WORK);
    assert.equal(peelClick(q, 1_000_000 * WORK + 1), 1_000_000);
    assert.equal(q.carry, 3 / WORK);
});

test('a saved partial potato renders identical spans and accumulates fractional work', () => {
    const p = newPotato(55, 'heart');
    peelClick(p, 1.125);
    const q = JSON.parse(JSON.stringify(p));
    assert.deepEqual(skinSpans(p),skinSpans(q));
    assert.equal(progress(p),1.125/WORK);
    assert.ok(validPotato(q));
    assert.equal(peelClick(q, 1.75), 0);
    assert.equal(progress(q),2.875/WORK);
    assert.notEqual(shape(p.seed, p.variant).path, shape(55, 'normal').path);
    assert.notEqual(shape(55, 'normal').path, shape(56, 'normal').path);
});

test('legacy pixel masks keep their remaining skin until the next potato', ()=>{
    const p = newPotato(22,'heart');
    peelClick(p,2);
    const mask = skinSpans(p);
    const old = {...p,used:shape(22,'heart').area/4,spans:mask};
    assert.ok(validPotato(old));
    assert.deepEqual(skinSpans(old),mask);
    assert.equal(peelClick(old,1),0);
    assert.equal(progress(old),3/8);
    assert.equal(peelClick(old,5),1);
});

test('invalid, inconsistent, completed, overlapping and out-of-body imports are rejected', () => {
    const p = newPotato(0);
    peelClick(p, 1);
    p.spans = skinSpans(p);
    p.used = shape(0,'normal').area / WORK;
    const { spans, used } = p;
    for (const bad of [null, [], { seed: -1 }, { seed: 2 ** 32 }, { seed: 0.1 },
        { variant: 'unknown' }, { variant: ['heart'] }, { used: used + 1 },
        { spans: [0, 1] }, { spans: null }, { spans: [spans[0]] },
        { spans: [spans[0], spans[1], ...spans] }, { carry: 1 }]) {
        assert.equal(validPotato(bad && !Array.isArray(bad) ? { ...p, ...bad } : bad), false);
    }
});

test('renderer updates only the skin mask and keeps palette separate from progress', () => {
    const p = newPotato(9, 'sprout');
    const before = renderPotato(p);
    peelClick(p, 2);
    const after = renderPotato(p, { skin: '#ff00aa', flesh: '#ef00bc' });
    assert.match(after, /#ff00aa/);
    assert.match(after, /#ef00bc/);
    updatePotato({ querySelector(selector) {
        assert.equal(selector, '.skin-mask');
        return { setAttribute(attr, d) {
            assert.equal(attr, 'd');
            assert.ok(!before.includes(d) && after.includes(d));
        } };
    } }, p);
    assert.equal(progress(p), 2 / WORK);
});
