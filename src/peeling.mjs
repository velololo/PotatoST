import { WORK, SPECIAL, SWIPE } from './config.mjs';
import { GRID, RESOLUTION, shape } from './shape.mjs';

// Each pair [a,b) is a run of still-skinned cells on one scanline, encoded
// as y * GRID + x. No pointer events or animation timing enter the save.
export function newPotato(seed, variant = 'normal', carry = 0) {
    const potato = { seed, variant, spans: null, used: 0 };
    if (carry > 0) {
        const { area } = shape(seed, variant);
        strip(potato, Math.min(area - 1, Math.round(carry * area)));
    }
    return potato;
}

export function progress(potato) {
    return potato.used / shape(potato.seed, potato.variant).area;
}

export function validPotato(potato) {
    if (!potato || typeof potato !== 'object' || Array.isArray(potato)) return false;
    const { seed, variant, spans, used } = potato;
    if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) return false;
    if (variant !== 'normal' && !SPECIAL.variants.includes(variant)) return false;
    if (Object.keys(potato).length !== 4 || !Number.isInteger(used) || used < 0) return false;
    if (used === 0) return spans === null;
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
// exactly the requested area, even after switching from a partly swiped spud.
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

function finish(potato, quantity, carry = 0) {
    potato.spans = [];
    potato.used = shape(potato.seed, potato.variant).area;
    potato.carry = carry;
    return quantity;
}

export function peelClick(potato, power) {
    if (!Number.isSafeInteger(power) || power <= 0 || progress(potato) >= 1) return 0;
    const { area } = shape(potato.seed, potato.variant);
    const whole = Math.floor(power / WORK);
    const cells = (power % WORK) * (area / WORK);
    const sum = cells + potato.used;
    if (whole || sum >= area) return finish(potato, whole + Math.floor(sum / area), (sum % area) / area);
    strip(potato, cells);
    return 0;
}

// A moving circular brush sweeps a capsule: two discs plus the two common
// tangents. Intersect it analytically with a scanline, then round out exact
// ties. A fast segment and any collinear subdivision erase identical cells.
function capsule(x1, y1, x2, y2, radius) {
    if (y1 > y2) return capsule(x2, y2, x1, y1, radius);
    const dx = x2 - x1, dy = y2 - y1, length = Math.hypot(dx, dy);
    const shift = dy ? radius * dx / length : 0;
    const r2 = radius * radius;
    return y => {
        let left = Infinity, right = -Infinity;
        const a = y - y1, b = y - y2;
        if (Math.abs(a) <= radius) {
            const off = Math.sqrt(r2 - a * a);
            left = x1 - off;
            right = x1 + off;
        }
        if (Math.abs(b) <= radius) {
            const off = Math.sqrt(r2 - b * b);
            left = Math.min(left, x2 - off);
            right = Math.max(right, x2 + off);
        }
        if (dy && a >= shift && b <= shift) left = x1 + (a * dx - radius * length) / dy;
        if (dy && a >= -shift && b <= -shift) right = x1 + (a * dx + radius * length) / dy;
        return [Math.ceil(left - .5 - 1e-7), Math.floor(right - .5 + 1e-7) + 1];
    };
}

export function peelSwipe(potato, power, x1, y1, x2, y2) {
    if (!Number.isSafeInteger(power) || power <= 0 || progress(potato) >= 1) return 0;
    if (![x1, y1, x2, y2].every(Number.isFinite)) return 0;
    const initial = shape(potato.seed, potato.variant);
    const spans = potato.spans ?? initial.spans;
    // At base power, WORK full-length passes span even the wider variants.
    const width = initial.width * SWIPE.overlap;
    const radius = width * (power >= WORK ? 1 : power) / (2 * WORK);
    const brush = capsule(x1 * RESOLUTION, y1 * RESOLUTION, x2 * RESOLUTION, y2 * RESOLUTION, radius);
    const next = [];
    let removed = 0;
    for (let i = 0; i < spans.length; i += 2) {
        const a = spans[i], b = spans[i + 1];
        const row = Math.floor(a / GRID);
        const [left, right] = brush(row + .5);
        const from = Math.max(a, left + row * GRID);
        const to = Math.min(b, right + row * GRID);
        if (from >= to) {
            next.push(a, b);
            continue;
        }
        // An instant/batch tool still has to touch unpeeled skin.
        if (power >= WORK) return peelClick(potato, power);
        if (from > a) next.push(a, from);
        if (to < b) next.push(to, b);
        removed += to - from;
    }
    if (!removed) return 0;
    potato.spans = next;
    potato.used += removed;
    // Don't require pixel hunting around the illustrated outline.
    if (progress(potato) >= SWIPE.completion) return finish(potato, 1);
    return 0;
}
