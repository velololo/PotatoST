// Fixed-point accounting. Keep money out of Number, including during formatting.
// Save files allow 512 decimal digits per amount. Saturation keeps even a
// hand-edited save at this boundary round-trippable after another payout.
export const MAX_DIGITS = 512;
export const MAX_AMOUNT = 10n ** BigInt(MAX_DIGITS) - 1n;
export const limit = amount => amount > MAX_AMOUNT ? MAX_AMOUNT : amount;
export const increment = counter => Math.min(counter + 1, Number.MAX_SAFE_INTEGER);
export const UNIT = 1_000_000n;
export const potatoes = whole => BigInt(whole) * UNIT;

const suffixes = {
    ru: ['', ' тыс.', ' млн', ' млрд', ' трлн', ' квадр.'],
    en: ['', 'K', 'M', 'B', 'T', 'Qa'],
};

// Truncate so an unaffordable purchase never looks affordable due to rounding.
export function format(amount, language = 'en', digits = 2) {
    const locale = language === 'ru' ? 'ru' : 'en';
    const order = Math.max(0, (amount / UNIT).toString().length - 1);
    const group = Math.floor(order / 3);
    const scientific = group >= suffixes[locale].length;
    const exponent = scientific ? order : group * 3;
    const suffix = scientific ? 'e' + order : suffixes[locale][group];
    const scale = UNIT * 10n ** BigInt(exponent);
    const fraction = ((amount % scale) + scale).toString().slice(1, 1 + digits).replace(/0+$/, '');
    const decimal = locale === 'ru' ? ',' : '.';
    return String(amount / scale) + (fraction ? decimal + fraction : '') + suffix;
}

export function integerSqrt(n) {
    if (n < 2n) return n;
    let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
    for (;;) {
        const next = (x + n / x) / 2n;
        if (next >= x) return x;
        x = next;
    }
}
