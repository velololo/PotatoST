import { VERSION } from './codec.mjs';
import { advance, createState, decode, encode } from './engine.mjs';

const SAVE_MS = 5_000;
const LEASE_MS = 4 * SAVE_MS;

function optional(read) {
    try { return read(); } catch { return null; }
}

// Keep the namespace stable across upgrades. The version belongs in the JSON.
export function storageKeys(profile) {
    if (typeof profile !== 'string' || !profile) throw new TypeError('profile');
    const prefix = 'PotatoST/' + encodeURIComponent(profile) + '/';
    return { main: prefix + 'save', backup: prefix + 'backup', writer: prefix + 'writer', legacy: prefix + 'pre-v3' };
}

/**
 * UI owns visibility. open() when shown, close() on hide/pagehide.
 * The engine accounts for elapsed time, including the time without a writer.
 * All activity after lock acquisition is synchronous, including the last save.
 */
export function createStore(profile, {
    onStatus,
    storage = optional(() => globalThis.localStorage),
    locks = optional(() => globalThis.navigator.locks),
    events = globalThis,
    timers = globalThis,
    now = Date.now,
} = {}) {
    const keys = storageKeys(profile);
    const token = globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random();
    let status = 'closed';
    let state = null;
    let active = false;
    let disposed = false;
    let opening;
    let generation = 0;
    let interval;
    let releaseLock;
    let cancelWait;
    let leased = false;
    let futureLease;
    let volatile = !storage;
    let recovered = false;
    let raw = null;        // Last observed primary, even when damaged.
    let verified = null;   // Only snapshots that passed decode can become backups.
    let nextBackup = null;
    let unsaved = false;
    let replaceBackup = false;
    let legacy = null;
    let pendingArchive = null;
    let migrated = false;
    let clearArchive = false;

    function report(value) {
        if (status === value) return;
        status = value;
        onStatus?.(status);
    }

    function lease() {
        const value = storage.getItem(keys.writer);
        return value && optional(() => JSON.parse(value));
    }

    function renewLease() {
        storage.setItem(keys.writer, JSON.stringify({ token, until: now() + LEASE_MS }));
    }

    function heldByPeer() {
        const peer = lease();
        const time = now();
        if (peer?.token === token || !Number.isSafeInteger(peer?.until) || peer.until <= time) return false;
        // After a clock rollback, give a future-dated lease one heartbeat
        // window. A live owner will refresh it; an orphan must not block forever.
        if (peer.until === futureLease?.until && time >= futureLease.seen) {
            return time - futureLease.seen < LEASE_MS;
        }
        if (peer.until > time + LEASE_MS) futureLease = { until: peer.until, seen: time };
        return true;
    }

    function release() {
        active = false;
        cancelWait?.();
        if (interval !== undefined) timers.clearInterval(interval);
        interval = undefined;
        events.removeEventListener?.('storage', changed);
        releaseLock?.();
        releaseLock = undefined;
        if (leased) {
            optional(() => {
                if (lease()?.token === token) storage.removeItem(keys.writer);
            });
            leased = false;
        }
    }

    // Updates to the renderer's localStorage cache can arrive shortly after
    // lock handover. Let the event queue drain, with a bound for busy origins.
    function settle() {
        return new Promise(resolve => {
            let quiet;
            const limit = setTimeout(finish, 200);
            function finish() {
                clearTimeout(quiet);
                clearTimeout(limit);
                events.removeEventListener?.('storage', reschedule);
                cancelWait = undefined;
                resolve();
            }
            function reschedule() {
                clearTimeout(quiet);
                quiet = setTimeout(finish, 25);
            }
            cancelWait = finish;
            events.addEventListener?.('storage', reschedule);
            reschedule();
        });
    }

    async function acquire(ticket) {
        if (volatile) return true;
        if (locks?.request) {
            // Resolve the outer promise on acquisition, not on release.
            const granted = await new Promise(resolve => {
                Promise.resolve().then(() =>
                    locks.request(keys.writer, { ifAvailable: true }, lock => {
                        if (!lock || ticket !== generation) return resolve(false);
                        return new Promise(unlock => {
                            releaseLock = unlock;
                            resolve(true);
                        });
                    }),
                ).catch(() => resolve(null));
            });
            if (granted && ticket === generation) await settle();
            if (granted !== null || ticket !== generation) return granted;
        }
        // HTTP on a LAN, older browsers, or Web Locks disabled. Wait briefly
        // for simultaneous claimants before authorizing a first write.
        try {
            await settle();
            if (ticket !== generation || heldByPeer()) return false;
            renewLease();
            leased = true;
            await settle();
            return ticket === generation && lease()?.token === token;
        } catch {
            if (ticket === generation) {
                release();
                volatile = true;
            }
            return true;
        }
    }

    // A resumed stale tab must never save its private timeline over a successor.
    function checkWriter(renew = false) {
        if (!active || volatile) return active;
        try {
            if ((!leased || lease()?.token === token) && storage.getItem(keys.main) === raw) {
                if (leased && renew) renewLease();
                return true;
            }
        } catch {
            if (state) report('quota');
            return false;
        }
        unsaved = false;
        release();
        report('busy');
        return false;
    }

    function changed(event) {
        if (!event.key || event.key === keys.main || event.key === keys.writer) checkWriter();
    }

    function restore() {
        if (!storage || (volatile && state)) return;
        const current = storage.getItem(keys.main);
        legacy = storage.getItem(keys.legacy);
        if (unsaved && state && raw === current) return;
        const backup = storage.getItem(keys.backup);
        raw = current;
        unsaved = recovered = replaceBackup = false;
        state = verified = nextBackup = pendingArchive = null;
        migrated = clearArchive = false;
        for (const value of [current, backup]) {
            if (value === null) continue;
            try {
                state = decode(value);
                migrated = JSON.parse(value).version < VERSION;
                if (migrated && !legacy) pendingArchive = value;
                verified = value;
                recovered = value !== current;
                if (backup === null) nextBackup = verified;
                return;
            } catch (error) {
                // Downgrading must not silently restore an older backup.
                if (error.code === 'future') return 'newer';
            }
        }
        if (current !== null || backup !== null) return 'corrupt';
    }

    function persist() {
        if (volatile) {
            report('memory');
            return false;
        }
        let body;
        try {
            body = encode(state);
            decode(body);
        } catch {
            // Never replace a good snapshot with an invalid in-memory object.
            state = null;
            report('corrupt');
            return false;
        }
        unsaved = true;
        if (!checkWriter(true)) return false;
        try {
            // The archive is independent of the rotating autosave. Quota failure
            // leaves the original primary untouched, even across close/reopen.
            if (pendingArchive && !clearArchive) {
                storage.setItem(keys.legacy, pendingArchive);
                legacy = pendingArchive;
                pendingArchive = null;
            }
            if (body !== raw || replaceBackup) {
                storage.setItem(keys.main, body);
                nextBackup = replaceBackup ? body : verified ?? body;
                replaceBackup = false;
                raw = verified = body;
            }
            if (clearArchive) {
                storage.removeItem(keys.legacy);
                legacy = pendingArchive = null;
                clearArchive = false;
            }
            unsaved = false;
            if (nextBackup !== null) {
                storage.setItem(keys.backup, nextBackup);
                nextBackup = null;
            }
        } catch {
            // setItem is atomic per key. Keep the existing file(s), retain
            // live progress, retry at the next save, and allow export.
            report('quota');
            return false;
        }
        report('ready');
        return true;
    }

    function save() {
        if (!active || !state) return false;
        advance(state, now());
        return persist();
    }

    async function start(ticket) {
        const ok = await acquire(ticket);
        if (ticket !== generation) return 0n;
        if (!ok) {
            release();
            report('busy');
            return 0n;
        }
        let problem;
        try { problem = restore(); } catch {
            release();
            volatile = true;
        }
        active = true;
        if (!volatile) {
            events.addEventListener?.('storage', changed);
            interval = timers.setInterval(() => state ? save() : checkWriter(true), SAVE_MS);
        }
        if (problem) {
            report(problem);
            return 0n;
        }
        const time = now();
        state ??= createState(time);
        const gained = advance(state, time, true);
        persist();
        return active ? gained : 0n;
    }

    function open() {
        if (disposed || active) return Promise.resolve(0n);
        if (!opening) {
            const ticket = ++generation;
            opening = start(ticket).finally(() => {
                if (ticket === generation) opening = undefined;
            });
        }
        return opening;
    }

    function close() {
        ++generation;
        opening = undefined;
        save();
        release();
        report('closed');
    }

    function replace(candidate, resetBackup, purge = false, original = null) {
        if (!checkWriter()) throw new Error('writer');
        if (!resetBackup && state) save();
        if (!active) throw new Error('writer');
        const gained = advance(candidate, now(), true);
        state = candidate;
        recovered = false;
        replaceBackup = resetBackup;
        migrated = original !== null && JSON.parse(original).version < VERSION;
        if (migrated && !legacy && !pendingArchive) pendingArchive = original;
        clearArchive = purge;
        persist();
        return gained;
    }

    return {
        get migrated() { return migrated; },
        get archive() { return legacy ?? pendingArchive; },
        get status() { return status; },
        get recovered() { return recovered; },
        get writable() { return active && state !== null; },
        get state() { return state; },
        open, save, close,
        dispose() { disposed = true; close(); },
        exportJSON() {
            if (active && state) advance(state, now());
            if (state) return encode(state);
            if (raw !== null) return raw;
            return storage?.getItem(keys.backup) ?? '';
        },
        importJSON(text) { return replace(decode(text), false, false, text); },
        freshStart() {
            if (!state) throw new Error('state');
            const fresh = createState(now());
            fresh.settings = { ...state.settings };
            return replace(fresh, false);
        },
        reset() { return replace(createState(now()), true, true); },
    };
}
