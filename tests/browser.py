"""Repeatable UI checks on loopback. Python Playwright and local Chromium only."""
import base64
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SAVE_SLOT = 'PotatoST/standalone/save'
PROBE = """
    // Deterministic critical rolls and clock, with actual browser timers and events.
    Math.random = () => .5;
    window.testNow = 1800000000000;
    Date.now = () => testNow;
    window.activeTimers = new Set();
    const set = window.setInterval.bind(window), clear = window.clearInterval.bind(window);
    window.setInterval = (...args) => {
        const id = set(...args);
        activeTimers.add(id);
        return id;
    };
    window.clearInterval = id => { activeTimers.delete(id); clear(id) };
    window.part = sel => document.querySelector('#potatost-root').shadowRoot.querySelector(sel);
"""


class Server(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def ready(page):
    page.wait_for_selector('.sprite .tuber')
    page.evaluate('document.fonts.ready')


def action(page, key):
    return page.locator(f'[data-action="{key}"]').first


def go(page, key):
    page.locator(f'aside [data-go="{key}"]').click()


def pref(page, key):
    return page.locator(f'[data-pref="{key}"]')


def get_save(page):
    return json.loads(page.evaluate('k=>localStorage.getItem(k)', SAVE_SLOT))


def seed(page, coins=0, **changes):
    game = get_save(page)
    for name in ('balance', 'auto', 'lifetime', 'cycle'):
        game[name] = str(coins * 1_000_000)
    game['manual'] = '0'
    game.update(changes)
    # Inject on the next document only, after the current page's final save.
    page.evaluate('s=>sessionStorage.seed=JSON.stringify(s)', game)
    page.reload()
    ready(page)


def start(browser, origin, errors, mobile=False):
    context = browser.new_context(viewport={'width': 390 if mobile else 1366, 'height': 820},
                                  is_mobile=mobile, has_touch=mobile)
    context.add_init_script(PROBE + """
        if (sessionStorage.seed) {
            localStorage.setItem('PotatoST/standalone/save',sessionStorage.seed);
            delete sessionStorage.seed;
        }
    """)
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: errors.append(request.url) if not request.url.startswith(
        (origin + '/', 'data:', 'blob:')) else None)
    page.set_default_timeout(8_000)
    page.goto(origin)
    ready(page)
    return page


def swipe_touch(page, cdp, x, start_y, end_y):
    def move(kind, y):
        cdp.send('Input.dispatchTouchEvent', {
            'type': kind, 'touchPoints': [] if y is None else [{'x': x, 'y': y, 'id': 42}],
        })
    move('touchStart', start_y)
    move('touchMove', end_y)
    move('touchEnd', None)
    page.evaluate('() => new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))')


def mobile(page):
    cdp = page.context.new_cdp_session(page)
    potato = page.locator('.potato')
    percent = page.locator('.track')
    potato.tap()
    expect(percent).to_have_attribute('aria-valuenow', '13')
    action(page,'mode').tap()
    expect(potato).to_have_class('potato swiping')
    box = potato.bounding_box()
    x = box['x'] + box['width']/2
    y0, y1 = (box['y'] + box['height']*r for r in (.05,.97))
    swipe_touch(page,cdp,x,y0,y1)
    first = int(percent.get_attribute('aria-valuenow'))
    assert 20 <= first <= 36, first
    swipe_touch(page,cdp,x,y1,y0)
    assert first == int(percent.get_attribute('aria-valuenow'))
    assert page.evaluate("part('main').scrollTop") == 0
    assert page.evaluate("getComputedStyle(part('.potato')).touchAction") == 'none'
    assert page.evaluate("getComputedStyle(part('.kitchen')).touchAction") == 'auto'
    # Vertical scrolling beside the potato must remain available.
    swipe_touch(page,cdp,10,y1,y0)
    page.wait_for_function("part('main').scrollTop>0")
    go(page, 'auto')
    expect(page.locator('[data-qty="10"]')).to_be_visible()
    action(page,'scroll-up').tap()
    page.wait_for_function("part('main').scrollTop===0")
    page.set_viewport_size({'width':844,'height':390})
    assert page.locator('.kitchen').bounding_box()['y'] < 70
    assert page.locator('aside').bounding_box()['y'] < 80
    potato_box = potato.bounding_box()
    swipe_touch(page,cdp,potato_box['x']+.33*potato_box['width'],
                potato_box['y']+.15*potato_box['height'], potato_box['y']+.95*potato_box['height'])
    assert int(percent.get_attribute('aria-valuenow')) > first
    page.context.close()
    print('PASS touch tap, fast swipe, repeat, adjacent scroll, rotation', flush=True)


def controls(page):
    potato = page.locator('.potato')
    percent = page.locator('.track')
    balance = page.locator('#balance')
    potato.click()
    expect(percent).to_have_attribute('aria-valuenow', '13')
    potato.press('Space')
    potato.press('Enter')
    expect(percent).to_have_attribute('aria-valuenow', '38')
    mask = page.locator('.sprite .skin-mask').get_attribute('d')
    page.reload()
    ready(page)
    assert page.locator('.sprite .skin-mask').get_attribute('d') == mask
    assert get_save(page)['potato']['used'] > 0
    action(page,'mode').click()
    box = potato.bounding_box()
    def stroke(steps):
        page.mouse.move(box['x']+box['width']/2, box['y']+box['height']*.05)
        page.mouse.down()
        page.mouse.move(box['x']+box['width']/2, box['y']+box['height'], steps=steps)
        page.mouse.up()
    stroke(1)
    page.wait_for_function("Number(part('.track').ariaValueNow)>38")
    partial = percent.get_attribute('aria-valuenow')
    stroke(8)
    assert percent.get_attribute('aria-valuenow') == partial
    action(page,'mode').click()
    for _ in range(5):
        potato.click()
    expect(balance).to_have_text('1')
    page.evaluate("for(let i=0;i<32;i++)part('.potato').click()")
    expect(balance).to_have_text('5')
    assert page.locator('.effects > span').count() <= 24
    action(page,'size').click()
    assert page.locator('#potatost-root').bounding_box()['width'] <= 440
    action(page,'size').click()
    assert page.locator('#potatost-root').bounding_box()['width'] == 1366
    for _ in range(6):
        assert page.evaluate('activeTimers.size') == 2
        action(page,'minimize').click()
        assert page.evaluate('activeTimers.size') == 0
        page.locator('.restore').click()
        ready(page)
    start = int(percent.get_attribute('aria-valuenow'))
    potato.click()
    page.wait_for_function('old => Number(part(".track").ariaValueNow)!==old', arg=start)
    assert 12 <= int(percent.get_attribute('aria-valuenow')) - start <= 13
    print('PASS mouse, keyboard, save, particles, 6 minimize cycles, timers and compact mode', flush=True)


def shop_and_saves(page):
    seed(page, 25)
    page.locator('[data-buy="sharp"]').click()
    go(page, 'auto')
    page.locator('[data-buy="granny"]').click()
    expect(page.locator('#balance')).to_have_text('0')
    action(page,'minimize').click()
    page.evaluate('testNow+=3600000')
    page.locator('.restore').click()
    ready(page)
    expect(page.locator('#balance')).to_have_text('720')
    expect(page.locator('.toasts')).to_contain_text('+720')
    page.locator('[data-qty="10"]').click()
    page.locator('[data-buy="granny"]').click()
    expect(page.locator('[data-item="granny"] h3')).to_contain_text('11')
    page.locator('[data-qty="max"]').click()
    page.locator('[data-buy="granny"]').click()
    expect(page.locator('[data-buy="granny"]')).to_be_disabled()
    go(page,'statistics')
    expect(page.locator('.stat').first).to_contain_text('745')
    action(page,'settings').click()
    pref(page,'language').select_option('en')
    expect(page.locator('.pane-head')).to_contain_text('Settings')
    pref(page,'theme').select_option('cosmic')
    expect(page.locator('.game')).to_have_attribute('data-theme','cosmic')
    pref(page,'particles').uncheck()
    pref(page,'animations').uncheck()
    pref(page,'sound').uncheck()
    potato = page.locator('.potato')
    potato.click()
    assert page.locator('.peel').count() == 0
    png = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=')
    page.locator('#background').set_input_files({'name':'test.png','mimeType':'image/png','buffer':png})
    page.wait_for_selector('.scene.custom')
    action(page,'clearImage').click()
    with page.expect_download() as e:
        action(page,'exportSave').click()
    export = e.value.path().read_bytes()
    snapshot = json.loads(export)
    assert snapshot['settings']['theme']=='cosmic' and snapshot['producers']['granny']>11
    action(page,'resetSave').click()
    action(page,'cancel').click()
    action(page,'resetSave').click()
    action(page,'confirm').click()
    expect(page.locator('#balance')).to_have_text('0')
    assert get_save(page)['producers']['granny']==0
    action(page,'settings').click()
    file = {'name':'test.json','mimeType':'application/json','buffer':b'{}'}
    page.locator('#import').set_input_files(file)
    expect(page.locator('.toasts')).to_contain_text('Не удалось')
    assert get_save(page)['producers']['granny']==0
    page.locator('#import').set_input_files(dict(file, buffer=export))
    action(page,'confirm').click()
    current = get_save(page)
    assert current == snapshot
    print('PASS purchases, offline gain, localization, settings, images, reset, invalid and valid JSON',flush=True)


def advanced(page):
    seed(page, 4_000_000_000, tool=6, producers=dict(get_save(page)['producers'],granny=0))
    page.locator('.potato').click()
    go(page,'prestige')
    expect(page.locator('#reward')).to_have_text('+2')
    action(page,'cycle').click()
    expect(page.locator('#question')).to_contain_text('+2')
    action(page,'confirm').click()
    expect(page.locator('#balance')).to_have_text('0')
    expect(page.locator('#starch')).to_have_text('2')
    page.locator('[data-buy="muscle"]').click()
    expect(page.locator('.stat b')).to_have_text('1')
    go(page,'achievements')
    assert page.locator('.earned').count()>=3
    assert page.locator('.achievement').count()>=10
    page.locator('.stage').click()
    assert page.locator('.stage-row').count()==10
    page.locator('.potato').click()
    expect(page.locator('.track')).to_have_attribute('aria-valuenow','25')
    print('PASS prestige preview and reset, permanent upgrade, achievements and stages',flush=True)


def stages(page):
    # Inspect each scene at its unlock threshold before peeling the potato.
    # Start with a clean save so a custom background cannot hide the scene.
    levels, variants, themes = page.evaluate("""async () => {
        const {STAGES, SPECIAL} = await import('./src/config.mjs');
        const {UNIT} = await import('./src/bignumber.mjs');
        const {THEMES} = await import('./src/settings.mjs');
        const {translator} = await import('./src/i18n.mjs');
        const t = translator('ru');
        return [STAGES.map(s => [Number(s.unlock / UNIT), t(s.id)]), SPECIAL.variants, THEMES];
    }""")
    assert len(levels) == 10 and len(variants) == 7 and len(themes) == 5
    settings = get_save(page)['settings']
    scenes = set()
    for i, (threshold, name) in enumerate(levels):
        variant = variants[i-1] if 1 <= i <= len(variants) else 'normal'
        theme = themes[i % len(themes)]
        potato = dict(seed=731+i, variant=variant, spans=None, used=0)
        seed(page, threshold, potato=potato, settings=dict(settings, theme=theme, sound=False))
        expect(page.locator('.stage span')).to_have_text(name)
        expect(page.locator('.game')).to_have_attribute('data-theme', theme)
        expect(page.locator('.scene > svg')).to_be_visible()
        expect(page.locator(f'.sprite mask[id$="-{variant}-mask"]')).to_have_count(1)
        # A broken local SVG reference can leave a whole object invisible
        # without raising a page error.
        missing = page.evaluate("""() => {
            const root = part('.game');
            const refs = root.querySelectorAll('.scene use, .scene [fill], .scene [stroke], .tuber [mask], .tuber [clip-path]');
            const ids = new Set([...root.querySelectorAll('[id]')].map(node => node.id));
            const missing = [];
            for (const node of refs) {
                for (const {name, value} of node.attributes) {
                    if (name === 'href' && value.startsWith('#') && !ids.has(value.slice(1))) missing.push(value);
                    if (value.startsWith('url(#') && !ids.has(value.slice(5,-1))) missing.push(value);
                }
            }
            return missing;
        }""")
        assert not missing, (name, missing)
        scenes.add(page.locator('.scene').inner_html())
        page.locator('.potato').click()
        expect(page.locator('.track')).to_have_attribute('aria-valuenow', '13')
        action(page,'minimize').click()
        saved = get_save(page)
        assert saved['potato']['variant'] == variant and saved['potato']['used'] > 0
        assert int(saved['cycle']) == threshold * 1_000_000
    assert len(scenes) == len(levels)
    page.context.close()
    print('PASS 10 distinct scenes, SVG references, 7 special potatoes, 5 themes and manual peeling', flush=True)


def sizes(page):
    saved = get_save(page)
    seed(page, 10**32, producers={name:121 for name in saved['producers']},
         starch='9876543210', settings=dict(saved['settings'],uiScale=125,language='ru',potatoScale=120))
    for w,h in [(320,568),(360,800),(390,844),(430,932),(667,375),(780,425),
                (844,390),(1024,768),(1280,720),(1366,876),(1440,900),(1920,1080)]:
        page.set_viewport_size({'width':w,'height':h})
        for tab in ['auto','tools','upgrades','prestige','achievements','statistics','settings']:
            page.evaluate("""tab => part(tab==='settings' ? '[data-action=settings]' : 'aside [data-go='+tab+']').click()""",tab)
            violations = page.evaluate("""() => {
                const controls = ['header','.tabs','nav','.list','aside','main','.tool','.resources','.quantities','.prefs'];
                const bad = controls.filter(k=>part(k) && part(k).scrollWidth>part(k).clientWidth+2);
                const box = k=>part(k).getBoundingClientRect();
                if (box('.resources').right>box('.actions').left+1) bad.push('header collision');
                if (box('.tuber').bottom>box('.tool').top+12) bad.push('potato collision');
                return bad;
            }""")
            assert not violations,(w,h,tab,violations)
    print('PASS 12 viewport sizes × 7 panes at maximum text and potato scales',flush=True)


def main():
    errors = []
    handler = partial(Server,directory=ROOT)
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        origin = f'http://127.0.0.1:{server.server_port}'
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=which('chromium'))
                print('Chromium', browser.version,flush=True)
                mobile(start(browser,origin,errors,True))
                page = start(browser,origin,errors)
                controls(page)
                shop_and_saves(page)
                advanced(page)
                sizes(page)
                page.context.close()
                stages(start(browser,origin,errors))
                browser.close()
        finally:
            server.shutdown()
    assert not errors,errors
    print('PASS no page errors or external resources')


if __name__ == '__main__':
    main()
