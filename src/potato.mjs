import { skinSpans } from './peeling.mjs';
import { FIRST_SEED } from './config.mjs';
import { GRID, RESOLUTION, shape, randomSource } from './shape.mjs';

const palettes = {
    normal: ['#ffda88', '#f4b65f', '#d08038'],
    gold: ['#fff8a4', '#ffcf1b', '#ef8510'],
    purple: ['#e5adfa', '#bd75c3', '#854182'],
    heart: ['#ffcb94', '#fa995e', '#d4613d'],
    cosmic: ['#b2acf7', '#9775da', '#464188'],
};
const harvest = [
    ['#ffda92', '#efac55', '#c77532'],
    ['#ffdf95', '#f9bc6d', '#da893e'],
    ['#ffce87', '#eba04d', '#c47039'],
];
const round = value => Math.round(value * 10) / 10;
const eyeColor = '#482416';

function gradient(id, palette, override) {
    const colors = override ? [override, override, override] : palette;
    return `<radialGradient id="${id}" cx=".34" cy=".27" r=".77">
        <stop stop-color="${colors[0]}"/><stop offset=".58" stop-color="${colors[1]}"/>
        <stop offset="1" stop-color="${colors[2]}"/>
    </radialGradient>`;
}

// Bake all remaining runs into a single SVG mask path, regardless of the
// number of pointer events, strokes or the size of the production batch.
function maskPath(potato) {
    const spans = skinSpans(potato);
    if (!spans) return `M0 0H${GRID}V${GRID}H0Z`;
    let path = '';
    for (let i = 0; i < spans.length; i += 2) {
        const a = spans[i];
        path += `M${a % GRID} ${Math.floor(a / GRID)}h${spans[i + 1] - a}v1H${a % GRID}Z`;
    }
    return path;
}

function smile(variant) {
    const eye = x => `<g transform="translate(${x} 149)">
        <ellipse rx="9.8" ry="12.5" fill="${eyeColor}"/>
        <ellipse cy="6" rx="6.8" ry="4.3" fill="#84401b" opacity=".58"/>
        <circle cx="-3" cy="-4" r="3.7" fill="#fffdf3"/>
        <circle cx="3" cy="3" r="1.7" fill="#fff9cd"/>
    </g>`;
    const blush = x => `<g transform="translate(${x} 167)">
        <ellipse rx="15" ry="8.5" fill="#ff7362" opacity=".76"/>
        <ellipse cy="-2" rx="12.5" ry="5.8" fill="#ff9b78" opacity=".6"/>
        <path stroke="#ffe7bc" stroke-width="2.4" stroke-linecap="round" opacity=".79" d="M-6 1l2-4m3 4 2-4"/>
    </g>`;
    return `<g transform="rotate(-3 150 156)">
        ${blush(94)}${blush(206)}
        <g class="eyes-open">${eye(109)}${eye(191)}</g>
        <g class="eyes-shut" display="none" fill="none" stroke="${eyeColor}" stroke-width="5.6" stroke-linecap="round">
            <path d="M98 154q9-17 21-4m61 0q12-13 21 4"/>
        </g>
        <path fill="${eyeColor}" d="M134 160Q134 156 138 157Q150 160 162 157Q166 156 166 160C165 185 135 185 134 160Z"/>
        <path fill="#f8857c" d="M140 168Q150 162 160 168Q151 181 140 168Z"/>
        ${variant === 'face' ? `<g fill="${eyeColor}">
            <path d="M150 154C134 141 134 169 118 159Q126 180 150 162Q174 180 182 159C166 169 166 141 150 154Z"/>
            <path d="M95 129q2-14 25-8q6 4-1 6q-18-1-24 2m110 0q-2-14-25-8q-6 4 1 6q18-1 24 2"/>
        </g>` : ''}
    </g>`;
}

function freckles(seed, variant) {
    const random = randomSource(seed ^ 0x3f582);
    const isSpace = variant === 'cosmic';
    const shade = isSpace ? '#39244e' : variant === 'purple' ? '#743252' : '#9d4c16';
    const glint = isSpace ? '#fffaff' : '#ffebaa';
    const pits = [[147, 84], [206, 71], [83, 118], [235, 113], [61, 190],
        [115, 213], [178, 229], [214, 188], [85, 247], [155, 257]];
    let art = '';
    for (const [px, py] of pits) {
        const x = px + Math.round(21 * random()) - 10;
        const y = py + Math.round(16 * random()) - 8;
        const tilt = Math.round(random() * 110 - 55);
        const scale = round(.55 + random() * .54);
        art += `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${scale})">
            <path fill="${glint}" opacity=".57" d="M-7 0Q-1-8 7 0Q0 10-7 0Z"/>
            <path fill="${shade}" opacity=".57" d="M-7 0Q-2-9 7-1Q1 6-7 0Z"/>
            <path fill="${shade}" opacity=".57" d="M-5-1Q-1-6 5-2Q1 1-5-1Z"/>
            <circle cx="9" cy="-5" r="1.9" fill="${shade}" opacity=".45"/>
        </g>`;
    }
    for (let i = 0; i < 145; i++) {
        const x = Math.round(33 + 226 * random()), y = Math.round(25 + 249 * random());
        if (x > 74 && x < 225 && y > 125 && y < 184) continue;
        const r = round(.7 + random() * 1.65);
        const lit = random() < .32;
        art += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${round(.78 * r)}" fill="${lit ? glint : shade}" opacity="${round(.16 + random() * .32)}"/>`;
    }
    return art;
}

function extras(variant) {
    if (variant === 'sprout') return `<g stroke="#57361a" stroke-linejoin="round" stroke-width="3.9">
        <path d="M163 32C152 9 170 6 190 6Q189 33 163 32Z" fill="#96c547"/>
        <path d="M162 32C159 11 140 3 122 9Q133 39 162 32Z" fill="#b9dd62"/>
        <path d="M163 35Q158 24 144 19M163 31L175 19" fill="none" stroke-linecap="round" stroke-width="3"/>
    </g>`;
    return '';
}

function stars(variant) {
    if (!['gold', 'cosmic'].includes(variant)) return '';
    const star = 'M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10Z';
    return [[165, 56, 1.2], [206, 85, .65], [95, 98, 1], [66, 195, .7], [113, 231, .7], [174, 209, 1.4]]
        .map(([x, y, s]) => `<path fill="#fffadf" d="${star}" transform="translate(${x} ${y}) scale(${s})"/>`).join('');
}

function sheen(variant) {
    if (variant === 'heart') return `<path fill="#fff7c0" opacity=".77" d="M48 91C52 66 76 48 94 55C104 64 79 63 63 87Q48 107 48 91Z"/>`;
    return `<path fill="#fff3b7" opacity=".86" d="M91 87C96 66 116 47 140 43C154 42 152 51 142 55C116 64 112 78 102 89Q89 102 91 87Z"/>
        <ellipse transform="rotate(23 87 107)" cx="87" cy="107" rx="4" ry="6.3" fill="#fff8d8" opacity=".92"/>`;
}

export function renderPotato(potato, settings = {}) {
    const { seed, variant } = potato;
    const { path } = shape(seed, variant);
    const id = 'pt-' + seed + '-' + variant;
    const skin = variant === 'normal' && seed !== FIRST_SEED ? harvest[seed % harvest.length] : palettes[variant] ?? palettes.normal;
    const shade = variant === 'cosmic' ? '#352665' : variant === 'purple' ? '#6d2451' : '#9c4516';
    const rim = (x, y, color, opacity) => `<path d="M-100-100H400V400H-100Z${path}" transform="translate(${x} ${y})"
        fill-rule="evenodd" fill="${color}" opacity="${opacity}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" class="tuber" aria-hidden="true">
        <defs>
            <clipPath id="${id}-clip"><path d="${path}"/></clipPath>
            ${gradient(id + '-skin', skin, settings.skin)}
            ${gradient(id + '-flesh', ['#fffbe0', '#fff0a5', '#f6ce69'], settings.flesh)}
            <mask id="${id}-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300">
                <path class="skin-mask" transform="scale(${1 / RESOLUTION})" fill="white" d="${maskPath(potato)}"/>
            </mask>
        </defs>
        <g clip-path="url(#${id}-clip)">
            <path d="${path}" fill="url(#${id}-flesh)"/>
            ${rim(-15, -16, '#efac29', .26)}
            <g mask="url(#${id}-mask)">
                <path d="${path}" fill="url(#${id}-skin)"/>
                ${rim(-22, -29, shade, .19)}
                ${rim(-7, -13, shade, .23)}
                ${rim(7, 9, '#fff3b4', .45)}
                ${freckles(seed, variant)}
                ${stars(variant)}
            </g>
            ${sheen(variant)}
            ${smile(variant)}
        </g>
        <path d="${path}" fill="none" stroke="#613116" stroke-width="5" stroke-linejoin="round"/>
        ${extras(variant)}
    </svg>`;
}

export function updatePotato(svgElement, potato) {
    svgElement.querySelector('.skin-mask').setAttribute('d', maskPath(potato));
}
