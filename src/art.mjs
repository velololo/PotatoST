// Original 96-unit shop illustrations. No global SVG definitions or IDs are
// shared between instances, so a tool can appear in the HUD and shop at once.
const ink = '#542e21';
const white = '#fffdf0';
const silver = '#d7e3ea';
const steel = '#819db4';
const gold = '#ffbd31';

const edge = (width, color = ink) => width ? ` stroke="${color}" stroke-width="${width}"` : '';
const path = (fill, d, width = 0, color) => `<path fill="${fill}" d="${d}"${edge(width, color)}/>`;
const shape = (fill, d, width = 4) => path(fill, d, width);
const line = (color, width, d) => path('none', d, width, color);
const dot = (x, y, r, fill, width = 0, color) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${edge(width, color)}/>`;
const box = (x, y, w, h, r, fill, width = 0, color) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${edge(width, color)}/>`;
const group = (transform, body) => `<g transform="${transform}">${body}</g>`;
const at = (x, y, scale, content) => group(`translate(${x} ${y}) scale(${scale})`, content);
const mirror = body => body + group('translate(96) scale(-1 1)', body);
const sparkle = (x, y, size, fill = '#ffdf62') => at(x, y, size / 10,
    shape(fill, 'M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12Z', 2.4));
const bolt = (x, y, scale) => at(x, y, scale,
    shape('#ffe054', 'M1-23 13-22 5-6 18-6-9 24-3 5-16 5Z', 3.5) +
    path('#ffaf23', 'M-12 3 4 0-5 15-1 3Z') + line(white, 2.7, 'M3-18 0-12'));

function tuber(sprouted) {
    const leaves = shape('#8bc145', 'M54 31C40 28 34 19 34 9Q56 5 61 23C67 8 81 5 90 5Q90 31 64 34Z', 4.5)
        + path('#46954a', 'M37 12Q43 21 55 21L59 29Q44 26 37 12M63 27Q78 26 87 11Q84 29 64 31Z')
        + line('#46783e', 3, 'M60 32Q55 22 47 17M63 29Q69 21 77 16')
        + line('#def589', 3, 'M69 16 75 13M42 13 46 14');
    const body = shape('#efa047', 'M6 54C5 41 13 32 27 27C43 20 52 12 68 16C86 20 95 39 88 55C81 70 66 74 52 76C37 78 26 85 15 75Q7 68 6 54Z', 5)
        + path('#c56a30', 'M10 60C25 76 41 64 57 62Q85 56 85 33C94 53 75 70 51 73C33 76 17 85 10 60')
        + path('#ffc55f', 'M9 53Q8 37 28 30C48 22 57 11 76 23Q63 20 56 28C45 42 21 33 9 53')
        + line('#ffe996', 6, 'M19 43Q25 37 36 34')
        + dot(43, 31, 2.5, '#fff0b0')
        + line('#a75826', 4, 'M28 56 31 54M64 34 67 34M53 62 56 60')
        + dot(20, 52, 1.8, '#b05b2d') + dot(34, 62, 1.7, '#c27433')
        + dot(73, 42, 2, '#c57735') + dot(49, 45, 2.8, '#d28134');
    return sprouted ? leaves + at(0, 10, 1, body) : body;
}

function trophy() {
    return mirror(
        shape('#ffbd24', 'M26 23H10Q4 23 6 31Q10 51 31 51L30 44Q16 42 14 31H26Z', 3.8) +
        line('#fff695', 2, 'M10 28Q10 35 14 39'))
        + shape('#e78a13', 'M41 54H55Q51 72 65 74V81H31V74Q45 72 41 54Z')
        + line('#ffd84e', 4, 'M47 64 44 73')
        + box(25, 76, 46, 13, 4, '#a15633', 4)
        + box(36, 79, 24, 7, 2, '#ffce43', 2.5)
        + shape(gold, 'M20 17H76Q75 60 48 62Q21 60 20 17Z', 4.5)
        + path('#e98a11', 'M23 23H73C71 45 64 59 47 60Q36 58 31 51Q62 60 66 28H24Z')
        + line('#fff590', 4, 'M28 28Q29 36 32 41')
        + box(16, 9, 64, 12, 4.5, '#ffd74d', 4)
        + line(white, 3, 'M23 14H39M45 14H47')
        + shape('#fff699', 'M48 25 52 33 61 34 54 41 56 50 48 46 40 50 42 41 35 34 44 33Z', 3)
        + sparkle(80, 60, 9);
}

function crystal() {
    return shape('#b171f8', 'M5 38 25 14H68L88 38 48 86Z', 4.5)
        + path('#e2a1ff', 'M9 37 26 16H67L84 37Z')
        + path('#8242d2', 'M32 38H63L47 82Z')
        + path('#6428ae', 'M63 38H84L48 82Z')
        + path('#d095ff', 'M9 38H31L46 81Z')
        + path('#984de6', 'M25 15 32 38 47 15 62 38 68 15Z')
        + line('#632d8f', 2.6, 'M8 38H85M25 15 32 38 47 84 62 38 68 15M32 38 47 15 62 38')
        + line('#fff5fc', 4, 'M17 33 25 24M42 44 46 58')
        + sparkle(78, 16, 11, '#fff89a') + sparkle(14, 67, 8);
}

function statistics() {
    const bars = [[10, 48, '#4cc2a3', '#248576'], [37, 31, '#ffca41', '#ea8f24'], [64, 11, '#fc805c', '#d84b39']];
    return bars.map(([x, y, fill, shade]) =>
        box(x, y, 22, 79 - y, 6, fill, 4) +
        path(shade, `M${x + 15} ${y + 3}q5 0 5 5V74q0 3-4 3H${x + 4}v-5h7q4 0 4-5Z`) +
        line(white, 3.5, `M${x + 6} ${y + 12}v-4q0-2 3-2h1`)
    ).join('') + line(ink, 5, 'M6 86H90') + sparkle(19, 21, 10);
}

// Tools use a common local axis from the grip (left) to the working end.
const diagonal = body => group('translate(49 49) rotate(-45) scale(.94)', body);
const rivet = x => dot(x, 0, 3.4, '#ffd862', 2.4) + dot(x - 1, -1, 1.1, white);
const knifeGrip = (fill, shade, light, wood) =>
    shape(fill, 'M-55-1Q-55-11-46-11H-7V9C-19 7-35 8-44 11Q-55 14-55-1Z')
    + path(shade, 'M-53 2Q-50 6-43 5Q-26 1-10 3V7Q-29 5-44 9Q-51 11-53 2Z')
    + line(light, 3, 'M-48-5Q-47-6-43-6H-23')
    + (wood ? line('#843f26', 1.8, 'M-38 4Q-31-1-24 0M-52 0-47 1') : '')
    + rivet(-42) + rivet(-20)
    + box(-12, -12, 9, 23, 2, silver, 3.6)
    + path(steel, 'M-10 2H-5V9H-10Z');

function dull() {
    return diagonal(
        shape('#b6c3c6', 'M-8-10H50Q56-10 54-5C51 8 37 16 21 16H-8Z', 4.2)
        + path('#e4ede8', 'M-6 6H21Q41 6 52-6Q48 12 21 14H-6Z')
        + path('#8e9ba2', 'M-5-8H6L0 6H-5Z')
        + line(white, 3, 'M6-5H22M26-5H29')
        + line('#8998a1', 2, 'M13 1 11 4M19 0 16 4')
        + knifeGrip('#ba6934', '#8e4428', '#eda356', true));
}

function sharp() {
    return diagonal(
        shape(silver, 'M-12-10H56Q48 12 22 18Q10 21-12 21Z', 4.5)
        + path('#a5bdce', 'M-10-8H52Q38 5 16 7H-10Z')
        + path('#f5fffe', 'M-10 13Q30 15 50-4Q40 17-10 19ZM18-8H25L11 7H4ZM30-8H34L22 6H18Z')
        + line(steel, 2, 'M-5 12Q27 14 43 2')
        + at(-4, 0, 0.93, knifeGrip('#eb5742', '#ae3432', '#ff9981')))
        + sparkle(40, 16, 10) + sparkle(75, 58, 8, white);
}

function grip(fill, shade, light) {
    return shape(fill, 'M-53 0Q-53-13-40-13L-3-10V10L-40 13Q-53 13-53 0Z', 4)
        + path(shade, 'M-50 4Q-43 7-6 3V8L-40 11Q-48 11-50 4Z')
        + line(light, 3.5, 'M-45-6Q-41-9-24-7')
        + dot(-41, 0, 4, '#ffe0aa', 2.7)
        + line(shade, 2.6, 'M-27 4V-2M-20 4V-2M-13 4V-2');
}
const fork = (fill, shade, glint) => mirrorFork(
    shape(fill, 'M-7 0V-12Q-1-12 4-20Q8-28 18-28H33Q39-28 39-22Q39-16 33-16H21Q17-16 14-11Q8-1 4 2H-7Z')
    + path(shade, 'M-4-1Q7-9 12-17Q14-21 25-21H37Q36-17 31-18H21Q15-18 12-12Q6-3 4-1Z')
    + line(glint, 3, 'M10-21Q13-24 17-24H25'));
function mirrorFork(body) {
    return body + group('scale(1 -1)', body);
}

function peeler() {
    return diagonal(
        shape(silver, 'M20-20H36V20H20Z')
        + path(white, 'M22-14H27V13H22Z')
        + line('#566677', 3.2, 'M30-13V13')
        + fork('#94d75c', '#438952', '#e3ffac')
        + grip('#74c14c', '#378247', '#c4f981')
        + box(-8, -13, 10, 26, 3, silver, 3.5) + path(steel, 'M-6 2H0V11H-6Z')
        + dot(32, -22, 2.4, ink) + dot(32, 22, 2.4, ink));
}

function pro() {
    return diagonal(
        shape('#93b3cb', 'M-2-11Q2-16 13-16H43Q55-16 55-2V1Q55 14 44 14H12Q5 14-2 10Z')
        + box(7, -9, 41, 14, 6, '#466788', 2.8)
        + shape('#d9f6fc', 'M5-5H46L42 11H10Z', 3)
        + line('#628497', 3.4, 'M13 1H39')
        + line(white, 3, 'M12-12H38M14 6H26')
        + grip('#37b6ed', '#1960a4', '#9afaff')
        + box(-9, -15, 11, 30, 3, gold, 3.5)
        + path('#da671a', 'M-7 3H0V13H-7Z'))
        + sparkle(37, 18, 10) + sparkle(72, 60, 7, white);
}

function electric() {
    return diagonal(
        shape(silver, 'M0-10H52Q56-10 55-5L51 8 46 6 41 12 35 8 29 13 23 8 17 13 11 8 5 13 0 11Z')
        + line('#91a9bc', 4, 'M8 1H43') + line(white, 3, 'M16-5H47')
        + shape('#ef5e36', 'M-36-14V-20Q-36-23-32-23H-21Q-17-23-17-20V-12Z', 3.5)
        + shape('#ffba23', 'M-50-1Q-50-17-36-17H-6Q5-17 5-5V6Q5 17-6 17H-36Q-50 17-50-1Z')
        + path('#e77724', 'M-47 5Q-42 9-27 9H3Q3 15-6 15H-36Q-46 14-47 5Z')
        + line('#fff4ab', 4, 'M-40-10Q-35-13-21-12')
        + line(ink, 3, 'M-38-4V5M-31-4V5')
        + box(0, -13, 10, 26, 3, steel, 3.6)
        + dot(-13, 0, 6, '#f26242', 3) + dot(-15, -2, 1.8, white))
        + bolt(70, 61, 0.85);
}

function laser() {
    return diagonal(
        box(21, -19, 14, 38, 4, '#fc2944', 3.2)
        + box(25, -19, 5, 38, 2, '#fff6b8')
        + fork('#fd6559', '#b02649', '#ffba9b')
        + shape('#49647f', 'M-51-6-43-14H-4V14H-43L-51 6Z')
        + path('#313461', 'M-48 3H-4V12H-42Z')
        + box(-48, -12, 9, 24, 3, '#fc513d', 3)
        + box(-8, -16, 11, 32, 3, '#a9c2de', 3.6)
        + line('#ff8870', 4, 'M-32-6V6M-25-6V6M-18-6V6'))
        + sparkle(74, 20, 8, '#fffbc2');
}

function quantum() {
    return diagonal(
        shape('#9167e9', 'M-6-8C19-21 33-7 54-15Q51 8 33 14Q16 21-6 11Z')
        + path('#5228ac', 'M-2-6Q12-16 34-10Q13-8-2 7Z')
        + path('#65e9ff', 'M1 7Q36 13 51-10Q46 21 1 12Z')
        + line(white, 2.6, 'M19 10Q30 9 38 4')
        + path('#ed9fff', 'M6 1 25-6 16 0 32-2 14 5Z')
        + shape('#7141bc', 'M-52-6-46-12-5-10V10L-46 12-52 6Z')
        + line('#be8cff', 3.5, 'M-45-6H-20')
        + line('#6beaff', 3, 'M-36-8-31 8M-26-8-21 8')
        + shape('#eec767', 'M-20-20-6-16 3-23 0 0 3 23-6 16-20 20-13 0Z', 3.6)
        + dot(-6, 0, 10, '#45c8ea', 3)
        + dot(-8, -2, 4, white))
        + sparkle(36, 15, 9, '#eaccff') + sparkle(78, 52, 8);
}

function granny(fabric = '#ff7464', shade = '#c53c3a') {
    const bow = shape(fabric, 'M48 77Q21 60 19 79Q18 99 48 84Q78 99 77 79Q75 60 48 77Z', 3.8)
        + line(shade, 4, 'M28 79 42 81M68 79 54 81')
        + box(40, 73, 16, 15, 5, fabric, 3.5);
    return shape(fabric, 'M48 5Q83 5 88 47Q95 76 48 80Q1 76 8 47Q13 5 48 5Z', 4.5)
        + mirror(path(shade, 'M23 18Q18 31 16 48Q13 65 37 74Q6 69 10 46Q13 28 23 18Z')
            + dot(29, 22, 3.5, '#fff0c8') + dot(16, 45, 2.4, '#fff0c8'))
        + dot(48, 13, 3, '#fff0c8')
        + shape('#ffdeb7', 'M20 49Q20 21 48 21Q76 21 76 49C81 68 64 77 48 77S15 68 20 49Z', 3.6)
        + path('#f7b685', 'M21 46Q22 24 48 24Q74 24 75 46Q58 45 48 34Q38 45 21 46Z')
        + shape('#fff7e7', 'M48 29Q39 42 19 42C16 26 31 17 48 19Q76 17 77 42Q57 42 48 29Z', 3.4)
        + mirror(line('#cbc0b9', 3.6, 'M27 36Q35 35 40 29')
            + dot(34, 52, 10.5, '#fff1d2', 3.1)
            + line(ink, 3, 'M18 48 23 51')
            + dot(35, 52, 4, ink) + dot(34, 51, 1.4, white)
            + line('#f79583', 5.2, 'M28 64 32 64'))
        + line(ink, 3.2, 'M45 51Q48 49 51 51M42 64Q48 71 54 64')
        + bow;
}

function battalion() {
    return at(0, 3, 0.55, granny('#5bd0b5', '#1d968e'))
        + at(43, 3, 0.55, granny('#9e83ed', '#6846ad'))
        + at(16, 31, 0.69, granny());
}

function machine() {
    const potato = tuber(false);
    return mirror(box(20, 77, 12, 12, 3, '#657d94', 3.5))
        + box(12, 46, 72, 36, 9, '#fa6a51', 4.4)
        + path('#cc3c34', 'M14 54H82V74Q82 80 74 80H23Q14 80 14 74H66Q73 74 73 66V61H14Z')
        + line('#ffa283', 3, 'M19 66V70')
        + dot(64, 67, 8, '#b7e655', 3.5) + dot(62, 65, 2.6, white)
        + line(ink, 3.5, 'M27 64V70M34 64V70M41 64V70')
        + at(28, 1, 0.46, potato) + at(10, 12, 0.4, potato) + at(47, 10, 0.4, potato)
        + shape(silver, 'M11 33H85Q84 47 72 56H24Q12 48 11 33Z')
        + path(steel, 'M14 38H82Q81 47 71 54H27L22 50H59L65 42H16Z')
        + line(white, 4, 'M25 45H40')
        + box(6, 28, 84, 11, 5, '#a7c7db', 4)
        + line(white, 3, 'M15 33H43M49 33H51');
}

function workshop() {
    return box(13, 39, 70, 46, 4, '#ffbe50', 4.5)
        + path('#de7938', 'M16 45H81V82H70V56L48 39 26 55H16Z')
        + line('#cc6a2a', 2, 'M18 62H78M18 72H78')
        + box(27, 55, 42, 30, 2, '#9a523a', 3.5)
        + line('#dc9154', 3, 'M35 61V79M61 61V79')
        + line(ink, 3, 'M48 55V85')
        + line('#ffd962', 3, 'M41 68V73M55 68V73')
        + box(64, 15, 12, 24, 2, '#a8593d', 4)
        + shape('#ff7350', 'M6 38 32 11Q34 9 39 9H57Q62 9 64 11L90 38V47H6Z')
        + path('#d83b36', 'M9 39H87V45H9Z')
        + line('#c9442d', 3, 'M29 36 41 13M67 36 55 13')
        + line('#ffb588', 3.5, 'M18 33 32 18')
        + dot(48, 36, 16, '#fff4bd', 3.5)
        + at(34, 22, 0.29, tuber(false))
        + line(ink, 4, 'M8 86H88');
}

function chimney(x, y) {
    return at(x, y, 1,
        shape('#df5b42', 'M0 49 3 0H19L22 49Z', 3.5)
        + path('#fff2c9', 'M4 13H18V21H4ZM3 28H19V36H3Z')
        + box(0, -2, 22, 9, 3, '#afb7bf', 3.5));
}

function mill() {
    return shape('#f6f0dc', 'M51 19Q43 8 56 10Q61 1 71 8Q86 3 88 12C90 21 71 17 61 19L55 24Z', 3.5)
        + chimney(43, 22) + chimney(65, 31)
        + shape('#ed9c47', 'M7 50 34 31V49L59 32V49L84 34V85H7Z', 4.5)
        + path('#d56d35', 'M9 77H82V83H9ZM74 43 82 38V78H74Z')
        + [15, 39, 63].map(x => box(x, 54, 14, 11, 2, '#83cfec', 3.5)
            + line(white, 2.5, `M${x + 4} 60l2-2`)).join('')
        + box(31, 71, 29, 14, 2, steel, 3.5)
        + line(silver, 2.5, 'M36 76H55M36 81H55')
        + line(ink, 4, 'M5 86H90');
}

function plant() {
    return box(55, 17, 28, 64, 13, '#76c0d0', 4)
        + box(51, 31, 35, 9, 3, '#476589', 3.5)
        + line('#338297', 6, 'M77 46V66')
        + line(white, 3.6, 'M62 26 65 24')
        + shape('#f79837', 'M10 69V22L29 10H45V23H34L24 30V69Z')
        + dot(19, 26, 7, '#acdef1', 3.5)
        + line('#a64626', 3, 'M17 41V56')
        + box(36, 6, 14, 22, 3, steel, 3.6)
        + line(ink, 4.2, 'M43 32 32 39 35 48M43 27V32L53 39 50 48')
        + at(30, 39, 0.27, tuber(false))
        + box(6, 60, 84, 25, 12, '#5e809f', 4.2)
        + [19, 38, 57, 76].map(x => dot(x, 73, 6, silver, 3)).join('');
}

function orbit() {
    const panel = box(4, 33, 24, 31, 3, '#438ae6', 3.5)
        + line('#b6e3ff', 2, 'M16 36V61M7 43H25M7 53H25');
    return group('rotate(-27 48 48)',
        line(ink, 10, 'M22 48H74M48 15V37')
        + line(silver, 4, 'M22 48H74')
        + mirror(panel)
        + box(33, 27, 30, 42, 7, gold, 4)
        + box(30, 56, 36, 14, 4, '#a9bdce', 3.5)
        + line(white, 3, 'M36 62H44')
        + dot(48, 42, 9, '#7ce4ea', 3.6) + dot(45, 39, 3, white)
        + shape('#a9c1db', 'M26 16H70C64 37 32 37 26 16Z', 3.4)
        + dot(48, 9, 4, '#ef6631', 3)
        + line(ink, 4, 'M48 70V83') + dot(48, 83, 5, '#ef6631', 3))
        + sparkle(78, 70, 9) + sparkle(12, 24, 7, white);
}

function planet() {
    return dot(48, 47, 32, '#ffb556', 4.4)
        + path('#db642f', 'M27 68Q66 73 71 29Q79 39 78 50Q74 77 48 77Q35 77 27 68')
        + line('#fff0a6', 5, 'M26 39Q29 30 39 26')
        + line('#b45b2d', 4, 'M45 37 49 35M58 62 61 60')
        + dot(58, 28, 2.5, '#cc712e') + dot(37, 45, 2, '#cd723a')
        + shape('#65d5c9', 'M16 54Q3 67 22 61Q47 55 76 35Q87 26 74 29L69 23C104 12 96 35 65 52Q40 69 12 72Q-3 72 16 47Z', 3.5)
        + line('#ccfff3', 2.3, 'M30 62Q52 55 69 42')
        + sparkle(13, 18, 8) + sparkle(81, 74, 9, white);
}

function galaxy() {
    const arm = shape('#8c73ee', 'M56 59C25 84-3 61 9 34Q17 14 46 8Q17 28 30 43L46 39Z', 3.8)
        + path('#54cee8', 'M35 53Q14 49 23 26C1 59 35 69 57 53Z')
        + dot(18, 45, 2.5, white);
    return arm + group('rotate(180 48 48)', arm)
        + path('#ea96f7', 'M19 49C31 71 79 52 72 36C94 61 24 81 19 49')
        + at(29, 29, 0.4, tuber(false))
        + sparkle(62, 15, 10) + sparkle(17, 77, 8, '#adfbff') + dot(81, 10, 3, '#f6864c', 2);
}

function singularity() {
    return dot(48, 48, 35, '#6d3279', 4.5)
        + dot(48, 48, 29, '#ff6850', 2)
        + dot(48, 48, 24, '#ffe28b')
        + dot(48, 48, 21, '#281e43')
        + group('rotate(-20 48 48)',
            shape('#ff8448', 'M4 48Q48 32 92 48Q48 63 4 48Z', 3.5)
            + line('#fffac4', 3, 'M22 48Q49 44 73 48'))
        + sparkle(74, 18, 10, '#ffc7ff') + sparkle(16, 74, 8) + dot(85, 67, 3, '#a573ec', 2);
}

function focus() {
    return dot(48, 48, 35, '#fb694e', 4.5)
        + dot(48, 48, 26, '#fff3d4', 3.2)
        + dot(48, 48, 16, '#ee5d41', 3.2)
        + line(ink, 5, 'M48 5V24M48 72V91M5 48H24M72 48H91')
        + sparkle(48, 48, 10, '#fff997') + sparkle(80, 14, 8);
}

function teamwork() {
    return shape('#ffb07d', 'M11 45 39 22 53 24 83 48 59 74Q53 81 48 75L25 56 18 58Z')
        + path('#df7d4a', 'M16 45 27 34 31 44 58 68 54 74 50 74 25 53 19 55Z')
        + shape('#ffda9d', 'M79 32 59 23Q52 19 45 25L33 36C25 45 37 52 45 45L51 39 73 59 83 51Z')
        + line(ink, 4, 'M59 74 47 64M67 66 54 56')
        + line('#f29d65', 4, 'M40 43 51 35')
        + shape('#57c096', 'M6 32 21 24 34 55 18 63Z')
        + shape('#57b7e9', 'M90 32 75 24 62 55 78 63Z')
        + dot(22, 53, 2.5, white) + dot(74, 53, 2.5, white)
        + line('#dc8b22', 4, 'M36 15 31 10M48 12V5M60 15 65 10');
}

function pantry() {
    const jar = (x, y, color) => at(x, y, 1,
        box(0, 3, 18, 19, 4, color, 3) + box(-1, -3, 20, 7, 3, '#fff2bf', 3)
        + line(white, 2.6, 'M5 9V12'));
    return box(10, 11, 76, 77, 5, '#be7042', 4)
        + box(18, 20, 60, 59, 2, '#76402e', 3)
        + box(6, 8, 84, 11, 4, '#e99d5d', 4)
        + line('#ffd88b', 3, 'M14 13H46')
        + jar(21, 26, '#e95c49') + jar(40, 26, '#ffb928') + jar(59, 26, '#80c061')
        + box(13, 48, 70, 8, 3, '#eba354', 3.3)
        + at(21, 55, 0.3, tuber(false))
        + at(41, 54, 0.33, tuber(false))
        + box(18, 67, 45, 12, 2, '#ce7832', 3.2)
        + line('#ffd483', 3, 'M24 72H36');
}

function logistics() {
    const tire = x => dot(x, 70, 11, '#575173', 4) + dot(x, 70, 5, silver, 2.5);
    return box(7, 25, 50, 42, 4, '#ffc13a', 4)
        + path('#ef8a1e', 'M9 55H55V65H11Z')
        + line('#ffed96', 4, 'M13 32H41')
        + shape('#64c097', 'M57 35H70Q75 35 77 39L88 52V69H57Z')
        + shape('#a6e3ff', 'M63 40H74L83 52H63Z', 3)
        + line(ink, 3, 'M64 59H69')
        + box(6, 64, 84, 8, 3, '#9cb2c3', 3.3)
        + tire(24) + tire(70)
        + at(17, 30, 0.32, tuber(true))
        + line('#b97132', 4, 'M17 15H36M42 15H49');
}

function capital() {
    const stack = (x, y) => at(x, y, 1,
        box(0, 0, 47, 15, 5, '#ffca28', 3.5)
        + line('#ed8913', 5, 'M7 10H40')
        + line('#fff784', 3, 'M7 5H18')
        + line('#bd7422', 2, 'M32 4V10M37 4V10'));
    return stack(38, 65) + stack(38, 51) + stack(38, 37) + stack(38, 23)
        + dot(31, 57, 24, '#ffe261', 4)
        + dot(31, 57, 17, '#ffb435', 3, '#c36e25')
        + line('#fff48a', 3, 'M21 57Q21 50 30 48')
        + line('#e9751b', 3, 'M33 65 39 62')
        + sparkle(24, 20, 9) + sparkle(79, 19, 10, white);
}

function muscle() {
    return shape('#ffbc82', 'M12 69C18 51 19 28 27 19L44 14Q49 12 52 17L57 29Q58 35 51 36L40 38 38 48Q50 36 66 44L80 35Q89 42 89 71L75 76C64 86 41 85 31 81L15 79Q8 77 12 69Z', 4.5)
        + path('#ec8754', 'M13 74Q20 76 35 73Q62 80 75 64L85 55 87 69 74 74Q55 87 19 78Q13 78 13 74')
        + path('#eb8a57', 'M22 44 36 31 48 30 48 34 38 36 36 48 30 55Z')
        + line(ink, 3.5, 'M38 47 36 58M64 43Q71 46 72 52M40 38 33 33M43 32 48 30 46 25M27 67Q34 61 46 64')
        + line('#ffe2a1', 4, 'M47 50Q52 46 59 48M27 28 30 23 39 20')
        + sparkle(75, 17, 10);
}

function efficiency() {
    // Radial teeth share one continuous outline so they read clearly at 32 px.
    const gear = Array.from({ length: 8 }, (_, i) =>
        [[34, -22.5], [34, -13], [42, -10], [42, 10], [34, 13]].map(([r, angle]) => {
            const a = (angle + i * 45) * Math.PI / 180;
            return `${Math.round(48 + r * Math.cos(a))} ${Math.round(48 + r * Math.sin(a))}`;
        }).join(' ')).join(' ');
    return shape('#77c1d9', 'M' + gear + 'Z', 4)
        + dot(48, 48, 30, '#4585ab') + dot(48, 48, 26, '#fff0bd', 3.5)
        + line('#caf9fe', 3.5, 'M24 29Q28 24 34 21M45 13H51')
        + bolt(48, 48, 1.3);
}

function freezer() {
    const branch = line('#276eac', 7, 'M0 0V-21M-7-15 0-10 7-15')
        + line(white, 3, 'M0 0V-21M-7-15 0-10 7-15');
    return box(10, 11, 76, 74, 15, '#79e0ff', 4)
        + path('#40abe4', 'M12 62Q20 73 31 73H63Q74 73 74 57V24Q74 16 70 14Q84 16 84 27V70Q84 83 68 83H26Q12 82 12 68Z')
        + line('#c4f6ff', 5, 'M20 34V27Q20 20 28 20H39M49 20H52')
        + at(48, 48, 1.2, Array.from({ length: 6 }, (_, i) => group(`rotate(${i * 60})`, branch)).join(''))
        + dot(48, 48, 6, white)
        + sparkle(78, 16, 10, white);
}

function mutation() {
    return shape('#c0ecf1', 'M36 15H60V40L82 72Q91 86 72 86H24Q5 86 14 72L36 40Z')
        + path('#9a56d5', 'M32 49Q41 44 51 50Q56 54 65 51L80 74Q86 84 72 84H23Q10 84 17 74Z')
        + path('#6739aa', 'M16 78Q54 86 74 66L81 76Q84 84 72 84H24Q15 84 16 78')
        + dot(48, 64, 5, '#d999fb') + dot(58, 60, 2.7, '#ffdffe')
        + dot(52, 35, 3, '#9373df') + dot(46, 26, 2.5, '#9776e0')
        + line(white, 4, 'M42 22V42L28 63M24 70 23 72')
        + box(29, 7, 38, 13, 5, '#7dd9e7', 4)
        + line(white, 3, 'M37 13H46')
        + sparkle(16, 33, 10) + sparkle(78, 27, 8, '#d9afff');
}

const drawings = {
    focus, teamwork, pantry, logistics, capital, muscle, efficiency, freezer, mutation,
    granny, battalion, machine, workshop, mill, plant, orbit, planet, galaxy, singularity,
    dull, sharp, peeler, pro, electric, laser, quantum,
    achievements: trophy, prestige: crystal, statistics,
    potato: () => tuber(true), coin: () => tuber(false),
};

const medals = {
    oneStroke: 'peeler',
    first: 'potato', approval: 'granny', delegate: 'teamwork', capitalism: 'capital',
    professional: 'pro', belarus: 'mill', nasa: 'orbit', rebirth: 'prestige',
    roleplay: 'singularity', goldRush: 'achievements', lucky: 'focus', collector: 'battalion',
};

function medal(item) {
    return mirror(shape('#ef6550', 'M26 53 13 89 30 82 40 93 47 62Z', 3.8))
        + dot(48, 41, 38, '#ffc83d', 4)
        + dot(48, 41, 31, '#fff3c8', 3)
        + line(white, 3, 'M19 22Q27 10 41 7')
        + at(19, 12, 0.61, drawings[item]());
}

export function art(id, badge) {
    const key = id.replace(/Boost$/, '');
    const paint = Object.hasOwn(drawings, key) ? drawings[key] : drawings.coin;
    const body = badge ? medal(badge) : Object.hasOwn(medals, id) ? medal(medals[id])
        : key === id ? paint() : at(0, 0, 0.94, paint()) + bolt(76, 69, 1);
    return `<svg aria-hidden="true" focusable="false" viewBox="0 0 96 96" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}
