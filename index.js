import { launcherText } from './src/launcher-i18n.mjs';

let session;
let fallback;

function getLocale() {
    return globalThis.SillyTavern?.getContext?.()?.getCurrentLocale?.() || navigator.language;
}

async function launch(owner) {
    if (owner.opening) return;
    owner.opening = true;
    try {
        if (!owner.game) {
            // Both ST 1.18 and 1.19 initialize this module before activating extensions.
            // Keep the game out of ST's startup path until the first interaction.
            const [users, { createGame }] = await Promise.all([
                import('../../../user.js'),
                import('./src/ui.mjs'),
            ]);
            if (owner !== session) return;
            if (users.accountsEnabled && !users.currentUser?.handle) {
                // Never fall back to another profile if the server failed to identify this one.
                throw new Error('SillyTavern account unavailable');
            }
            owner.game = createGame({
                profile: 'st:' + users.getCurrentUserHandle(),
                locale: getLocale(),
                standalone: false,
            });
        }
        await owner.game.open();
    } catch (error) {
        if (owner !== session) return;
        console.error('PotatoST', error);
        const message = launcherText(getLocale()).error;
        if (globalThis.toastr?.error) globalThis.toastr.error(message);
        else owner.buttons[0].textContent = message;
    } finally {
        owner.opening = false;
    }
}

function addLauncher(host, wand, owner) {
    if (!host) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = wand ? 'potatost-wand' : 'potatost-settings';
    button.className = wand ? 'list-group-item flex-container' : 'menu_button menu_button_icon';
    if (wand) {
        // ST styles div-based wand entries only. Retain native keyboard button behavior.
        Object.assign(button.style, {
            color: 'inherit', font: 'inherit', background: 'none', border: 'none',
            alignItems: 'center', padding: '5px', gap: '10px', cursor: 'pointer',
        });
    } else {
        button.style.width = '100%';
    }
    button.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <path d="M3 16C3 10 9 3 15 3s7 6 5 11-7 8-12 7c-3-.6-5-2-5-5Z"/>
        <path d="M13 8l1-1m1 8 1-1m-8 1 1-1"/>
    </svg>`;
    button.append(launcherText(getLocale()).launch);
    button.addEventListener('click', () => launch(owner), { signal: owner.events.signal });
    host.append(button);
    owner.buttons.push(button);
}

export function activate() {
    clearTimeout(fallback);
    if (session || document.getElementById('potatost-wand') || document.getElementById('potatost-settings')) return;
    const wand = document.getElementById('extensionsMenu');
    const settings = document.getElementById('extensions_settings') || document.getElementById('extensions_settings2');
    if (!wand && !settings) return;
    session = { events: new AbortController(), buttons: [] };
    addLauncher(wand, true, session);
    addLauncher(settings, false, session);
}

export function deactivate() {
    clearTimeout(fallback);
    if (!session) return;
    const owner = session;
    session = undefined;
    owner.events.abort();
    owner.buttons.forEach(button => button.remove());
    owner.game?.destroy();
}

// A direct module load also works if a host omits the activate hook.
fallback = setTimeout(activate, 0);
