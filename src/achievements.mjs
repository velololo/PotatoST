import { STAGES, COMBO } from './config.mjs';
import { potatoes, UNIT } from './bignumber.mjs';
import { rate } from './economy.mjs';

export function stage(state) {
    let i = 0;
    while (i + 1 < STAGES.length && state.cycle >= STAGES[i + 1].unlock) i++;
    return i;
}

const total = obj => Object.values(obj).reduce((a,b)=>a+b,0);
export const SERIES = [
    ['clicks', 'sharp', s=>s.clicks, [100, 10_000, 100_000, 1_000_000]],
    ['manual', 'laser', s=>s.manual, [1e6, 1e9, 1e12], true],
    ['crits', 'focus', s=>s.crits, [100, 10_000, 100_000]],
    ['specials', 'mutation', s=>s.specials, [10, 500, 10_000]],
    ['golds', 'coin', s=>s.golds, [10, 250, 2_500]],
    ['staff', 'workshop', s=>total(s.producers), [25, 100, 500]],
    ['lifetime', 'planet', s=>s.lifetime, [1e8, 1e11, 1e14], true],
    ['resets', 'prestige', s=>s.resets, [5, 15, 50]],
    ['earned', 'capital', s=>s.earned, [50, 1_000, 25_000]],
    ['spent', 'logistics', s=>s.spent, [20, 500, 20_000]],
    ['levels', 'efficiency', s=>total(s.permanent), [10, 100, 500]],
    ['speed', 'plant', s=>rate(s), [100, 100_000, 1e8], true],
];

export const ACHIEVEMENTS = [
    { id: 'first', earned: s => s.manual >= UNIT },
    { id: 'approval', earned: s => s.manual >= potatoes(100) },
    { id: 'delegate', earned: s => s.producers.granny > 0 },
    { id: 'capitalism', earned: s => s.cycle >= potatoes(1_000_000) },
    { id: 'professional', earned: s => s.manual >= potatoes(10_000) },
    { id: 'belarus', earned: s => stage(s) >= 4 },
    { id: 'nasa', earned: s => s.producers.orbit > 0 },
    { id: 'rebirth', earned: s => s.resets > 0 },
    { id: 'roleplay', earned: s => stage(s) === STAGES.length - 1 },
    { id: 'goldRush', earned: s => s.golds > 0 },
    { id: 'lucky', earned: s => s.crits > 0 },
    { id: 'collector', earned: s => s.producers.granny >= 100 },
    // Preserve the earned medal ID across the change to click-only play.
    { id: 'oneStroke', earned: s => s.chain >= COMBO.max },
    ...SERIES.flatMap(([key, medal, read, goals, fixed]) => goals.map((target,i) => {
        const goal = fixed ? potatoes(target) : target;
        return {id:key+'Medal'+i, medal, key, target, earned:s=>read(s)>=goal};
    })),
];

// Production, purchases and prestige can all unlock medals. Avoid repeating
// expensive factory calculations on every single click.
const pending = new WeakMap();
export function award(s, economyChanged = true) {
    let list = pending.get(s);
    if (!list || list.length + s.achievements.length !== ACHIEVEMENTS.length) {
        list = ACHIEVEMENTS.filter(a=>!s.achievements.includes(a.id));
        pending.set(s,list);
    }
    for (let i=0; i<list.length; i++) {
        const {id, earned, key} = list[i];
        if (!economyChanged && ['speed','levels','staff','earned','spent','resets'].includes(key)) continue;
        if (earned(s)) {
            s.achievements.push(id);
            list.splice(i--,1);
        }
    }
}
