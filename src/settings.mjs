export const THEMES = ['classic', 'pastel', 'dark', 'industrial', 'cosmic'];
export const COLORS = ['panel','accent','ink','skin','flesh'];
export const RANGES = { potatoScale: [70, 120], uiScale: [85, 125], intensity: [0, 100], volume: [0, 100] };
export const FLAGS = ['animations', 'particles', 'reduced', 'sound', 'vibrate'];
export const defaultSettings = Object.freeze({
    language: 'auto', mode: 'click', theme: 'classic',
    panel: '', accent: '', ink: '', skin: '', flesh: '', background: '',
    potatoScale: 100, uiScale: 100, intensity: 80, volume: 45,
    animations: true, particles: true, reduced: false, sound: true, vibrate: false,
});

const choices = { language: ['auto','en','ru'], mode: ['click','swipe'], theme: THEMES };
export function validateSettings(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('settings');
    const clean = { ...defaultSettings };
    for (const key of Object.keys(clean)) {
        if (!Object.hasOwn(input, key)) continue;
        const value = input[key];
        if (typeof value !== typeof clean[key]) throw new TypeError(key);
        if (choices[key] && !choices[key].includes(value)) throw new RangeError(key);
        if (COLORS.includes(key) && value !== '' && !/^#[0-9a-f]{6}$/i.test(value)) throw new RangeError(key);
        if (RANGES[key]) {
            const [min,max] = RANGES[key];
            if (!Number.isInteger(value) || value < min || value > max) throw new RangeError(key);
        }
        // Never allow URLs, SVG, CSS functions or arbitrary user markup in an image.
        if (key === 'background' && value !== '' && (value.length > 1400000 ||
            !/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(value))) throw new RangeError(key);
        clean[key] = value;
    }
    return clean;
}
