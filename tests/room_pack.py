"""Inline the teaching room and fallback previews for offline classroom use."""
import base64
import json
from pathlib import Path
import sys

src = Path(__file__).resolve().parent.parent / 'lab' / '3d'


def data(path):
    return f'data:image/{path.suffix[1:]};base64,' + base64.b64encode(path.read_bytes()).decode()

page = (src / 'index.html').read_text(encoding='utf8').replace('?v=11','')
page = page.replace('../icon.png', data(src.parent / 'icon.png'))
page = page.replace('<link rel="stylesheet" href="room.css">', '<style>' + (src / 'room.css').read_text() + '</style>')
shots = {file.stem: data(file) for file in (src / 'preview').glob('*.webp')}
page = page.replace('</head>', '<script>window.machineShots=' + json.dumps(shots) + '</script></head>')
for name in ['three.js','lessons.js','machines.js','room.js']:
    code = (src / name).read_text()
    assert '</script' not in code.lower()
    page = page.replace(f'<script src="{name}"></script>', '<script>\n' + code + '\n</script>')
page += '\n<!--\n' + (src / 'THREE-LICENSE.txt').read_text() + '\n-->\n'
if __name__ == '__main__':
    dest = Path(sys.argv[1] if len(sys.argv) > 1 else 'mechanics-3d.html')
    dest.write_text(page, encoding='utf8')
    print(dest, dest.stat().st_size, 'bytes')
