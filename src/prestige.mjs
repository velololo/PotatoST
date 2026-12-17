import { integerSqrt, increment, limit } from './bignumber.mjs';
import { PRESTIGE_THRESHOLD, STARCH_BASE, effect } from './config.mjs';
import { startingBalance } from './economy.mjs';
import { stage } from './achievements.mjs';

export function rewardPercent(s) {
    return 100 + effect(s,'extract') + stage(s)*effect(s,'harvest') +
        (s.cycle > s.recordCycle ? effect(s,'record') : 0);
}

export function prestigeReward(s) {
    if (s.cycle < PRESTIGE_THRESHOLD) return 0n;
    const weight = STARCH_BASE * BigInt(rewardPercent(s));
    const ratio = s.cycle * weight * weight / PRESTIGE_THRESHOLD;
    // Continuous at 100 thresholds. Later expansion pays at a fourth-root pace.
    const scaled = s.cycle <= 100n * PRESTIGE_THRESHOLD ? ratio : 10n * weight * integerSqrt(ratio);
    return integerSqrt(scaled) / 100n;
}

export function resetCycle(s, fresh, reward) {
    s.resets = increment(s.resets);
    s.starch = limit(s.starch + reward);
    s.earned = limit(s.earned + reward);
    if (s.cycle > s.recordCycle) s.recordCycle = s.cycle;
    s.balance = startingBalance(s);
    s.cycle = 0n;
    s.remainder = s.chain = s.lastClick = 0;
    s.tool = effect(s,'heirloom');
    s.upgrades = fresh.upgrades;
    s.producers = fresh.producers;
    s.producers.granny = effect(s,'crew');
    s.boosts = fresh.boosts;
    s.potato = fresh.potato;
}
