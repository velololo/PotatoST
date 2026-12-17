// Fixed artboard. Keep (426, 335) clear for the tuber even in later stages.
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const paint = id => 'url(#pts-' + id + ')';
const use = (id, x, y, scale = 1, angle = 0, opacity = 1) =>
    `<use href="#pts-${id}" opacity="${opacity}" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"/>`;
const linear = (id, colors, direction = 'x2="0" y2="1"') =>
    `<linearGradient id="pts-${id}" ${direction}>${colors.split(' ').map((color, i, a) =>
        `<stop offset="${i / (a.length - 1)}" stop-color="#${color}"/>`).join('')}</linearGradient>`;

function gingham(id, size, angle) {
    return `<pattern id="pts-${id}" patternUnits="userSpaceOnUse" width="${size}" height="${size}" patternTransform="rotate(${angle})">
        <rect width="${size}" height="${size}" fill="#fff3cd"/>
        <path d="M0 0h${size}v${size / 2}H0ZM0 0h${size / 2}v${size}H0Z" fill="#ed5448" fill-opacity=".52"/>
        <rect width="${size / 2}" height="${size / 2}" fill="#d84e3e" opacity=".8"/>
    </pattern>`;
}

function kitchenDefs() {
    const across = 'x2="1"';
    return `
    ${linear('sky', '72cfea abebfb fffdc5')}
    ${linear('hills', 'a4d977 6fc684')}
    ${linear('wall', 'edc89b ffe2b5 ffeac3 ffe9bb f9d79c')}
    ${linear('shade', '7c3e206b 7d461600')}
    ${linear('pot', 'd9653c f5955a df6c3e b84a2a', across)}
    ${linear('spoon', 'f6c575 f5be6d e5a056 c17a3c', across)}
    ${linear('steel', '749b99 a9c8ba e2ecda 97b9af 7b9991', across)}
    ${linear('milk', 'f0d7b1 fff9da fff2cc e2bf8f', across)}
    ${linear('mint', '8cb893 aed6a4 90bc88 689563', across)}
    ${linear('glass', '6f993d a5bc51 7d9d3e 557733', across)}
    ${linear('oil', 'bb952b eaca43 cba02b 7d8a2b', across)}
    ${linear('sun', 'fffeda86 ffffe53d ffffda00', 'x1="0" y1=".1" x2="1" y2=".6"')}
    ${linear('honey', 'cc8446 f7bf70 f2ac5d e69a4f')}
    ${linear('plank', 'e2944c f9c774 f7b969 e89b50')}
    ${linear('glow', 'fff4ad59 fff4ad00', 'x2="1" y2=".15"')}
    ${gingham('check', 24, 4)}${gingham('cloth', 38, -23)}${gingham('fold', 36, 24)}
    <radialGradient id="pts-wash" cx=".2" cy=".21" r=".7">
        <stop stop-color="#fffdd5" stop-opacity=".49"/><stop offset="1" stop-color="#fffdd5" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pts-contact">
        <stop stop-color="#823d19" stop-opacity=".55"/><stop offset="1" stop-color="#823d19" stop-opacity="0"/>
    </radialGradient>
    <g id="pts-puff" fill="#ffffee">
        <path d="M1 22q4-11 20-10C28-7 54-7 59 12q14-5 20 9c9 0 15 1 17 4H4Q-4 25 1 22Z"/>
        <rect x="11" y="29" width="32" height="3" rx="2" opacity=".67"/>
    </g>
    <g id="pts-bush">
        <path fill="#508f51" d="M-3-7L-1-45H2L4-6Z"/>
        <path fill="currentColor" d="M-7-16q-13 0-12-11-8-10 5-18c-1-21 25-24 27-4q12 4 7 15c11 13-7 23-19 18Z"/>
        <path fill="#fbf8a5" opacity=".47" d="M-16-41q1-3 6-5c0-14 14-17 18-9q-13-1-13 13Z"/>
        <path fill="#43784e" opacity=".3" d="M-18-25q20 3 35-20 5 7 3 11c11 13-7 23-19 18q-12 0-19-9Z"/>
    </g>
    <g id="pts-leaf" stroke="#53812c" stroke-width="2.1">
        <path d="M0 0C-17-12-17-33-4-48Q1-54 1-59Q34-25 0 0Z" fill="currentColor"/>
        <path d="M0-2Q-8-21 1-57Q25-27 0-2" stroke="none" fill="#507e2c" opacity=".36"/>
        <path d="M0-1Q-6-21 0-46M-2-29l-6-7M-2-21l8-10" fill="none" stroke="#628c32" stroke-width="1.5"/>
        <path d="M-9-24q-1-8 3-16" fill="none" stroke="#ecf888" stroke-width="2.6" opacity=".75"/>
    </g>
    <g id="pts-board" stroke="#975322" stroke-width="3">
        <path d="M-27 0q-19 0-19-17v-78q0-24 22-25h10l-1-29c-1-25 36-26 35 0l-2 29h7q24-1 24 24v78Q49 0 31 0Z" fill="#b86c32"/>
        <path d="M-32-3q-20 0-20-17v-78q0-24 22-25h10l-1-29c-1-25 36-26 35 0l-2 29h7q24-1 24 24v78Q43-3 25-3Z" fill="${paint('spoon')}"/>
        <circle cx="-4" cy="-151" r="6" fill="#f3d09a"/>
        <path d="M-37-15v-84q0-10 11-10h43q11 0 11 11v74q0 10-11 10h-38M-13-90l1 29m0 9 2 24m21-31q6-23-1-40M-25-63v28M9-21v-24" fill="none" stroke="#bb702f" opacity=".63" stroke-width="2"/>
        <path d="M-45-72v-27q0-17 16-17h11M-45-50v-10M-14-153q1-9 10-10" fill="none" stroke="#ffdf91"/>
    </g>`;
}

function gardenWindow() {
    return `
    <rect width="275" height="339" fill="${paint('sky')}"/>
    ${use('puff', 131, 46, 1.37)}${use('puff', 52, 94, .64)}${use('puff', 215, 164, .84)}
    <path d="M185 90l29-1m6 0h7M94 170h40" fill="none" stroke="#ffffea" stroke-width="4" opacity=".85"/>
    <path d="M0 259Q103 198 174 211t98 27v77H0" fill="#afdc92"/>
    <path d="M0 314Q174 190 272 203v123H0" fill="${paint('hills')}"/>
    <path d="M0 247Q146 220 272 293v36H0" fill="#c6df71"/>
    <path d="M125 245q64 1 131 42-63-25-131-42" fill="#edf696"/>
    <g color="#70b76a">
        ${use('bush', 239, 265, 1.1)}${use('bush', 215, 257, .63)}${use('bush', 188, 254, .36)}
    </g>
    <g color="#559f56">
        ${use('bush', 252, 321, 1.58)}${use('bush', 207, 334, 1.14)}${use('bush', 165, 328, .76)}
    </g>
    <path d="M125 201q25-9 45 8m-18-16h-9" fill="none" stroke-width="4" stroke="#ffffc3" opacity=".6"/>
    <path d="M143 0L0 159v74L203 0M219 0L0 245v21L231 0M265 70 72 292h50L265 127" fill="#fff" opacity=".18"/>
    <g stroke="#cea065" stroke-width="2.7">
        <path d="M103-4v133H-5v21h108v168h21V150h148v-21H124V-4" fill="#edc88d"/>
        <path d="M101-3v136H-4v13h105v185h16V146h151v-13H117V-3" fill="#fff9dc"/>
        <rect x="258" y="-18" width="35" height="353" rx="5" fill="#e1ae65"/>
        <rect x="266" y="-18" width="24" height="353" rx="5" fill="#fff1cd"/>
        <path d="M-5 341H289v19q0 6-8 6H-5Z" fill="#d99c57"/>
        <rect x="-16" y="321" width="324" height="25" rx="6" fill="#ffe5ae"/>
    </g>
    <path d="M272 0v312M0 328h300" stroke-width="6" stroke="#fff9e2" fill="none"/>
    <path d="M0 320l9-10h253l41 10" fill="#fff4cc"/>
    <path d="M0 367h288l11 22H0" fill="${paint('shade')}" opacity=".66"/>
    <g stroke="#b65c39" stroke-width="2.9">
        <path d="M-4-5h147Q98 31 96 65C88 103 54 144 32 180Q42 240 59 277q-17 13-31 6-10 12-36 6Z" fill="${paint('check')}"/>
        <path d="M-10 0h153C132 73 91 127 32 180Q15 174-10 174Z" fill="${paint('check')}"/>
        <path d="M46 0C46 75 29 141 13 171Q24 62 2 0M120 0Q82 90 23 173Q100 36 83 0M12 185l17 97-17 7Z" stroke="none" fill="#9c302a" opacity=".29"/>
        <path d="M16 170Q40 108 52-5M31 183Q69 137 86 92M15 188l13 95" stroke-width="2" fill="none" opacity=".8"/>
        <path d="M-9 166l45 7q9 2 6 13-1 7-11 6l-42-5Z" fill="#e58445"/>
        <path d="M-4 172l35 5" fill="none" stroke="#ffcb71"/>
    </g>`;
}

function basil() {
    return `
    <ellipse cx="130" cy="317" rx="83" ry="9" fill="${paint('contact')}"/>
    <g transform="translate(116 315)">
        <path d="M-20-47q-1-24-24-64M-23-64q1-18 17-44M19-52Q6-93 32-119M2-51Q-4-79-9-123M10-61Q33-88 51-94" fill="none" stroke="#578132" stroke-width="4"/>
        <g color="#7ab438">
            ${use('leaf', -23, -83, .78, -54)}${use('leaf', 5, -89, 1.03, -19)}
            ${use('leaf', 14, -81, 1.05, 29)}${use('leaf', 17,-68,.93,61)}
        </g>
        <g color="#a7ca36">
            ${use('leaf', -28,-68,.84,-80)}${use('leaf', -10,-70,1.1,-40)}
            ${use('leaf', -6,-69,.78,8)}${use('leaf', 19,-69,.78,74)}
        </g>
        <g stroke="#aa5024" stroke-width="2.8">
            <path d="M-38-48l8 40q1 7 13 8h34q10 0 13-8l8-40" fill="${paint('pot')}"/>
            <path d="M-36-46l3 11h67l3-11Z" fill="#973f24" stroke="none" opacity=".46"/>
            <rect x="-43" y="-61" width="86" height="19" rx="6" fill="${paint('pot')}"/>
            <path d="M-34-55h28m-19 25 3 11" fill="none" stroke="#ffc486" stroke-width="4"/>
        </g>
        <g color="#69a034">
            ${use('leaf', -13,-71,.77,-118)}${use('leaf', 9,-72,.83,112)}
        </g>
    </g>`;
}

function tileWall() {
    return `
    <rect width="1440" height="484" fill="${paint('wall')}"/>
    <pattern id="pts-tile" patternUnits="userSpaceOnUse" width="98" height="98" x="48" y="52">
        <rect x="1" y="1" width="96" height="96" rx="7" stroke="#d3964d" stroke-width="3" opacity=".24" fill="none"/>
        <path d="M6 48V11q0-6 7-6h73" fill="none" stroke-width="3" stroke="#fff8d5" opacity=".65"/>
    </pattern>
    <rect width="1440" height="468" fill="${paint('tile')}"/>
    <rect width="1440" height="480" fill="url(#pts-wash)"/>
    <path d="M292-10l20 9 23 350-45-45" fill="#c88534" opacity=".1"/>
    <path fill="${paint('sun')}" d="M270 0h38l434 463H528L270 120ZM268 150l308 323H455L268 260Z"/>
    <path d="M0 466v-18h1440v23" stroke="#b66a31" stroke-width="2.5" fill="#e4a654"/>
    <path d="M0 452h1440" stroke="#ffc276" stroke-width="5"/>`;
}

function jar(x, y, color, size) {
    return `
    <g transform="translate(${x} ${y}) scale(${size})" stroke="#97582d" stroke-width="2.6">
        <path d="M-29-85v12q-10 5-10 15v43q0 15 14 15h49q15 0 15-15v-43q0-12-10-15v-12" fill="${paint(color)}"/>
        <path d="M-30-76q30 10 60 0v-7h-60Z" fill="#aa683a" opacity=".34" stroke="none"/>
        <path d="M-29-48v-9q0-7 9-9M-29-39v7" fill="none" stroke="#fffde7" stroke-width="5"/>
        <rect x="-34" y="-96" width="68" height="16" rx="6" fill="${paint('spoon')}"/>
        <path d="M-25-91h20" stroke="#ffe0a6" stroke-width="3"/>
        <rect x="-20" y="-57" width="45" height="33" rx="10" fill="#fff1cd" stroke="#c28c57" stroke-width="2"/>
        <path d="M4-31q-6-21 8-20 1 11-8 12-1-11-11-8 0 9 10 10" stroke="#699448" fill="#92bb55" stroke-width="2"/>
    </g>`;
}

function kitchenShelf() {
    return `
    <path d="M598 124H1440v71H635Z" fill="${paint('shade')}" opacity=".57"/>
    <path d="M574 113h866v22H584q-10 0-10-9Z" fill="#be7134" stroke="#9e542a" stroke-width="3"/>
    <rect x="574" y="106" width="900" height="22" rx="6" stroke="#ad5b29" stroke-width="3" fill="${paint('plank')}"/>
    <path d="M584 111h849" stroke="#ffe099" stroke-width="4"/>
    <path d="M604 121h68q35-1 48 0t44 0m21-2h49m527 3h70" stroke="#ca7f3b" fill="none" stroke-width="2"/>
    ${jar(635, 105, 'milk', .77)}${jar(710, 105, 'mint', .97)}
    ${jar(1188, 105, 'milk', .84)}${jar(1270, 105, 'mint', .81)}${jar(1342, 105, 'milk', .78)}
    ${repeat(3, i => `
        <g transform="translate(825 ${104-i*29})" stroke="#a07346" stroke-width="2.5">
            <path d="M-54-43q3 27 31 36v7h47v-7q25-7 30-36" fill="${paint(i%2 === 0?'milk':'mint')}"/>
            <rect x="-57" y="-45" width="114" height="8" rx="4" fill="#edb057"/>
            <path d="M-48-32h96" stroke="#e9965d" stroke-width="4" stroke-dasharray="2 8"/>
        </g>`)}
    <path d="M0 0h1440v15H0Z" fill="${paint('shade')}" opacity=".21"/>`;
}

function utensil(x, angle, style) {
    const tools = {
        ladle: `
            <path d="M-3 62v34q0 13 13 13" fill="none" stroke-width="8"/>
            <path d="M-3 62v34q0 13 13 13" fill="none" stroke="#a7b3ad" stroke-width="4"/>
            <path d="M-8 111q4-8 23-8t21 7q-1 25-22 25t-22-24Z" fill="${paint('steel')}"/>
            <ellipse cx="14" cy="111" rx="23" ry="7" fill="#7b998d"/>
            <path d="M0 121q3 6 9 6" fill="none" stroke="#ffffdb" stroke-width="4"/>
        `,
        spatula: `
            <path d="M-5 67v19l-15 9v35q0 7 7 7h26q7 0 7-7V95L5 86V67Z" fill="${paint('spoon')}"/>
            <path d="M-10 103v22M0 103v22M10 103v22" stroke-width="4" stroke="#975a2d"/>
            <path d="M-16 120V98l11-6" fill="none" stroke="#ffdc96" stroke-width="2.5"/>`,
        spoon: `
            <path d="M-5 30v52q-1 6-7 11c-15 15-11 45 12 45 22 0 27-29 12-45q-7-7-7-11V30" fill="${paint('spoon')}"/>
            <ellipse cy="114" rx="13" ry="17" stroke="none" fill="#b56530" opacity=".55"/>
            <path d="M-11 114q0-12 9-14" stroke="#ab672e" fill="none" stroke-width="2"/>
            <path d="M-15 106q2-9 10-13M-10 125q5 7 12 6" fill="none" stroke="#ffdb8d"/>`,
    };
    return `
    <g transform="translate(${x} 170) rotate(${angle})" stroke="#87512e" stroke-width="2.8">
        <path d="M5 23 19 39l-2 53q25 26 6 50-37 12-21-46Z" transform="translate(6 0)" fill="#b5692a" stroke="none" opacity=".14"/>
        ${tools[style]}
        <rect x="-8" y="12" width="16" height="60" rx="7" fill="${paint(style === 'ladle'?'mint':'spoon')}"/>
        <path d="M-3 28v29" stroke="#ffebb5" stroke-width="3"/>
        <circle cy="20" r="3" fill="#8c5833"/>
        <path d="M0 20q10 0 6-8C5 6-8 9-7 1c1-8 11-7 11-2" stroke-width="4.3" fill="none"/>
    </g>`;
}

function kitchenRack() {
    return `
    <path d="M656 172h775" stroke="#905127" stroke-width="12"/>
    <path d="M656 169h775" stroke="#efaf61" stroke-width="6"/>
    ${[638, 1440].map(x => `
        <g transform="translate(${x} 170)" stroke="#874822" stroke-width="2.8">
            <rect x="-8" y="-18" width="27" height="36" rx="10" fill="${paint('honey')}"/>
            <circle cx="7" cy="0" r="6" fill="#a9632e"/>
            <path d="M-1 6v-13" stroke="#ffdb90"/>
        </g>`).join('')}
    ${utensil(673, 6, 'spoon')}${utensil(725, -4, 'spatula')}${utensil(779, 3, 'ladle')}
    ${utensil(1396, 8, 'spatula')}`;
}

function boards() {
    return `
    <ellipse cx="743" cy="471" rx="132" ry="18" fill="${paint('contact')}"/>
    ${use('board', 737, 475, .92, 3)}
    ${use('board', 685, 473, .72, -12)}
    ${use('board', 1392, 470, 1, 7)}`;
}

function boardsGrain(x, y, scale) {
    return `
    <g transform="translate(${x} ${y}) scale(${scale} ${Math.abs(scale)})" fill="none" stroke-width="2">
        <path d="M-71 7q16-2 25-2c38-2 26-9 61-9q44-2 68 3t60 2h45M-105 17q31 3 50-1c35-4 42-7 61-3q28 7 38 6h32M54 10q45 2 62 0l38-1M-108-8l95-4" stroke="#b2561d" opacity=".41"/>
        <path d="M-42 9q20-1 25-4c33-15 62 3 93 1m-56 7q10 3 28 3m51-13h46" stroke="#ffe493" opacity=".77"/>
        <path d="M-10 6q14-10 45-1-12 8-45 1Z" stroke="#bb6626" opacity=".54"/>
        <ellipse cx="9" cy="6" rx="8" ry="1.7" fill="#c96f2d"/>
    </g>`;
}

function countertop() {
    const edges = [464, 498, 547, 613, 697, 824];
    return `
    <rect y="464" width="1440" height="276" fill="${paint('honey')}"/>
    ${edges.slice(0, -1).map((y, i) => {
        const height = edges[i+1]-y;
        return `
        <rect y="${y}" width="1440" height="${height}" fill="${paint('plank')}" opacity="${.78-i*.04}"/>
        <path d="M0 ${y+4}H1440" stroke="#ffda87" stroke-width="${3+i*.55}"/>
        <path d="M0 ${y}H1440M${[510,315,654,320,273][i]} ${y} l${[-7,-31,17,-57,-126][i]} ${height} M${[167,820,136,864,82][i]} ${y}l${[-31,48,-53,67,-168][i]} ${height}" stroke="#aa5625" stroke-width="${2.5+i*.32}" fill="none" opacity=".87"/>
        <path d="M0 ${y+8} q102 6 197 1t192 0h130m122-1q71 1 124 6h127M21 ${y+height-5}q61-2 107 0t158-1m295 0h155m7-1 147-1" fill="none" stroke="#ad5823" stroke-width="2.2" opacity=".31"/>`;
    }).join('')}
    <rect y="463" width="1440" height="30" fill="${paint('shade')}" opacity=".72"/>
    ${boardsGrain(184, 514, .82)}${boardsGrain(730, 518, -.9)}
    ${boardsGrain(33, 569, 1.07)}${boardsGrain(628, 573, -.9)}
    ${boardsGrain(279, 646, -1.32)}${boardsGrain(827, 659, 1.1)}
    ${boardsGrain(617, 723, 1.35)}${boardsGrain(204, 732, .89)}
    ${boardsGrain(1380, 568, -1.22)}${boardsGrain(1440, 725, -2)}
    <path d="M0 476h93l272 261H83L0 660Z M103 476h110l277 261h-95Z" fill="${paint('glow')}"/>
    <path d="M44 526h75m20 7h137m116 53h104M157 594q57-7 130-5m21 0h13M656 600h171m-737 79h85m438-5h147m-29 49h129" stroke="#ffe199" stroke-width="3" fill="none" opacity=".7"/>`;
}

function towel() {
    return `
    <path d="M-5 552l70-5q17 0 25 7l154 170q2 5 0 10l-18 17H-5" fill="#994513" opacity=".26"/>
    <g stroke="#ad4e2f" stroke-width="2.8">
        <path d="M-8 548l67-10q10 0 17 7l158 176q5 6 1 13l-21 7H-8" fill="${paint('cloth')}"/>
        <path d="M-7 576l51-26q10-6 23 1l14 3 157 173L93 749H-8" fill="${paint('fold')}"/>
        <path d="M-4 604q95-44 97-34l126 161-55 28H-5" stroke="none" fill="#923125" opacity=".27"/>
        <path d="M-8 594l58-33q20-12 40 4l128 162q6 9-6 14H-8Z" fill="${paint('cloth')}"/>
        <path d="M77 559l51 78q10 12 16 15l41 74 9 23h21Z" stroke="none" fill="#b33831" opacity=".26"/>
        <path d="M-7 605l66-39q14-6 25 5l128 163" fill="none" stroke="#fff5ce" stroke-width="2" stroke-dasharray="6 5"/>
        <path d="M12 622q68-33 86-12-7-24-34-17t-52 29M0 709q48-20 91-25l-91 8" stroke="none" fill="#8d2b24" opacity=".21"/>
        <path d="M-2 620q64-41 88-26M3 684l69-8" fill="none" stroke="#fff8d8" opacity=".52" stroke-width="6"/>
    </g>
    <ellipse cx="139" cy="670" rx="76" ry="20" fill="${paint('contact')}"/>
    <g color="#88b63c">
        ${use('leaf',133,665,1.14,55)}${use('leaf',130,666,1.08,-38)}
    </g>
    <g color="#aacc3b">${use('leaf',133,667,.81,98)}</g>
    <path d="M134 662l-20 26" stroke="#497631" stroke-width="5"/>`;
}
function kitchen(stage) {
    return `
    ${tileWall()}${gardenWindow()}${basil()}${kitchenShelf()}${kitchenRack()}
    ${countertop()}${boards()}
    ${stage === 2 ? use('sack',53,483,.88,-4)+use('sack',142,488,1.08,4)+use('basin',90,518,.75) :
        stage === 1 ? use('basin',109,494) : cruet()}
    ${towel()}${peels()}`;
}

function cruet() {
    return `
    <ellipse cx="92" cy="480" rx="88" ry="15" fill="${paint('contact')}"/>
    <g transform="translate(52 480)" stroke="#687236" stroke-width="2.7">
        <path d="M-25-37C-51-40-54-80-9-77V-67Q-40-68-22-45Z" fill="${paint('glass')}"/>
        <path d="M-12-97v29C-12-58-34-62-34-37v22q0 15 15 15h38q15 0 15-15v-22C34-61 12-58 12-68v-29Z" fill="${paint('glass')}"/>
        <path d="M-28-39q27 3 56 0v24q0 9-9 9h-38q-9 0-9-9Z" fill="${paint('oil')}" stroke="#c49122"/>
        <path d="M-10-88l-2-15q0-4 3-4H9q4 0 3 4l-2 15" fill="${paint('spoon')}" stroke="#955729"/>
        <rect x="-16" y="-97" width="32" height="10" rx="4" fill="${paint('glass')}"/>
        <path d="M-19-53q-7 4-7 11v9m0 7v4m20-46v-11" fill="none" stroke="#fff9bf" stroke-width="4"/>
    </g>
    <g transform="translate(114 487)" stroke-width="2.4" stroke="#bc8045">
        <path d="M-26-26Q-32-3-15 0H19Q33-3 27-26Z" fill="${paint('milk')}"/>
        <ellipse rx="27" ry="7" cy="-26" fill="#db995e"/>
        <path d="M-22-26q4-6 10-6 14-14 30 3l4 4q-18 7-44-1Z" stroke="none" fill="#fffae6"/>
        <path d="M-21-15q0 6 4 8" stroke="#fffae6" fill="none" stroke-width="4"/>
    </g>
    <g fill="#fff5ce">
        <circle cx="158" cy="482" r="2.4"/><circle cx="164" cy="489" r="2"/>
        <circle cx="177" cy="484" r="1.8"/><circle cx="107" cy="469" r="1.2"/>
    </g>`;
}

function peels() {
    return `
    <g transform="translate(735 631) rotate(-8)" stroke="#a95725" stroke-width="2.7">
        <ellipse cx="1" cy="4" rx="77" ry="12" stroke="none" fill="${paint('contact')}"/>
        <path d="M-58-7q12 20 47-5C4-22 8-2 21 3q20 10 36-19l-15-6q-8 17-17 13C18-12 5-44-25-20Q-44-1-58-7Z" fill="#da8340"/>
        <path d="M-47-4q14-3 25-16C-7-33 5-29 12-21Q0-29-12-12q-23 13-35 8ZM26 5q8-2 15-26 7-9 17-4l8 6q-8-4-11 5Q42 11 26 5Z" fill="#ffe59c"/>
        <path d="M-37-4l4-1M6-15l3 5m10 5 3 3" fill="none" stroke="#f8b96c"/>
        <g transform="translate(21 44) rotate(-19)">
            <ellipse cx="11" cy="6" rx="42" ry="9" stroke="none" fill="${paint('contact')}"/>
            <path d="M-27 4C-9-23 18-12 37 4Q13 1 4 5q-10 5-31-1Z" fill="#e58e41"/>
            <path d="M-27 4Q10 1 7-9q14-1 30 13-12-2-30 2-23 5-34-2Z" fill="#ffe59c"/>
        </g>
        <circle cx="-28" cy="16" r="2" fill="#c47a2c"/>
        <circle cx="-17" cy="13" r="1" fill="#c47a2c"/>
    </g>`;
}

function harvestDefs() {
    return `
    ${linear('sack-color', 'd39958 eab977 ffdda6 ecad65 b36b43', 'x2="1"')}
    ${linear('basin-color', '66aaa1 a8dfcc 76c0b9 3a9290', 'x2="1"')}
    <g id="pts-crop">
        <path d="M-31-2C-29-23-16-25 7-26 38-27 45 12 16 22-4 31-37 23-31-2Z" stroke="#9e552a" stroke-width="2.5" fill="${paint('spoon')}"/>
        <path d="M-24-9q6-10 16-10" fill="none" stroke="#ffe0a6" stroke-width="5"/>
        <path d="M16-12l3 1M-5-5h2M-19 6l1-2m24 7 3 1" stroke="#bb6e38" stroke-width="3.9"/>
    </g>
    <g id="pts-basin">
        <ellipse cy="2" rx="123" ry="16" fill="${paint('contact')}"/>
        <ellipse cy="-58" rx="91" ry="17" stroke="#286958" fill="#51887e"/>
        ${use('crop', -30, -85, .91, 20)}${use('crop', 23, -84, 1, -21)}
        ${use('crop', -57, -61, .94, 29)}${use('crop', -2, -60)}${use('crop', 55, -62, 1, -14)}
        <g stroke="#386861" stroke-width="3">
            <path d="M-89-56Q-84-1-42 0H42Q84-1 89-56Z" fill="${paint('basin-color')}"/>
            <path d="M-89-58Q0-38 89-58Q96-66 94-60V-49Q96-33 0-33T-96-49V-60Q-96-65-89-58Z" fill="${paint('milk')}"/>
            <path d="M-68-34q6 12 17 17" stroke="#ecffea" stroke-width="6" fill="none"/>
        </g>
    </g>
    <g id="pts-sack">
        <ellipse cy="3" rx="103" ry="13" fill="${paint('contact')}"/>
        <path d="M-49-91q-12-23 2-24 47-11 91 0 12 3 5 23Z" fill="#9e683d"/>
        ${use('crop', -24,-116,.92,25)}${use('crop', 23,-111,.87,-17)}${use('crop', 1,-97,.92,-30)}
        <g stroke="#8f502d" stroke-width="3">
            <path d="M-45-102Q-91-8-54-2T46 0Q82-7 45-102Z" fill="${paint('sack-color')}"/>
            <path d="M-52-108Q0-89 52-108Q63-99 54-89Q1-69-54-89Q-62-104-52-108Z" fill="${paint('sack-color')}"/>
            <path d="M-51-95q50 14 104 0M-54-15Q-69-19-45-84" stroke="#b87741" stroke-dasharray="6 6" fill="none"/>
            <path d="M-44-84l9 15m74-12L32-67m-84 30 14 14m92-31L41-28m2 18 13-13" opacity=".54" fill="none"/>
        </g>
        <g stroke="#a85a30" stroke-width="3" fill="none" opacity=".85">
            <ellipse cy="-42" rx="26" ry="23"/>
            <path d="M-15-40q4-16 21-12 13 2 7 15c-5 10-31 13-28-3ZM-6-44h1m11 2h1m-13 6h1"/>
        </g>
    </g>`;
}

// The farm becomes a packing house. The same sacks and tubers go on the belt.
function depot() {
    function pallets(x) {
        return `<g transform="translate(${x} 0)">
            ${repeat(3, i => {
                const y = 110 + 165 * i;
                return `
                <path d="M-25 ${y-32}h228v39h-228Z" fill="#7e6242"/>
                ${use('sack', 45, y, .94, -4)}${use('sack', 140, y, 1, 3)}
                <rect x="-32" y="${y}" width="246" height="23" rx="3" stroke="#975423" stroke-width="3" fill="${paint('plank')}"/>
                <rect x="-32" y="${y+23}" width="246" height="16" fill="${paint('shade')}"/>`;
            })}
            ${[-22,185].map(x => `
                <rect x="${x}" y="-18" width="27" height="486" rx="3" fill="${paint('steel')}" stroke="#476865" stroke-width="3"/>
                ${repeat(13, i => `<circle cx="${x+14}" cy="${i*36+14}" r="3" fill="#617878"/>`)}`).join('')}
        </g>`;
    }
    return `
    ${linear('timber', 'c1895c f2c585 f2c788 e9aa70')}
    <rect width="1440" height="480" fill="${paint('timber')}"/>
    <rect width="1440" height="156" fill="${paint('sky')}"/>
    ${use('puff',288,60,1.9)}${use('puff',515,33)}
    ${repeat(15, i => `
        <path d="M${96*i} 0v138" stroke="#749fa4" stroke-width="11"/>
        <path d="M${96*i} 140v350" stroke="#b37c4a" stroke-width="5"/>
        <path d="M${96*i+6} 140v350" stroke="#ffdfa1" stroke-width="5"/>`)}
    <path d="M0 130h1440v25H0Z" fill="${paint('honey')}" stroke="#91502c" stroke-width="3"/>
    <path d="M242 5h149L734 466H573ZM415 5h55l345 461h-75Z" fill="#fffbc4" opacity=".23"/>
    ${pallets(14)}${pallets(645)}${pallets(1239)}
    ${countertop()}
    ${use('sack',14,510,1.42,-3)}${use('sack',123,506,1.19,7)}
    ${use('basin',726,505,.96,-1)}
    ${towel()}${peels()}`;
}

function factoryDefs() {
    return `
    ${linear('bay', '658590 a8c6c2 dee6c5 a0c4c0')}
    ${linear('pipe', '587983 a8c2bb dcebd9 86aeae 5e8081')}
    ${linear('chassis', 'c17330 ffbb57 f9a43c df792d')}
    ${linear('steel-table', '618993 afcbcd b8d5d4 cde2db 90b4b8')}
    <pattern id="pts-caution" patternUnits="userSpaceOnUse" width="40" height="28">
        <rect width="40" height="28" fill="#ffc549"/>
        <path d="M-18 28L0 0h19L1 28ZM22 28L40 0h19L41 28Z" fill="#374b4c"/>
    </pattern>
    <g id="pts-bolt">
        <circle cy="1" r="6" fill="#e0e9ce"/>
        <circle cy="-1" r="6" fill="#55717a"/>
        <path d="M-2 2l4-5" stroke="#bcd1cc" stroke-width="2.5"/>
    </g>
    <g id="pts-meter">
        <circle cy="4" r="51" fill="#526972"/>
        <circle r="49" fill="${paint('pipe')}" stroke="#3b5961" stroke-width="3"/>
        <circle r="39" fill="#fff2c9" stroke="#355760" stroke-width="3"/>
        <path d="M-30 3a30 30 0 0 1 43-30" fill="none" stroke="#96c557" stroke-width="8" stroke-dasharray="2 7"/>
        <path d="M21-21q10 10 10 23" fill="none" stroke="#e25d38" stroke-width="8" stroke-dasharray="2 7"/>
        <path d="M-5-2l28-11L1 5Z" fill="#d45130"/>
        <circle r="7" fill="#3e5b61"/>
        <rect x="-13" y="12" width="26" height="11" rx="4" fill="#42575d"/>
    </g>
    <g id="pts-lamp">
        <path d="M-23 0v-24a23 23 0 0 1 46 0v24Z" stroke="#833d2c" fill="#ed6044" stroke-width="3"/>
        <path d="M-13-15v-7q0-12 12-15" stroke="#fff491" stroke-width="6" fill="none"/>
        <rect x="-33" y="-8" width="66" height="15" rx="6" fill="${paint('steel')}" stroke="#345863" stroke-width="3"/>
    </g>
    <g id="pts-belt">
        <rect x="-9" y="393" width="242" height="82" rx="13" fill="#537681" stroke="#2e5062" stroke-width="4"/>
        <rect x="-39" y="365" width="285" height="59" rx="29" fill="#6c8184" stroke="#304753" stroke-width="5"/>
        ${repeat(5, i => `
            <circle cx="${i*48+19}" cy="395" r="19" fill="${paint('pipe')}" stroke="#3a555e" stroke-width="3.5"/>
            ${use('bolt',i*48+19,395,.95)}`)}
        <rect x="-5" y="436" width="236" height="17" fill="${paint('caution')}"/>
        ${use('crop',26,339,1.05,16)}${use('crop',107,341,1,-7)}${use('crop',183,339,1.05,-14)}
    </g>`;
}

function workshop() {
    return `
    <path d="M0 252V122H189l25 16v102l-63 28v22H72v-22Z" fill="#577781" stroke="#315765" stroke-width="4"/>
    <path d="M0 111H171l22 18v104l-50 26v14H78v-14L0 233Z" fill="${paint('chassis')}" stroke="#824124" stroke-width="4"/>
    <rect x="-14" y="137" width="207" height="79" rx="6" fill="#426669" stroke="#2a5357" stroke-width="3"/>
    ${use('crop',30,191)}${use('crop',95,185,1,-17)}${use('crop',155,194,1,39)}
    <path d="M42 138l-55 77h38l55-77Zm58 0-55 77h10l55-77Z" fill="#e8fff5" opacity=".22"/>
    ${use('lamp',95,110,1.06)}
    ${use('meter',731,153,1.4)}
    <path d="M718 255q0 51 24 68" stroke="#507c80" stroke-width="15"/>
    <rect x="666" y="228" width="129" height="61" rx="10" fill="#658590" stroke="#2a5357" stroke-width="4"/>
    ${repeat(4, i => `<circle cx="${689+i*27}" cy="256" r="9" fill="${i<3?'#bce993':'#ed7657'}" stroke="#214452" stroke-width="3"/>`)}`;
}

function gripper() {
    return `
    <g stroke="#38555c" stroke-width="4">
        <path d="M69 120l39 196" stroke-width="75"/>
        <path d="M69 120l39 196" stroke="#e59632" stroke-width="66"/>
        <path d="M52 157l26 133" stroke="#ffcc57" stroke-width="12"/>
        <path d="M78 120L213 173" stroke-width="72"/>
        <path d="M78 120L213 173" stroke="#f59e37" stroke-width="64"/>
        <path d="M114 115l74 28" stroke="#ffdc70" stroke-width="9"/>
        <path d="M69 132Q17 85-9 204" stroke-width="13" fill="none"/>
        <path d="M199 170q4-84-120-75" stroke-width="11" fill="none"/>
        <path d="M156 260l41-62h37l18 42-11 38" stroke-width="22" fill="none"/>
        <path d="M156 260l41-62h37l18 42-11 38" stroke="#a9c5c7" stroke-width="14" fill="none"/>
        ${use('crop',206,258,1.21,-25)}
        ${[[71,122,50],[211,172,33],[107,341,54]].map(([x,y,r]) => `
            <circle cx="${x}" cy="${y}" r="${r}" fill="${paint('pipe')}"/>
            <circle cx="${x}" cy="${y}" r="${r*.6}" fill="${paint('chassis')}"/>
            ${use('bolt',x,y,1.9)}`).join('')}
    </g>`;
}

function factory(stage) {
    return `
    <rect width="1440" height="495" fill="${paint('bay')}"/>
    ${repeat(6, i => `<g transform="translate(${i*244} 0)">
        <rect x="3" y="13" width="241" height="488" rx="19" stroke="#416472" stroke-width="5" opacity=".42" fill="none"/>
        ${use('bolt',20,73)}${use('bolt',225,73)}${use('bolt',20,447)}${use('bolt',225,447)}
    </g>`)}
    <path d="M0 11H1440V52H0Z" stroke="#3d6270" stroke-width="4" fill="${paint('pipe')}"/>
    ${repeat(8, i => `<rect x="${i*202+46}" width="26" height="66" rx="5" stroke="#345062" stroke-width="4" fill="${paint('steel')}"/>`)}
    <path d="M608 0H800V458H685V282q0-59-77-160" opacity=".16" fill="#2c505f"/>
    <path d="M726 30v374M1336 30v374" stroke="#35606f" stroke-width="34"/>
    <path d="M726 30v374M1336 30v374" stroke="#92b9b8" stroke-width="25"/>
    ${stage === 4 ? workshop() : gripper() + use('lamp',725,130,1.8) + use('meter',725,223,1.45)}
    ${use('belt',0,0)}${use('belt',642,0)}${use('belt',1222,0)}
    ${deck(false)}${peels()}`;
}

function deck(space) {
    const shine = space ? '#89eafd' : '#f1fbd9';
    const metal = space ? '#334e86' : '#678c95';
    return `
    <rect y="465" width="1440" height="278" fill="${paint(space ? 'deck' : 'steel-table')}"/>
    <path d="M0 466H1440M0 579H1440M0 696H1440M267 467L105 739M614 467l186 272M1224 467l151 272" stroke="${metal}" stroke-width="5"/>
    <path d="M0 472H1440M0 584H1440M0 701H1440M269 471L106 749M613 477l186 272M1222 479l151 272" stroke="${shine}" stroke-width="2.5" opacity=".64"/>
    <path d="M0 466h120L0 675M150 466h39L0 711v-29Z" fill="${shine}" opacity=".21"/>
    ${repeat(5, i => `<rect x="${i*315+23}" y="485" width="191" height="8" rx="4" fill="${shine}" opacity=".65"/>`)}
    ${[20,678,1410].map(x => use('bolt',x,561,1.3)).join('')}
    ${[20,175,781,1410].map(x => use('bolt',x,673,1.4)).join('')}`;
}

// Orbital, planetary, intergalactic and singularity views through one porthole.
function spaceDefs(stage) {
    const cosmos = ['182959 374586 5fd1fc','1f215d 703981 ffbc89','191045 583795 9d65ce','100c26 311047 6b215c'];
    return `
    ${linear('night', cosmos[stage-6])}
    ${linear('deck', '1d2c54 4b5e98 5674b8 475d9a 2d4174')}
    ${linear('panel', '5a78ac 3d548a 344578')}
    ${linear('world', '54d5fa 3ca7ef 3c5fc7')}
    <radialGradient id="pts-corona">
        <stop stop-color="#fffcc5"/><stop offset=".45" stop-color="#ff974b"/>
        <stop offset=".63" stop-color="#ff5535" stop-opacity=".3"/><stop offset="1" stop-color="#f2738a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pts-cloud">
        <stop stop-color="#ffffce"/><stop offset=".15" stop-color="#ffc0f1"/>
        <stop offset=".43" stop-color="#ea6cff" stop-opacity=".7"/><stop offset="1" stop-color="#bb54ff" stop-opacity="0"/>
    </radialGradient>
    <g id="pts-comet" fill="#ffffec">
        <path d="M-1 0Q-10-2-2-9L80-43Z" opacity=".39"/>
        <circle cx="-2" cy="-4" r="4"/>
    </g>
    <path id="pts-star" d="M0-15Q2-1 11 0Q1 2 0 15Q-2 2-11 0Q-2-1 0-15Z" fill="#ffffe1"/>
    <g id="pts-satellite" stroke="#313e71" stroke-width="2.7">
        <path d="M-84 0H84" stroke="#c6d9fc" stroke-width="8"/>
        ${[-86, 33].map(x => `<g transform="translate(${x} -16)">
            <rect width="53" height="32" fill="#3c70ac" rx="4" stroke="#86d5f7"/>
            <path d="M18 0v32M35 0v32M0 16h53" stroke="#a1ddff" stroke-width="2"/>
        </g>`).join('')}
        <rect x="-20" y="-25" width="40" height="51" rx="5" fill="${paint('pipe')}"/>
        <rect x="-7" y="-10" width="14" height="26" rx="3" fill="#fcb25a"/>
        <path d="M30-41C30-6-30-6-30-41Z" fill="#b3d2ee"/>
        <path d="M-30-41H30M0-42v-15" stroke="#e5f7ff"/>
        <circle cy="-56" r="6" fill="#ff8565"/>
    </g>`;
}

function orbital() {
    return `
    <path d="M0 214Q245 238 397 480H0Z" fill="${paint('world')}" stroke="#98ffff" stroke-width="9"/>
    <path d="M0 254Q67 239 93 284l-16 7 28 14q22 17-28 25l10 23-22 8 8 17-26 3-5-29-24-9-18-1ZM124 297l43 5 41 36-32 19 24 16 15 31q-33 42-58-3l-22-13-7-36 6-21ZM224 391l52-16 39 40-28 17-26-8Z" fill="#86cc81"/>
    <path d="M0 221Q244 253 390 480M0 314q82 9 135 51m-89 3q60 11 97 41m91-25q21 4 57 34m-170-148 32 19" fill="none" stroke="#edffff" stroke-width="8" opacity=".73"/>
    ${use('satellite',148,132,1.21,-25)}
    ${use('satellite',663,250,.77,25)}`;
}

function potatoPlanet() {
    return `
    <g transform="translate(144 213) rotate(-23)">
        <circle r="219" fill="${paint('corona')}" opacity=".57"/>
        <ellipse rx="159" ry="33" fill="none" stroke="#ffe897" stroke-width="18"/>
        ${use('crop',0,0,3.8)}
        <path d="M-159 0a159 33 0 0 0 318 0" fill="none" stroke="#ffedb9" stroke-width="18"/>
        <path d="M-177 4a177 42 0 0 0 354 0" fill="none" stroke="#ffd693" stroke-width="3"/>
    </g>
    ${use('crop',236,343,.98,36)}${use('crop',46,84,.58,11)}${use('crop',637,246,.85,60)}
    ${use('satellite',710,130,.93,-16)}`;
}

function galaxy(x, y, scale, angle) {
    return `
    <g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale} ${scale*.58})">
        <circle r="215" fill="${paint('cloud')}"/>
        ${repeat(3, i => `<g transform="rotate(${i*120})">
            <path d="M-4-8C39-79 129-42 130 27 131 93 62 161-20 174 135 119 117-74-4-8Z" fill="#fbacd8" opacity=".47"/>
            <path d="M0-5C91-83 187 42 68 139" stroke="#ffd2ff" stroke-width="4" stroke-dasharray="11 4 3 12" fill="none" opacity=".8"/>
        </g>`)}
        <circle r="89" fill="${paint('cloud')}"/>
        <circle r="10" fill="#fff3d4"/>
    </g>`;
}

function singularity() {
    return `
    <g transform="translate(135 222) rotate(-22)">
        <circle r="216" fill="${paint('corona')}"/>
        <ellipse rx="221" ry="52" stroke="#e77552" stroke-width="6" fill="none"/>
        <ellipse rx="198" ry="45" stroke="#ffc866" stroke-width="18" fill="none"/>
        <circle r="89" fill="#140b2e" stroke="#ffba46" stroke-width="13"/>
        <circle r="89" fill="#0b0615" stroke="#fffacc" stroke-width="6"/>
        <path d="M-195 0a195 41 0 0 0 390 0" stroke="#fc8a59" stroke-width="19" fill="none"/>
        <path d="M-196 0a196 42 0 0 0 392 0" stroke="#fff9c1" stroke-width="6" fill="none"/>
        <path d="M-174 0q1 23 71 27M-109-35Q-170-30-183-8M95 44l31-5" stroke="#ffd897" stroke-width="4" fill="none"/>
        ${use('crop',143,44,.52,30)}${use('crop',184,20,.36,20)}
    </g>`;
}

function consolePanel(x) {
    return `
    <g transform="translate(${x} 335)" stroke="#213565" stroke-width="4">
        <path d="M-105 49l16-40q4-9 13-9H76q9 0 13 9l16 40v84h-210Z" fill="${paint('panel')}"/>
        <rect x="-88" y="12" width="176" height="94" rx="9" fill="#2d4d7b"/>
        <rect x="-76" y="24" width="152" height="50" rx="5" stroke="#71c5d3" fill="#163562"/>
        <path d="M-61 53h18l7-21 7 31 5-11h29m8 0h8M32 36h27M32 48h16M32 60h25" stroke="#7eeef1" stroke-width="3" fill="none"/>
        ${repeat(4, i => `<rect x="${i*39-71}" y="84" width="25" height="11" stroke="none" fill="${i<2?'#8ce9d0':'#ffaf70'}" rx="4"/>`)}
    </g>`;
}

function cosmos(stage) {
    return `
    <rect width="1440" height="487" fill="${paint('night')}"/>
    <g fill="#e1eeff">
        ${repeat(93, i => `<circle cx="${(29*i*i+139*i+17)%1423}" cy="${(187*i+31)%452}" r="${1+i%3*.55}"/>`)}
    </g>
    ${[[42,136],[213,243],[580,110],[355,166],[252,88],[729,180],[68,286],[642,295],[1348,90],[1420,314]].map(([x,y],i) =>
        use('star',x,y,i%2 ? .89 : .58)).join('')}
    ${use('comet',573,157,.85)}${use('comet',659,138,.62)}
    ${stage === 6 ? orbital() : stage === 7 ? potatoPlanet() : stage === 8 ?
        galaxy(135,194,1.16,-29)+galaxy(724,228,.76,26)+use('satellite',632,105,.65,19) :
        galaxy(725,165,.68,24)+singularity()}
    <path d="M0 443V222l44 159h746l60-221h360l80 221h110l40-159v242H0Z" fill="${paint('panel')}" stroke="#1b2f57" stroke-width="7"/>
    <path d="M30 405h750M1280 405h148" stroke="#9de9ec" stroke-width="8"/>
    ${consolePanel(86)}${consolePanel(745)}${consolePanel(1370)}
    ${deck(true)}${peels()}`;
}

export function scene(stage = 0) {
    const draw = stage < 3 ? kitchen : stage === 3 ? depot : stage < 6 ? factory : cosmos;
    return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="100%" height="100%" viewBox="0 0 1440 740" preserveAspectRatio="none" stroke-linecap="round" stroke-linejoin="round">
        <defs>
            ${kitchenDefs()}
            ${stage ? harvestDefs() : ''}
            ${stage >= 4 ? factoryDefs() : ''}
            ${stage >= 6 ? spaceDefs(stage) : ''}
        </defs>
        ${draw(stage)}
    </svg>`;
}
