"""Refresh the offline path cache. Not imported by the normal build.

Requires fontTools and hb-shape only when adding new name strings. See SIGNS.md.
All sources are local. Do not infer Mongolian typography from isolated codepoints.
"""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

from signs import admin_eligible, village_reason

ROOT = Path(__file__).resolve().parents[1]
CJK_SHA = 'ca094f6b0001fb048ca39ddd797a0cdb0179e1e55c6561e111c49c3e6a61d7b7'


class PathPen(BasePen):
    """Common subset of SVG & PDF. BasePen converts TrueType quadratics to cubics."""
    def __init__(self, glyphs):
        super().__init__(glyphs)
        self.commands = []

    @staticmethod
    def _coord(value):
        value = round(value, 3)
        return int(value) if int(value) == value else value

    def _emit(self, op, *points):
        self.commands.append([op, *(self._coord(n) for p in points for n in p)])

    def _moveTo(self, p):
        self._emit('M', p)

    def _lineTo(self, p):
        self._emit('L', p)

    def _curveToOne(self, a, b, c):
        self._emit('C', a, b, c)

    def _closePath(self):
        self._emit('Z')

    def draw(self, glyph):
        self.commands = []
        self.glyphSet[glyph].draw(self)
        return self.commands


def make(root, cjk):
    font = root / 'assets/NotoSansMongolian-Regular.ttf'
    if hashlib.sha256(cjk.read_bytes()).hexdigest() != CJK_SHA:
        raise ValueError('中文字体文件有变动，需核对来源及授权')
    def read(path):
        return json.loads(path.read_text(encoding='utf-8'))
    # Refresh directly from the source, even when the checked-in exports are stale.
    source = root / 'source'
    names = [dict(zh=r['name'], mn=r['mn']) for path in source.glob('15*.json')
             for r in read(path) if admin_eligible(r)]
    for filename in ('local-mn.json', 'village-mn.json'):
        refs = read(source / 'references' / filename)
        names.extend(ref for ref in refs.values() if not village_reason(ref, ref['zh']))
    text = sorted({item['mn'] for item in names})
    if any(not s or s.strip() != s or '\n' in s or '\r' in s for s in text):
        raise ValueError('蒙古文名称有空行或多余间隔')
    shaped = subprocess.run([
        'hb-shape', str(font), '--output-format=json', '--no-glyph-names',
        '--script=mong', '--language=mn', '--direction=ltr', '--text-file=-'],
        input='\n'.join(text)+'\n', capture_output=True, encoding='utf-8', check=True)
    mn, zh = TTFont(font), TTFont(cjk)
    if any(face['head'].unitsPerEm != 1000 for face in (mn, zh)):
        raise ValueError('字体设计单位有变化')
    glyphs, runs = {}, {}
    pen = PathPen(mn.getGlyphSet())
    for name, line in zip(text, shaped.stdout.splitlines(), strict=True):
        pos, segments = 0, [[]]
        for g in json.loads(line):
            gid = g['g']
            if not gid or g['ay']:
                raise ValueError('缺字或异常方向 ' + name)
            if gid not in glyphs:
                glyphs[gid] = pen.draw(mn.getGlyphName(gid))
            # Keep the original horizontal advance between all words. A line
            # break may be inserted only at U+0020, never at MVS, NNBSP or FVS.
            if name[g['cl']] == ' ':
                segments.append([])
            elif glyphs[gid]:
                segments[-1].append([gid, pos + g['dx'], g['dy']])
            pos += g['ax']
        if not all(segments):
            raise ValueError('空白分词 ' + name)
        runs[name] = segments
    cmap, pen = zh.getBestCmap(), PathPen(zh.getGlyphSet())
    han = {ch: pen.draw(cmap[ord(ch)]) for ch in sorted(set(''.join(d['zh'] for d in names)))}
    return dict(license='OFL-1.1 • assets/OFL.txt • assets/OFL-CJK.txt',
                fontSha256=hashlib.sha256(font.read_bytes()).hexdigest(), cjkSha256=CJK_SHA,
                han=han, glyphs={k: v for k, v in sorted(glyphs.items()) if v}, runs=runs)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cjk', type=Path, help='NotoSansCJKsc-Medium.otf / Sans2.004')
    args = parser.parse_args()
    cache = make(ROOT, args.cjk)
    # One record per line keeps diffs readable when new names are added.
    def compact(value):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    def block(value):
        if not isinstance(value, dict):
            return compact(value)
        return '{\n' + ',\n'.join(compact(str(k))+':'+compact(v)
                                  for k, v in value.items()) + '\n}'
    output = '{\n' + ',\n'.join(compact(k)+':'+block(v) for k, v in cache.items()) + '\n}\n'
    (ROOT / 'assets/sign-outlines.json').write_text(output, encoding='utf-8')
    print(f"{len(cache['han'])} 个汉字，{len(cache['runs'])} 个蒙古文名称")
