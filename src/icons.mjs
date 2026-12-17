const shapes = {
    switch:'<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
    volume: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
    mute: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="m16 10 5 5m0-5-5 5"/>',
    settings: '<path d="m10 2-.6 2.4-2 .9L5 4.5 2.7 8.3l1.9 1.8v3.8l-1.9 1.8L5 19.5l2.4-.8 2 .9L10 22h4l.6-2.4 2-.9 2.4.8 2.3-3.8-1.9-1.8v-3.8l1.9-1.8L19 4.5l-2.4.8-2-.9L14 2z"/><circle cx="12" cy="12" r="3.3"/>',
    expand: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
    collapse: '<path d="M9 4v5H4m16 0h-5V4m-6 16v-5H4m16 0h-5v5"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>', minimize:'<path d="M5 15h14"/>',
    back:'<path d="m14 5-7 7 7 7"/>', next:'<path d="m10 6 6 6-6 6"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    check:'<path d="m4 13 5 5L20 6"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/><path d="M8 11V7a4 4 0 1 1 8 0v4"/>',
    tools:'<path d="M4 16 15 5l4-2 2 2-1 4L9 20q-4 3-6 0-1-2 1-4Z"/><path d="m12 8 4 4m-2-2L7 17"/>',
    auto:'<path d="M3 21V10l6 3V9l6 4 1-10h4l1 18zM7 17h1m3 0h1m3 0h1"/>',
    home:'<path d="m2 11 10-8 10 8M5 10v10h5v-6h4v6h5V10"/>',
    tap:'<path d="M8 11V5a1.8 1.8 0 0 1 3.6 0v5-2a1.7 1.7 0 0 1 3.4 0v3-1a1.7 1.7 0 0 1 3.4 0v2a1.6 1.6 0 0 1 3.2 0v2q-.3 8-7 8-4 0-6-2L3 14.5Q1 11 5 12l3 2z" stroke-width="1.8"/><path d="M4 4 2 3m2 5H2M15 4l2-2" stroke-width="1.7"/>',
    swipe:'<path d="M3 10V4h6M3 4l7 7m3-8h8v8m0-8-7 7M7 15l5 6 5-6"/>',
    bolt:'<path d="M13.5 2 4 14h7l-1 8 10-13h-7z" fill="currentColor"/>',
    sparkle:'<path d="m12 1 2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6Z" fill="currentColor"/>',
    reload:'<path d="M4 10a8 8 0 1 1 1 7m-1-7V4m0 6h6"/>',
};
export function icon(name) {
    return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</svg>`;
}
