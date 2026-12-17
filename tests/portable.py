"""Verify the downloadable, server-free HTML in an offline browser."""
from pathlib import Path
from shutil import which
import json
from playwright.sync_api import sync_playwright, expect, Error

root = Path(__file__).resolve().parents[1]
version = json.loads((root / 'manifest.json').read_text(encoding='utf-8'))['version']
portable = root / 'dist' / f'PotatoST-{version}.html'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':1366,'height':876},offline=True)
    page.set_default_timeout(8_000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    origin = 'http://localhost/PotatoST.html'
    page.on('request', lambda r: errors.append(r.url)
            if r.url.startswith(('http:', 'https:')) and r.url != origin else None)
    try:
        page.goto(portable.as_uri())
        delivery = 'file:'
    except Error as error:
        if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(error):
            raise
        # Managed Chromium can disallow file navigation. Serve just the HTML
        # as an in-memory response. All networking remains offline.
        delivery = 'Playwright response (file: blocked by browser policy)'
        page.route(origin, lambda r:r.fulfill(body=portable.read_bytes(),content_type='text/html'))
        page.goto(origin)
    page.wait_for_selector('.sprite .tuber')
    page.evaluate('document.fonts.ready')
    assert page.evaluate('document.fonts.check("16px PotatoSTNunito")')
    assert page.locator('.potato').bounding_box()['height']>240
    for _ in range(10):
        page.locator('.potato').click()
    balance = page.locator('#balance')
    expect(balance).not_to_have_text('0')
    page.locator('[data-action=minimize]').click()
    page.reload()
    expect(balance).not_to_have_text('0')
    assert not errors, errors
    print('PASS offline HTML, embedded assets, click and reload, Chromium',browser.version, delivery)
    browser.close()
