"""Exercise two tabs in isolated Chromium contexts with real localStorage.

Run with Python, Playwright and a Chromium installation. No ST instance needed.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


SOURCE = Path(__file__).resolve().parents[1] / 'src'


class Fixture(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        if self.path == '/':
            self.send_response(200)
            self.send_header('Content-Type', 'text/html')
            self.end_headers()
            self.wfile.write(b'<!doctype html><meta charset="utf-8"><title>Storage test</title>')
        else:
            super().do_GET()


def initialize(page, fallback, clock):
    page.evaluate("""async ([fallback, clock]) => {
        const { createStore, storageKeys } = await import('./storage.mjs');
        window.engine = await import('./engine.mjs');
        window.time = clock;
        const options = { now: () => time };
        if (fallback) options.locks = null;
        window.store = createStore('профиль #1', options);
        window.keys = storageKeys('профиль #1');
    }""", [fallback, clock])


def exercise(browser, origin, fallback):
    context = browser.new_context()
    errors = []
    start = 1_800_000_000_000
    a, b = context.new_page(), context.new_page()
    for tab in (a, b):
        tab.on('pageerror', lambda error: errors.append(str(error)))
        tab.goto(origin)
        initialize(tab, fallback, start)
        if not fallback:
            assert tab.evaluate('!!navigator.locks')

    status = 'async () => { await store.open(); return store.status; }'
    assert a.evaluate(status) == 'ready'
    assert b.evaluate(status) == 'busy'
    assert a.evaluate("""() => {
        const s = store.state;
        s.balance = s.lifetime = s.manual = s.cycle = engine.PRODUCERS[0].cost;
        engine.click(s, () => .5);
        return engine.buy(s, 'granny') && store.save();
    }""")
    a.evaluate('() => { time += 10000; store.close(); }')
    assert b.evaluate('async () => { time += 15000; return String(await store.open()); }') == '1150000'
    assert b.evaluate('String(store.state.balance)') == '3450000'
    assert b.evaluate('store.state.potato.used > 0')
    a.evaluate('time += 5000')
    assert a.evaluate(status) == 'busy'
    b.evaluate('store.close()')
    b.reload()
    initialize(b, fallback, start + 15_000)
    assert b.evaluate('async () => String(await store.open())') == '0'
    assert b.evaluate('String(store.state.balance)') == '3450000'

    # Fill only this disposable context. A synthetic image makes the next
    # snapshot grow, requiring more quota than replacing a same-sized item.
    assert b.evaluate("""() => {
        const valid = localStorage.getItem(keys.main);
        let n = 65536;
        for (let i = 0; i < 300 && n >= 1; i++) {
            try { localStorage.setItem('test' + i, '_'.repeat(n)); }
            catch { n = Math.floor(n / 2); }
        }
        store.state.settings.background = 'data:image/png;base64,' + 'a'.repeat(100000);
        return !store.save() && store.status === 'quota' && localStorage.getItem(keys.main) === valid;
    }""")
    assert b.evaluate("""() => {
        for (const key of Object.keys(localStorage)) {
            if (key.startsWith('test')) localStorage.removeItem(key);
        }
        return store.save() && store.status === 'ready';
    }""")
    b.evaluate("""() => {
        store.state.settings.background = '';
        store.save();
        store.close();
        localStorage.setItem(keys.main, '{');
    }""")
    # Deliberate external corruption happens after releasing the lock.
    a.wait_for_function("localStorage.getItem(keys.main) === '{'")
    assert a.evaluate(status) == 'ready'
    assert a.evaluate('store.recovered && store.state.balance === 15n * engine.PRODUCERS[0].rate')
    for _ in range(10):
        a.evaluate('store.close()')
        assert a.evaluate(status) == 'ready'
    for tab in (a, b):
        tab.evaluate('store.dispose()')
    assert not errors, errors
    context.close()
    print('PASS', 'localStorage lease' if fallback else 'Web Locks')


def main():
    handler = partial(Fixture, directory=SOURCE)
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=which('chromium'))
                print('Chromium', browser.version)
                for fallback in (False, True):
                    exercise(browser, f'http://127.0.0.1:{server.server_port}/', fallback)
                browser.close()
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
