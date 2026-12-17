import { integerSqrt, increment, limit } from './bignumber.mjs';
import { PRESTIGE_THRESHOLD, UPGRADE } from './config.mjs';

export function prestigeReward(state) {
    return integerSqrt(state.cycle / PRESTIGE_THRESHOLD);
}

export function resetCycle(state, fresh, reward) {
    state.resets = increment(state.resets);
    state.starch = limit(state.starch + reward);
    state.balance = BigInt(state.permanent.capital) * UPGRADE.capital.start;
    state.cycle = 0n;
    state.remainder = 0;
    state.tool = fresh.tool;
    state.upgrades = fresh.upgrades;
    state.producers = fresh.producers;
    state.boosts = fresh.boosts;
    state.potato = fresh.potato;
}
