import { WORK, SPECIAL } from './config.mjs';
import { GRID, RESOLUTION, shape } from './shape.mjs';

// A new save stores thousandths of work. Only old, partially peeled
// potatoes carry a pixel mask. Keep that mask intact until completion.
const SCALE = 1000;
const FULL = WORK * SCALE;

export function newPotato(seed, variant = 'normal', carry = 0) {
    return { seed, variant, spans: null, used: Math.min(FULL-1, Math.round(carry * FULL)) };
}

export function progress(potato) {
    return potato.used / (potato.spans ? shape(potato.seed, potato.variant).area : FULL);
}

export function skinSpans(potato) {
    if (potato.spans || !potato.used) return potato.spans;
    const view = { ...potato, used:0 };
    strip(view, Math.round(progress(potato) * shape(potato.seed, potato.variant).area));
    return view.spans;
}

export function validPotato(potato) {
    if (!potato || typeof potato !== 'object' || Array.isArray(potato)) return false;
    const { seed, variant, spans, used } = potato;
    if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) return false;
    if (variant !== 'normal' && !SPECIAL.variants.includes(variant)) return false;
    if (Object.keys(potato).length !== 4 || !Number.isInteger(used) || used < 0) return false;
    if (spans === null) return used < FULL;
    if (!used) return false;
    const original = shape(seed, variant);
    if (!Array.isArray(spans) || spans.length % 2 || !spans.length || used >= original.area) return false;
    let remaining = 0;
    for (let i = 0, j = 0; i < spans.length; i += 2) {
        const a = spans[i], b = spans[i + 1];
        if (!Number.isInteger(a) || !Number.isInteger(b) || a >= b || (i && a <= spans[i - 1])) return false;
        while (j < original.spans.length && original.spans[j + 1] <= a) j += 2;
        if (j === original.spans.length || a < original.spans[j] || b > original.spans[j + 1]) return false;
        remaining += b - a;
    }
    return used + remaining === original.area;
}

export function hitTest(potato, x, y) {
    const { spans } = shape(potato.seed, potato.variant);
    const index = Math.floor(y * RESOLUTION) * GRID + Math.floor(x * RESOLUTION);
    if (x < 0 || x * RESOLUTION >= GRID) return false;
    for (let i = 0; i < spans.length; i += 2) {
        if (index < spans[i]) return false;
        if (index < spans[i + 1]) return true;
    }
    return false;
}

// Cut a curved ribbon off the left flank. Find the boundary that consumes
// exactly the requested area, including partially peeled older saves.
const edge = Array.from({ length: GRID }, (_, y) => {
    const v = y / GRID - .5;
    return y * GRID + Math.round(GRID * (.42 * v * v - .29 * v));
});

function strip(potato, cells) {
    if (cells <= 0) return;
    const spans = potato.spans ?? shape(potato.seed, potato.variant).spans;
    let low = -GRID, high = 2 * GRID, count = 0;
    while (high - low > 1) {
        const mid = Math.floor((high + low) / 2);
        let covered = 0;
        for (let i = 0; i < spans.length; i += 2) {
            const a = spans[i], b = spans[i + 1];
            const x = edge[Math.floor(a / GRID)] + mid;
            covered += Math.max(0, Math.min(x, b) - a);
        }
        if (covered > cells) high = mid;
        else {
            low = mid;
            count = covered;
        }
    }
    const next = [];
    for (let i = 0; i < spans.length; i += 2) {
        const a = spans[i], b = spans[i + 1];
        const x = edge[Math.floor(a / GRID)] + low;
        const extra = count < cells && a <= x && x < b ? 1 : 0;
        count += extra;
        if (x + extra < b) next.push(Math.max(a, x + extra), b);
    }
    potato.spans = next;
    potato.used += cells;
}

export function peelClick(potato, power) {
    const work = Math.round(power * SCALE);
    if (!Number.isSafeInteger(work) || work <= 0 || progress(potato) >= 1) return 0;
    const sum = work + (potato.spans ? Math.min(FULL - 1, Math.round(progress(potato)*FULL)) : potato.used);
    if (sum >= FULL) {
        potato.spans = null;
        potato.used = FULL;
        potato.carry = (sum % FULL) / FULL;
        return Math.floor(sum / FULL);
    }
    if (potato.spans) {
        const area = shape(potato.seed,potato.variant).area;
        strip(potato, Math.round(sum * area / FULL) - potato.used);
    } else potato.used = sum;
    return 0;
}
