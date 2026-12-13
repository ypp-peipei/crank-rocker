"""Build an offline, single-page copy from the static files under lab/."""
from base64 import b64encode
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parent.parent / 'lab'
out = Path(sys.argv[1] if len(sys.argv) > 1 else 'mechanics-lab.html')
html = (root / 'index.html').read_text(encoding='utf-8')
css = (root / 'style.css').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="./style.css">', '<style>' + css + '</style>')

def script(match):
    src = (root / match.group(1)).read_text(encoding='utf-8')
    assert '</script' not in src.lower()
    return '<script>\n' + src + '\n</script>'

html = re.sub(r'<script src="([\w.-]+\.js)"></script>', script, html)
icon = 'data:image/png;base64,' + b64encode((root / 'icon.png').read_bytes()).decode()
html = html.replace('"./icon.png"', '"' + icon + '"').replace('"icon.png"', '"' + icon + '"')
out.write_text(html, encoding='utf-8')
print(out, out.stat().st_size, 'bytes')
