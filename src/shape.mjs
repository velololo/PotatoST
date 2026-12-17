import { FIRST_SEED, WORK } from './config.mjs';

// SVG units are shared by the brush, the silhouette and the pointer adapter.
export const SIZE = 300;
export const RESOLUTION = 2;
export const GRID = SIZE * RESOLUTION;

export function randomSource(seed) {
    let n = seed >>> 0;
    return () => {
        n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
        return n / 4294967296;
    };
}

// Cubic Bézier chains. A smooth seeded warp keeps the joints and their
// neighbouring control points together, so even the oddest spud has no spikes.
const oval = [
    [166, 23],
    [211, 20, 244, 47, 254, 85],
    [263, 116, 248, 134, 245, 161],
    [241, 194, 228, 219, 205, 242],
    [181, 269, 146, 282, 107, 274],
    [68, 267, 37, 237, 35, 196],
    [33, 166, 48, 142, 58, 120],
    [72, 92, 70, 71, 99, 47],
    [119, 31, 136, 25, 166, 23],
];
const heart = [
    [150, 73],
    [201, -2, 281, 50, 278, 117],
    [274, 174, 218, 234, 162, 272],
    [155, 277, 145, 277, 138, 272],
    [76, 222, 26, 179, 22, 111],
    [17, 43, 107, -2, 150, 73],
];

function contour(seed, variant) {
    const random = randomSource(seed ^ 0xcafe);
    const special = variant === 'heart';
    const giant = variant === 'giant';
    const vary = seed === FIRST_SEED || special || giant ? 0 : 1;
    const sx = giant ? 1.16 : 1 + vary * (random() * .16 - .07);
    const sy = giant ? 1.1 : 1 + vary * (random() * .12 - .08);
    const skew = vary * (random() * .38 - .16);
    const phase = random() * Math.PI * 2;
    const knots = special ? heart : oval;
    return knots.map(segment => {
        const points = [];
        for (let i = 0; i < segment.length; i += 2) {
            const x = segment[i] - 150;
            const y = segment[i + 1] - 150;
            points.push(
                Math.round(150 + x * sx + y * skew + vary * 7 * Math.sin(y / 40 + phase)),
                Math.round(150 + y * sy + vary * 6 * Math.cos(x / 39 + phase)),
            );
        }
        return points;
    });
}

function cubic(a, b, c, d, t) {
    const u = 1 - t;
    return RESOLUTION * (a * u ** 3 + 3 * b * u ** 2 * t + 3 * c * u * t ** 2 + d * t ** 3);
}

// Sample the very same curves used for SVG. Intersect each edge with the
// horizontal scanlines at cell centres. Concave rows may have several spans.
function rasterize(knots) {
    const rows = Array.from({ length: GRID }, () => []);
    let [x, y] = knots[0].map(v => v * RESOLUTION);
    for (let k = 1; k < knots.length; k++) {
        const [ax, ay] = knots[k - 1].slice(-2);
        const [bx, by, cx, cy, dx, dy] = knots[k];
        for (let i = 1; i <= 48; i++) {
            const x2 = cubic(ax, bx, cx, dx, i / 48);
            const y2 = cubic(ay, by, cy, dy, i / 48);
            const first = Math.max(0, Math.ceil(Math.min(y, y2) - .5));
            const end = Math.min(GRID, Math.ceil(Math.max(y, y2) - .5));
            for (let row = first; row < end; row++) {
                const px = x + (x2 - x) * ((row + .5 - y) / (y2 - y));
                rows[row].push(Math.min(GRID, Math.max(0, Math.ceil(px - .5))));
            }
            x = x2;
            y = y2;
        }
    }
    const spans = [];
    let area = 0;
    for (let row = 0; row < GRID; row++) {
        const xs = rows[row].sort((a, b) => a - b);
        for (let i = 0; i < xs.length; i += 2) {
            const a = row * GRID + xs[i];
            const b = row * GRID + xs[i + 1];
            if (a >= b) continue;
            if (spans.at(-1) === a && xs[i] > 0) spans[spans.length - 1] = b;
            else spans.push(a, b);
            area += b - a;
        }
    }
    // Trim at most WORK-1 hidden border cells to make each click exactly
    // representable, including carry from a previous potato.
    const extra = area % WORK;
    for (let i = 0; i < spans.length; i += 2) {
        if (spans[i + 1] - spans[i] <= extra) continue;
        spans[i] += extra;
        break;
    }
    const xs = spans.map(cell => cell % GRID);
    const left = Math.min(...xs);
    return { spans, area: area - extra, left, width: Math.max(...xs) - left };
}

const cache = new Map();

export function shape(seed, variant) {
    const key = seed + '-' + variant;
    if (!cache.has(key)) {
        const knots = contour(seed, variant);
        const path = 'M' + knots.map(points => points.join(' ')).join('C') + 'Z';
        if (cache.size >= 8) cache.delete(cache.keys().next().value);
        cache.set(key, { path, ...rasterize(knots) });
    }
    return cache.get(key);
}
