"""Run against one or more local clean SillyTavern checkouts with npm dependencies.

    python tests/st_integration.py /path/to/SillyTavern
    python tests/st_integration.py --profiles /path/to/SillyTavern

Set POTATOST_PREVIOUS to a 0.1.0 checkout to exercise a real save migration.
Requires git, Python Playwright, Chromium and Node.js. Uses temporary copies,
a read-only loopback Git fixture and a local deterministic Kobold stand-in.
"""
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright


SOURCE = Path(__file__).resolve().parents[1]
PREVIOUS = os.environ.get('POTATOST_PREVIOUS')
HOST = '127.0.0.1'
RESPONSE = 'This is a local integration test response.'


class Fixture(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def reply(self, body):
        data = json.dumps(body).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        url = urlparse(self.path)
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        if url.path in ('/PotatoST/info/refs', '/PotatoST/git-upload-pack') and url.query in ('', 'service=git-upload-pack'):
            env = dict(os.environ, GIT_PROJECT_ROOT=str(self.server.repository.parent),
                       GIT_HTTP_EXPORT_ALL='1', PATH_INFO=url.path, REQUEST_METHOD=self.command,
                       QUERY_STRING=url.query, CONTENT_TYPE=self.headers.get('Content-Type', ''),
                       CONTENT_LENGTH=str(len(body)), REMOTE_ADDR=HOST)
            raw = subprocess.check_output(['git', 'http-backend'], env=env, input=body)
            headers, data = raw.split(b'\r\n\r\n', 1)
            self.send_response(200)
            for header in headers.decode().split('\r\n'):
                self.send_header(*header.split(': ', 1))
            self.end_headers()
            self.wfile.write(data)
        elif url.path.endswith('/version'):
            self.reply({'result': '1.2.0'})
        elif url.path == '/api/v1/model':
            self.reply({'result': 'LocalTest'})
        elif url.path == '/api/v1/generate':
            self.server.prompts.append(json.loads(body)['prompt'])
            self.server.resume.wait(timeout=30)
            self.reply({'results': [{'text': RESPONSE}]})
        else:
            self.send_error(404)

    do_POST = do_GET


def snapshot(repository, revision):
    def git(*args):
        subprocess.run(['git', '-C', repository, *args], check=True, stdout=subprocess.DEVNULL)

    if revision == 1:
        repository.mkdir(parents=True)
        git('init', '-b', 'testing')
    source = Path(PREVIOUS).resolve() if PREVIOUS and revision == 1 else SOURCE
    for file in ('index.js', 'manifest.json', 'style.css', 'Nunito.ttf', 'OFL-Nunito.txt'):
        shutil.copy(source / file, repository)
    shutil.copytree(source / 'src', repository / 'src', dirs_exist_ok=True)
    (repository / 'revision.txt').write_text(str(revision))
    git('add', '.')
    git('-c', 'user.name=Local Test', '-c', 'user.email=test@example.invalid',
        'commit', '-m', 'Test fixture ' + str(revision))


def copy_server(checkout, root, endpoint):
    root.mkdir()
    for folder in ('public', 'default', 'src'):
        shutil.copytree(checkout / folder, root / folder, ignore=shutil.ignore_patterns('third-party'))
    for file in ('package.json', 'server.js', 'plugins.js', 'webpack.config.js'):
        shutil.copy(checkout / file, root)
    (root / 'node_modules').symlink_to(checkout / 'node_modules', target_is_directory=True)
    config = (root / 'default/config.yaml').read_text()
    config = config.replace('  enabled: true', '  enabled: false', 1)
    config = config.replace('autoDownload: true', 'autoDownload: false').replace('autoUpdate: true', 'autoUpdate: false')
    assert '\nlisten: false' in config and 'enabled: false' in config.split('browserLaunch:')[1].split('browser:')[0]
    (root / 'config.yaml').write_text(config)
    content = root / 'default/content'
    settings_file = content / 'settings.json'
    settings = json.loads(settings_file.read_text())
    settings.update(firstRun=False, main_api='kobold', api_server=endpoint + '/api')
    settings['kai_settings'].update(api_server=settings['api_server'], streaming_kobold=False)
    settings['extension_settings'].update(notifyUpdates=False)
    settings_file.write_text(json.dumps(settings))
    characters = root / 'data/default-user/characters'
    characters.mkdir(parents=True)
    shutil.copy(content / 'default_Seraphina.png', characters / 'Other.png')


def exercise(browser, origin, endpoint, fixture):
    page = browser.new_page(viewport={'width': 1366, 'height': 876}, locale='en-US')
    page.set_default_timeout(30_000)
    errors, mimes = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda r: mimes.append(r.headers.get('content-type', ''))
            if '/PotatoST/' in r.url and r.url.endswith('.mjs') else None)
    page.route('**/*', lambda route: route.continue_()
               if route.request.url.startswith((origin + '/', 'blob:', 'data:')) else route.abort())

    def context(script):
        return page.evaluate('async () => { const ctx = SillyTavern.getContext();' + script + '}')

    def ready():
        page.wait_for_selector('#extensionsMenuButton', state='attached')
        page.wait_for_selector('.splash-screen', state='hidden')

    def peel():
        # Use actual mouse events in the centre of the playing surface.
        box = potato.bounding_box()
        page.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)

    def open_wand():
        page.click('#extensionsMenuButton')
        page.click('#potatost-wand')
        potato.wait_for()

    potato = page.locator('#potatost-root .potato')
    balance = page.locator('#potatost-root #balance')
    def button(name):
        return page.locator(f'#potatost-root [data-action="{name}"]')

    page.goto(origin)
    ready()
    page.click('#extensions-settings-button .drawer-icon')
    page.click('#third_party_extension_button')
    page.fill('dialog[open] .popup-input', endpoint + '/PotatoST')
    page.click('dialog[open] .popup-button-ok')
    page.click('dialog[open] :text("Yes, install it")')
    page.click('#potatost-settings')
    potato.wait_for()
    assert balance.inner_text() == '0'
    peel()
    potato.press('Space')
    button('minimize').click()
    page.click('#potatost-root .restore')
    button('close').click()
    assert not potato.is_visible()
    page.wait_for_timeout(350)
    if page.is_visible('#rm_extensions_block'):
        page.click('#extensions-settings-button .drawer-icon')
    assert not fixture.prompts
    assert context('return ctx.characters.length') == 2

    # Only the test host sends this message. The fixture blocks its response
    # until PotatoST accepts enough input to actually complete a potato.
    context('await ctx.selectCharacterById(0, {switchMenu:false})')
    before = context('return ctx.chat.length')
    context('document.querySelector("#api_button").click()')
    page.wait_for_function("SillyTavern.getContext().onlineStatus === 'LocalTest'")
    page.fill('#send_textarea', 'Local check')
    with page.expect_request('**/api/backends/kobold/generate'):
        page.click('#send_but')
    open_wand()
    for _ in range(8):
        peel()
    page.wait_for_function("""document.querySelector('#potatost-root')
        .shadowRoot.querySelector('#balance').textContent !== '0'""")
    assert len(fixture.prompts) == 1 and 'PotatoST' not in fixture.prompts[0]
    fixture.resume.set()
    page.wait_for_function('text => SillyTavern.getContext().chat.at(-1)?.mes === text', arg=RESPONSE)
    assert context('return ctx.chat.length') == before + 2
    messages = context('return ctx.chat.map(x => x.mes)')
    potato.press('Enter')
    page.wait_for_function('() => new Promise(done => requestAnimationFrame(() => done(true)))')
    assert messages == context('return ctx.chat.map(x => x.mes)')
    saved = balance.inner_text()
    mask = page.locator('#potatost-root .sprite .skin-mask')
    skin = mask.get_attribute('d')
    context('await ctx.openCharacterChat("OtherChat")')
    assert context('return ctx.getCurrentChatId()') == 'OtherChat'
    context('await ctx.selectCharacterById(1, {switchMenu:false})')
    assert context('return String(ctx.characterId)') == '1'
    assert balance.inner_text() == saved
    button('close').click()

    if PREVIOUS:
        prefix = 'PotatoST/st%3Adefault-user/'
        old = page.evaluate('key=>localStorage.getItem(key)', prefix+'save')
        assert json.loads(old)['version']==2 and json.loads(old)['potato']['used'] > 0
    snapshot(fixture.repository, 2)
    result = context("""
        const response = await fetch('/api/extensions/update', {
            method:'POST', headers:ctx.getRequestHeaders(),
            body:JSON.stringify({extensionName:'PotatoST',global:false})
        });
        return await response.json();
    """)
    assert result['isUpToDate'] is False, result
    page.reload()
    ready()
    open_wand()
    assert balance.inner_text() == saved, (balance.inner_text(),saved)
    assert mask.get_attribute('d') == skin
    if PREVIOUS:
        assert page.evaluate('key=>localStorage.getItem(key)',prefix+'pre-v3') == old
        new = json.loads(page.evaluate('key=>localStorage.getItem(key)',prefix+'save'))
        assert new['version']==3 and 'mode' not in new['settings']
        for field in ('balance','cycle','manual','auto','lifetime','potato'):
            assert new[field] == json.loads(old)[field]
        assert page.locator('#potatost-root [data-action=mode]').count()==0
        peel()
        page.wait_for_function('previous=>document.querySelector("#potatost-root").shadowRoot.querySelector(".skin-mask").getAttribute("d")!==previous',arg=skin)
        print('PASS 0.1.0 update, initial skin, stats, archive, next click', flush=True)
    assert mimes and all('javascript' in mime for mime in mimes)
    assert len(fixture.prompts) == 1
    context("const m=await import('/scripts/extensions.js'); await m.disableExtension('third-party/PotatoST',false)")
    assert page.locator('#potatost-root, #potatost-wand, #potatost-settings').count() == 0
    assert not errors, errors
    page.close()


def install_zip(server, handle):
    version = json.loads((SOURCE / 'manifest.json').read_text())['version']
    with zipfile.ZipFile(SOURCE / 'dist' / f'PotatoST-{version}.zip') as archive:
        assert archive.testzip() is None
        assert 'PotatoST/manifest.json' in archive.namelist()
        archive.extractall(server / 'data' / handle / 'extensions')


def profiles(browser, origin, server):
    # A disposable server with its own data root and two local test profiles.
    page = browser.new_page(viewport={'width': 390, 'height': 844},
                            has_touch=True, is_mobile=True, locale='ru-RU')
    page.set_default_timeout(30_000)
    page.route('**/*', lambda route: route.continue_()
               if route.request.url.startswith((origin + '/', 'blob:', 'data:')) else route.abort())
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin)

    def login(handle):
        page.wait_for_selector('#potatost-settings,.userHandle',state='attached')
        if page.locator('.userHandle:visible').count():
            page.locator('.userHandle:visible', has_text=handle).click()
        page.wait_for_selector('#potatost-wand',state='attached')
        page.wait_for_selector('.splash-screen',state='hidden')
        assert page.evaluate('async () => (await import("/scripts/user.js")).getCurrentUserHandle()') == handle

    def logout():
        page.evaluate("""async()=>await fetch('/api/users/logout',{
            method:'POST',headers:SillyTavern.getContext().getRequestHeaders()})""")
        page.goto(origin)

    def play():
        page.click('#extensionsMenuButton')
        page.click('#potatost-wand')
        page.wait_for_selector('#potatost-root .sprite .tuber')
        assert page.evaluate("""() => {
            const root = document.querySelector('#potatost-root').shadowRoot;
            const row = root.querySelector('header');
            const r = root.querySelector('.potato').getBoundingClientRect();
            return row.clientWidth >= row.scrollWidth && row.getBoundingClientRect().width <= innerWidth
                && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2) === root.host;
        }""")

    login('default-user')
    created = page.evaluate("""async() => {
        const r=await fetch('/api/users/create', {method:'POST',
            headers:SillyTavern.getContext().getRequestHeaders(),
            body:JSON.stringify({name:'Tester',handle:'tester'})});
        return r.ok && (await r.json()).handle;
    }""")
    assert created == 'tester'
    install_zip(server, 'tester')
    potato = page.locator('#potatost-root .potato')
    close = page.locator('#potatost-root [data-action=close]')
    balance = page.locator('#potatost-root #balance')
    play()
    for _ in range(10):
        potato.tap()
    page.wait_for_function("""document.querySelector('#potatost-root')
        .shadowRoot.querySelector('#balance').textContent !== '0'""")
    saved = balance.inner_text()
    size = page.locator('#potatost-root [data-action=size]')
    size.tap()
    page.locator('#potatost-root [data-action=minimize]').tap()
    page.locator('#potatost-root .restore').tap()
    size.tap()
    assert saved == balance.inner_text()
    close.click()
    logout()
    login('tester')
    play()
    assert balance.inner_text() == '0'
    close.click()
    logout()
    login('default-user')
    play()
    assert saved == balance.inner_text()
    close.click()
    assert not errors, errors
    page.close()


def run(browser, checkout, tmp, multi=False):
    version = json.loads((checkout / 'package.json').read_text())['version']
    print(f'SillyTavern {version} · Chromium {browser.version}', flush=True)
    with ThreadingHTTPServer((HOST, 0), Fixture) as fixture:
        fixture.resume = threading.Event()
        fixture.prompts = []
        fixture.repository = tmp / 'fixtures/PotatoST'
        snapshot(fixture.repository, 1)
        endpoint = f'http://{HOST}:{fixture.server_port}'
        server = tmp / 'SillyTavern'
        copy_server(checkout, server, endpoint)
        if multi:
            config = server / 'config.yaml'
            config.write_text(config.read_text().replace('enableUserAccounts: false','enableUserAccounts: true'))
            install_zip(server, 'default-user')
        threading.Thread(target=fixture.serve_forever, daemon=True).start()
        with socket.socket() as sock:
            sock.bind((HOST, 0))
            port = sock.getsockname()[1]
        with (tmp / 'server.log').open('w+') as log:
            process = subprocess.Popen(['node', '--preserve-symlinks', 'server.js', '--port', str(port)], cwd=server,
                                       stdout=log, stderr=subprocess.STDOUT)
            try:
                for _ in range(240):
                    if process.poll() is not None:
                        log.seek(0)
                        raise RuntimeError(log.read()[-2000:])
                    try:
                        socket.create_connection((HOST, port), timeout=1).close()
                        break
                    except OSError:
                        time.sleep(0.5)
                else:
                    raise TimeoutError('ST startup')
                try:
                    if multi:
                        profiles(browser, f'http://{HOST}:{port}', server)
                    else:
                        exercise(browser, f'http://{HOST}:{port}', endpoint, fixture)
                except Exception:
                    if os.environ.get('POTATOST_DEBUG'):
                        for context in browser.contexts:
                            for page in context.pages:
                                page.screenshot(path='st-failure.png')
                        log.seek(0)
                        print(log.read()[-2500:])
                    raise
                print('PASS', flush=True)
            finally:
                fixture.resume.set()
                process.terminate()
                process.wait(timeout=15)
                fixture.shutdown()


if __name__ == '__main__':
    multi = '--profiles' in sys.argv
    if multi:
        sys.argv.remove('--profiles')
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which('chromium'))
        for path in sys.argv[1:]:
            with tempfile.TemporaryDirectory() as temporary:
                run(browser, Path(path).resolve(), Path(temporary).resolve(), multi)
        browser.close()
