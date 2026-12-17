import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, storageKeys } from '../src/storage.mjs';
import { buy, click, createState, decode, encode, UNIT, PRODUCERS } from '../src/engine.mjs';

// Each fixture is one browser origin. Separate stores share its data and locks.
function fixture() {
    let time = 1_800_000_000_000;
    const data = new Map(), held = new Set(), listeners = new Set(), jobs = new Set();
    const storage = {
        getItem: key => data.get(key) ?? null,
        setItem(key, value) {
            if (this.block === key) throw new DOMException('full', 'QuotaExceededError');
            data.set(key, value);
        },
        removeItem: key => data.delete(key),
    };
    const locks = {
        async request(key, options, use) {
            assert.equal(options.ifAvailable, true);
            if (held.has(key)) return use(null);
            held.add(key);
            try { await use({ name: key }); } finally { held.delete(key); }
        },
    };
    const events = {
        addEventListener(type, cb) { assert.equal(type, 'storage'); listeners.add(cb); },
        removeEventListener(type, cb) { listeners.delete(cb); },
    };
    const timers = {
        setInterval(cb, delay) { assert.equal(delay, 5000); jobs.add(cb); return cb; },
        clearInterval(cb) { jobs.delete(cb); },
    };
    const now = () => time;
    return {
        data, storage, listeners, jobs, held, now,
        advance(ms) { time += ms; },
        tab: (options, profile = 'a') => createStore(profile, { storage, locks, events, timers, now, ...options }),
        ...storageKeys('a'),
    };
}

const FIVE = 5n * PRODUCERS[0].rate;
function automate(state) {
    state.balance = state.cycle = state.lifetime = state.manual = PRODUCERS[0].cost;
    assert.ok(buy(state, 'granny'));
}

test('one offline grant across repeated opens, reloads and clock rollback', async () => {
    const env = fixture(), tab = env.tab();
    assert.equal(await tab.open(), 0n);
    automate(tab.state);
    tab.close();
    env.advance(10_000);
    assert.equal(await tab.open(), 2n * FIVE);
    assert.equal(await tab.open(), 0n);
    // The timestamp was committed at open before the next autosave.
    assert.equal(decode(env.data.get(env.main)).at, env.now());
    tab.dispose();
    const reload = env.tab();
    assert.equal(await reload.open(), 0n);
    assert.equal(reload.state.balance, 2n * FIVE);
    reload.close();
    env.advance(-5_000);
    assert.equal(await reload.open(), 0n);
    reload.close();
    env.advance(10_000);
    assert.equal(await reload.open(), FIVE);
    assert.equal(reload.state.balance, 3n * FIVE);
    reload.dispose();
});

test('autosave, listener cleanup, close while opening, permanent disposal', async () => {
    const env = fixture(), tab = env.tab();
    const pending = tab.open();
    tab.close();
    assert.equal(await pending, 0n);
    assert.equal(env.data.size, 0);
    for (let i = 0; i < 10; i++) {
        await Promise.all([tab.open(), tab.open()]);
        assert.equal(env.listeners.size, 1);
        assert.equal(env.jobs.size, 1);
        env.advance(5_000);
        for (const tick of env.jobs) tick();
        assert.equal(decode(env.data.get(env.main)).at, env.now());
        tab.close();
        assert.equal(env.listeners.size, 0);
        assert.equal(env.jobs.size, 0);
    }
    tab.dispose();
    await tab.open();
    assert.equal(tab.status, 'closed');
    assert.equal(env.held.size, 0);
});

test('one writer per profile; inactive tab cannot save, reset or import', async () => {
    const env = fixture(), a = env.tab(), b = env.tab(), other = env.tab({}, 'a/backup');
    await Promise.all([a.open(), b.open(), other.open()]);
    assert.equal(a.status, 'ready');
    assert.equal(b.status, 'busy');
    assert.equal(other.status, 'ready');
    assert.equal(b.writable, false);
    assert.equal(b.save(), false);
    assert.throws(() => b.reset());
    assert.throws(() => b.importJSON(a.exportJSON()));
    automate(a.state);
    env.advance(5_000);
    a.close();
    env.advance(5_000);
    assert.equal(await b.open(), FIVE);
    assert.equal(b.state.balance, 2n * FIVE);
    assert.equal(other.state.balance, 0n);
    b.dispose();
    other.dispose();
});

test('HTTP lease takeover rejects stale saves and releases the correct token', async () => {
    const env = fixture(), a = env.tab({ locks: null }), b = env.tab({ locks: null });
    await Promise.all([a.open(), b.open()]);
    assert.equal(a.status, 'ready');
    assert.equal(b.status, 'busy');
    automate(a.state);
    a.save();
    env.advance(21_000);
    assert.equal(await b.open(), 21n * PRODUCERS[0].rate);
    const successor = env.data.get(env.main);
    assert.equal(a.save(), false);
    assert.equal(a.status, 'busy');
    a.dispose();
    assert.ok(env.data.has(env.writer));
    assert.equal(env.data.get(env.main), successor);
    b.dispose();
    assert.ok(!env.data.has(env.writer));
});

test('clock rollback cannot immediately steal a lease or leave an orphan forever', async () => {
    const env = fixture(), a = env.tab({ locks: null }), b = env.tab({ locks: null });
    await a.open();
    env.advance(-3_600_000);
    await b.open();
    assert.equal(b.status, 'busy');
    env.advance(21_000);
    await b.open();
    assert.equal(b.status, 'ready');
    assert.equal(a.save(), false);
    a.dispose();
    b.dispose();
});

test('external replacement immediately revokes the writer on a storage event', async () => {
    const env = fixture(), tab = env.tab();
    await tab.open();
    const different = encode(createState(env.now() + 1));
    env.data.set(env.main, different);
    for (const cb of env.listeners) cb({ key: env.main });
    assert.equal(tab.status, 'busy');
    tab.close();
    assert.equal(env.data.get(env.main), different);
    assert.equal(env.jobs.size, 0);
});

test('damaged primary falls back to the last verified snapshot', async () => {
    const env = fixture(), tab = env.tab();
    await tab.open();
    automate(tab.state);
    tab.save();
    const good = env.data.get(env.main);
    env.advance(5000);
    tab.close();
    assert.equal(env.data.get(env.backup), good);
    env.data.set(env.main, '{');
    assert.equal(await tab.open(), FIVE);
    assert.equal(tab.recovered, true);
    assert.equal(tab.state.balance, FIVE);
    assert.equal(env.data.get(env.backup), good);
    assert.equal(decode(env.data.get(env.main)).balance, FIVE);
    tab.dispose();
});

test('corrupt copies are preserved until explicit replacement; reset clears both', async () => {
    const env = fixture(), tab = env.tab();
    env.data.set(env.main, '{');
    env.data.set(env.backup, 'invalid');
    await tab.open();
    assert.equal(tab.status, 'corrupt');
    assert.equal(tab.exportJSON(), '{');
    assert.equal(tab.writable, false);
    assert.equal(tab.save(), false);
    assert.equal(env.data.get(env.backup), 'invalid');
    const progress = createState(env.now());
    automate(progress);
    tab.importJSON(encode(progress));
    assert.equal(tab.status, 'ready');
    assert.equal(tab.state.producers.granny, 1);
    tab.reset();
    assert.equal(tab.state.producers.granny, 0);
    assert.equal(env.data.get(env.main), env.data.get(env.backup));
    tab.dispose();
});

test('future primary does not get overwritten by an older valid backup', async () => {
    const env = fixture(), tab = env.tab();
    const future = JSON.stringify({ version: 9999 });
    env.data.set(env.main, future);
    env.data.set(env.backup, encode(createState(env.now())));
    await tab.open();
    assert.equal(tab.status, 'newer');
    assert.equal(tab.writable, false);
    tab.dispose();
    assert.equal(env.data.get(env.main), future);
});

test('v1 stored progress is migrated while preserving the previous version', async () => {
    const env = fixture(), tab = env.tab();
    const old = createState(env.now());
    automate(old);
    const payload = JSON.parse(encode(old));
    payload.version = 1;
    payload.upgrades = [];
    payload.permanent = {capital:0, muscle:0, efficiency:0, freezer:0, mutation:0};
    for (const field of ['boosts', 'golds', 'crits', 'remainder']) delete payload[field];
    const prior = JSON.stringify(payload);
    env.data.set(env.main, prior);
    await tab.open();
    assert.equal(tab.status, 'ready');
    assert.equal(tab.state.producers.granny, 1);
    assert.equal(JSON.parse(env.data.get(env.main)).version, 3);
    assert.equal(env.data.get(env.backup), prior);
    tab.dispose();
});

test('export and import preserve partial peeling and settings; invalid imports are atomic', async () => {
    const env = fixture(), tab = env.tab();
    await tab.open();
    click(tab.state, () => 0.5);
    tab.state.settings.theme = 'pastel';
    const snapshot = tab.exportJSON();
    tab.reset();
    tab.importJSON(snapshot);
    const restored = tab.exportJSON();
    assert.deepEqual(JSON.parse(restored), JSON.parse(snapshot));
    const bad = JSON.parse(snapshot);
    bad.settings.background = 'url(https://example.invalid)';
    for (const input of ['{', '[]', '{}', JSON.stringify(bad)]) {
        assert.throws(() => tab.importJSON(input));
        assert.equal(tab.exportJSON(), restored);
        assert.equal(env.data.get(env.main), restored);
    }
    tab.dispose();
});

test('quota exhaustion keeps live progress and retries primary and backup separately', async () => {
    const env = fixture(), events = [];
    const tab = env.tab({ onStatus: value => events.push(value) });
    await tab.open();
    const original = env.data.get(env.main);
    automate(tab.state);
    env.storage.block = env.main;
    assert.equal(tab.save(), false);
    assert.equal(tab.status, 'quota');
    assert.equal(env.data.get(env.main), original);
    tab.close();
    env.advance(5000);
    assert.equal(await tab.open(), FIVE);
    env.storage.block = env.backup;
    assert.equal(tab.save(), false);
    assert.equal(decode(env.data.get(env.main)).balance, FIVE);
    env.storage.block = null;
    assert.equal(tab.save(), true);
    assert.equal(tab.status, 'ready');
    assert.deepEqual(events, ['ready', 'quota', 'closed', 'quota', 'ready']);
    tab.dispose();
});

test('storage access denied: play, reopen and export work in memory', async () => {
    const env = fixture();
    const tab = env.tab({ storage: { getItem() { throw new DOMException('denied', 'SecurityError'); } } });
    await tab.open();
    assert.equal(tab.status, 'memory');
    automate(tab.state);
    tab.close();
    env.advance(5000);
    assert.equal(await tab.open(), FIVE);
    assert.equal(decode(tab.exportJSON()).balance, FIVE);
    assert.equal(tab.writable, true);
    assert.equal(env.jobs.size, 0);
    tab.dispose();
});

function oldSave(time) {
    return JSON.stringify({
        version:2, at:time, balance:'70000000000000000', manual:'311950000000000',
        auto:'72638050000000000', lifetime:'72950000000000000', cycle:'72950000000000000',
        starch:'19', resets:2, crits:123, golds:17, remainder:101, tool:6,
        achievements:['first','roleplay','lucky','oneStroke'], upgrades:['focus','logistics','plantBoost'],
        producers:{...createState(time).producers, plant:12, singularity:3},
        permanent:{capital:2,muscle:3,efficiency:1,freezer:0,mutation:0},
        boosts:{production:time+39_000,manual:0}, potato:{seed:731,variant:'gold',spans:null,used:0},
        settings:{mode:'swipe',theme:'cosmic',language:'en',volume:37,accent:'#112233'},
    });
}

test('schema 2 preserves old purchases by ID, statistics, awards, boosts and a durable pre-migration archive', async()=>{
    const env=fixture(), tab=env.tab();
    const old=oldSave(env.now());
    env.data.set(env.main,old);
    await tab.open();
    assert.equal(tab.archive,old);
    assert.ok(tab.migrated);
    assert.equal(env.data.get(env.legacy),old);
    const s=tab.state;
    assert.equal(s.version,3);
    assert.equal(s.tool,16);
    assert.equal(s.settings.theme,'cosmic');
    assert.equal(s.settings.accent,'#112233');
    assert.equal(s.settings.volume,37);
    assert.ok(!Object.hasOwn(s.settings,'mode'));
    assert.equal(s.manual,311950000000000n);
    assert.equal(s.auto,72638050000000000n);
    assert.equal(s.golds,17);
    assert.equal(s.crits,123);
    assert.equal(s.earned,29n);
    assert.equal(s.spent,10n);
    assert.equal(s.boosts.production,env.now()+39000);
    assert.equal(s.permanent.muscle,3);
    assert.equal(s.upgrades.plantBoost,1);
    assert.equal(s.producers.singularity,3);
    for (const id of ['oneStroke','roleplay','lifetimeMedal0','manualMedal0','critsMedal0']) {
        assert.ok(s.achievements.includes(id),id);
    }
    for(let i=0;i<4;i++){env.advance(5000);tab.save();}
    tab.close();
    await tab.open();
    assert.equal(tab.migrated,false);
    assert.equal(tab.archive,old);
    tab.freshStart();
    assert.equal(tab.state.lifetime,0n);
    assert.equal(tab.state.starch,0n);
    assert.equal(tab.state.settings.accent,'#112233');
    assert.equal(tab.archive,old);
    tab.reset();
    assert.equal(tab.archive,null);
    assert.ok(!env.data.has(env.legacy));
    tab.dispose();
});

test('if archival fails the old primary is never replaced before the backup exists',async()=>{
    const env=fixture(), tab=env.tab();
    const old=oldSave(env.now());
    env.data.set(env.main,old);
    env.storage.block=env.legacy;
    await tab.open();
    assert.equal(tab.status,'quota');
    assert.equal(tab.archive,old);
    assert.equal(env.data.get(env.main),old);
    tab.close();
    assert.equal(env.data.get(env.main),old);
    env.storage.block=null;
    await tab.open();
    assert.equal(env.data.get(env.legacy),old);
    assert.equal(decode(env.data.get(env.main)).version,3);
    tab.dispose();
});

test('importing a previous version also keeps the raw bytes and invalid imports cannot replace them',async()=>{
    const env=fixture(), tab=env.tab();
    const old=oldSave(env.now());
    await tab.open();
    tab.importJSON(old);
    assert.equal(tab.archive,old);
    assert.throws(()=>tab.importJSON(old.replace('"tool":6','"tool":8')));
    assert.equal(env.data.get(env.legacy),old);
    tab.dispose();
});
