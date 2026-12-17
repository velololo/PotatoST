import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_SEED, SPECIAL, WORK } from '../src/config.mjs';
import { hitTest, newPotato, peelClick, peelSwipe, progress, validPotato } from '../src/peeling.mjs';
import { renderPotato, updatePotato } from '../src/potato.mjs';
import { shape, RESOLUTION } from '../src/shape.mjs';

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
    assert.equal(peelSwipe(q, 1_000_000 * WORK + 1, 150, 150, 150, 150), 1_000_000);
    assert.equal(q.carry, 3 / WORK);
});

test('repeating a stroke cannot earn progress or trigger an instant tool', () => {
    const p = newPotato(18275);
    assert.equal(peelSwipe(p, 1, -8, 90, 319, 145), 0);
    const saved = JSON.stringify(p);
    assert.ok(progress(p) > 0 && progress(p) < 1);
    peelSwipe(p, 1, 319, 145, -8, 90);
    peelSwipe(p, WORK, -8, 90, 319, 145);
    assert.equal(JSON.stringify(p), saved);
    assert.equal(peelSwipe(p, WORK, 70, 190, 160, 190), 1);
});

test('one fast swipe and dense pointer samples erase the same cells', () => {
    for (const [x1, y1, x2, y2] of [[150, 30, 150, 270], [0, 100, 300, 100],
        [0, 293, 320, -2], [300, 99.3, -120, 99.2], [137, 120, 137, 120]]) {
        const quick = newPotato(FIRST_SEED), dense = newPotato(FIRST_SEED);
        peelSwipe(quick, 1, x1, y1, x2, y2);
        const x = i => x1 + (x2 - x1) * i / 60;
        const y = i => y1 + (y2 - y1) * i / 60;
        for (let i = 0; i < 60; i++) peelSwipe(dense, 1, x(i), y(i), x(i + 1), y(i + 1));
        assert.deepEqual(quick, dense);
        assert.ok(validPotato(quick));
    }
});

test('a base tool clears the starter in eight full passes and upgrades widen the stroke', () => {
    const p = newPotato(FIRST_SEED);
    for (let x = 40; x < 250; x += 30) assert.equal(peelSwipe(p, 1, x, 0, x, 300), 0);
    assert.equal(peelSwipe(p, 1, 250, 0, 250, 300), 1);
    const a = newPotato(85), b = newPotato(85);
    for (const [potato, power] of [[a, 1], [b, 2]]) peelSwipe(potato, power, 150, 0, 150, 300);
    assert.ok(progress(a) < progress(b));
});

test('all silhouettes can be swept clean with the same base effort', () => {
    for (const variant of ['normal', ...SPECIAL.variants]) {
        const p = newPotato(3454445, variant);
        const { width, left } = shape(p.seed, p.variant);
        for (let i = 0; i < WORK; i++) {
            const x = (left + (i + .5) * width / WORK) / RESOLUTION;
            assert.equal(peelSwipe(p, 1, x, 0, x, 300), i === WORK - 1 ? 1 : 0);
        }
    }
});

test('switching modes and saving mid-stroke preserve skin, partial work and seed', () => {
    const p = newPotato(55, 'heart');
    peelSwipe(p, 1, 145, 0, 145, 300);
    const q = JSON.parse(JSON.stringify(p));
    assert.ok(validPotato(q));
    assert.equal(peelClick(q, 1), 0);
    assert.ok(Math.abs((progress(q) - progress(p)) - 1 / WORK) < 1e-12);
    assert.deepEqual(shape(q.seed, q.variant), shape(p.seed, p.variant));
    assert.notEqual(shape(p.seed, p.variant).path, shape(55, 'normal').path);
    assert.notEqual(shape(55, 'normal').path, shape(56, 'normal').path);
});

test('invalid, inconsistent, completed, overlapping and out-of-body imports are rejected', () => {
    const p = newPotato(0);
    peelClick(p, 1);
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
