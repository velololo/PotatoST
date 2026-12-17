"""Build the drop-in folder ZIP and an optional offline HTML with stdlib only.

The extension installed via Git already has everything it needs. This script
does not run at install time. Relative module specifiers in the portable file
are mapped to the same ES modules as the hosted version via an import map.
"""
import base64
import json
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'dist'
VERSION = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))['version']
MODULES = sorted((ROOT / 'src').glob('*.mjs'))
ASSETS = {'style.css':'text/css;charset=utf-8','Nunito.ttf':'font/ttf'}
LICENSES = ['LICENSE','OFL-Nunito.txt']


def data_uri(mime, data):
    return 'data:' + mime + ';base64,' + base64.b64encode(data).decode('ascii')


def portable():
    imports = {}
    for file in MODULES:
        code = file.read_text(encoding='utf-8')
        code = re.sub(r"from '\./([\w-]+\.mjs)'", r"from 'potatost/\1'", code)
        for name, mime in ASSETS.items():
            literal = f"new URL('../{name}', import.meta.url)"
            if literal in code:
                url = data_uri(mime, (ROOT / name).read_bytes())
                code = code.replace(literal, f'new URL("{url}")')
        if 'import.meta.url' in code:
            raise ValueError(f'Unresolved asset in {file.name}')
        imports['potatost/'+file.name] = data_uri('text/javascript;charset=utf-8', code.encode())
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    licenses = '\n'.join((ROOT / name).read_text(encoding='utf-8') for name in LICENSES)
    mapping = '<script type="importmap">'+json.dumps({'imports':imports})+'</script>'
    html = html.replace('</head>',mapping+'\n</head>').replace("'./src/ui.mjs'","'potatost/ui.mjs'")
    html = html.replace('</html>', '<!--\n'+licenses+'\n-->\n</html>')
    out = OUT / f'PotatoST-{VERSION}.html'
    out.write_text(html,encoding='utf-8')
    print(out)


def archive():
    files = [ROOT / file for file in ('manifest.json','index.js','index.html',*ASSETS,*LICENSES)]
    files += MODULES
    out = OUT / f'PotatoST-{VERSION}.zip'
    with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as bundle:
        for path in files:
            bundle.write(path, 'PotatoST/'+path.relative_to(ROOT).as_posix())
    with zipfile.ZipFile(out) as bundle:
        assert bundle.testzip() is None
        for path in files:
            assert bundle.read('PotatoST/'+path.relative_to(ROOT).as_posix()) == path.read_bytes()
    print(out)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    portable()
    archive()
