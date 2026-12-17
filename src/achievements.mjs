import { STAGES } from './config.mjs';
import { potatoes, UNIT } from './bignumber.mjs';

export function stage(state) {
    let i = 0;
    while (i + 1 < STAGES.length && state.cycle >= STAGES[i + 1].unlock) i++;
    return i;
}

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
    { id: 'oneStroke', earned: (_, event) => event === 'oneStroke' },
];

export function award(state, event) {
    if (state.achievements.length === ACHIEVEMENTS.length) return;
    for (const { id, earned } of ACHIEVEMENTS) {
        if (!state.achievements.includes(id) && earned(state, event)) state.achievements.push(id);
    }
}
