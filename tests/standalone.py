"""Build an offline, single-page copy from the static files under lab/."""
from base64 import b64encode
from pathlib import Path
from html import escape
import json
import re
import sys
from room_pack import page as room_html, shots

root = Path(__file__).resolve().parent.parent / 'lab'
out = Path(sys.argv[1] if len(sys.argv) > 1 else 'mechanics-lab.html')
html = (root / 'index.html').read_text(encoding='utf-8').replace('?v=11','')
css = (root / 'style.css').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="./style.css">', '<style>' + css + '</style>')

def script(match):
    src = (root / match.group(1)).read_text(encoding='utf-8')
    assert '</script' not in src.lower()
    return '<script>\n' + src + '\n</script>'

html = re.sub(r'<script src="([\w./-]+\.js)"></script>', script, html)
icon = 'data:image/png;base64,' + b64encode((root / 'icon.png').read_bytes()).decode()
html = html.replace('"./icon.png"', '"' + icon + '"').replace('"icon.png"', '"' + icon + '"')
# Keep the room inert until the learner opens lab 11. The embedded document has its own JS scope.
bundle = '<template id="roomBundle">' + escape(room_html, quote=False) + '</template>'
html = html.replace('<body>', '<body>' + bundle + '<script>window.machineShots=' + json.dumps(shots) + '</script>', 1)
out.write_text(html, encoding='utf-8')
print(out, out.stat().st_size, 'bytes')
