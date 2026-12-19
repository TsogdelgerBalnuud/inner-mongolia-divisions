"""Produce a self-contained bilingual place sign editor from reviewed name records."""
import base64
import hashlib
import html
import json
from pathlib import Path
from urllib.parse import urlsplit


def _public(source):
    url = source.get('url')
    return bool(url and urlsplit(url).scheme in ('http', 'https') and urlsplit(url).hostname)


def admin_eligible(r):
    src = r['sources'][r['sourceIndex']]
    return (not src.get('excluded') and _public(src) and r['basis'] != '仅内部参考'
            and '缺公开全称' not in r.get('reviewFlags', []))


def village_reason(ref, zh):
    form = ref.get('form')
    if not form or not ref.get('mn'):
        return '暂无蒙古文参考，不自动转写。'
    if ref.get('signHold') or ref.get('imeReason'):
        return '原字或历史归属仍需复核，暂不生成标牌。'
    if form != '含通名':
        return f'仅有{form}，未核实对应的蒙汉地名全称。'
    if zh.endswith(('村委会社区', '嘎查社区', '居委会', '村委会')):
        return '统计用名含机构或社区称谓，与蒙古文通名的范围不同。'
    if not _public(ref):
        return '缺少公开来源。'
    return ''


def labels(rows, regular):
    """Keep the candidates that cannot be typeset visible, with reasons."""
    result = []
    for r in rows:
        src = r['sources'][r['sourceIndex']]
        missing = not admin_eligible(r)
        result.append(dict(
            code=r['code'], zh=r['name'], mn=r['mn'],
            parents=[n for n in (r['prefecture'], r['county']) if n],
            kind=r['level'], form=r['status'], flags=r['reviewFlags'],
            reason='主要依据缺公开链接或全称，暂不生成标牌。' if missing else '',
            source=src.get('title') or src['kind'], url=src['url'] if _public(src) else '',
            published=src.get('published', ''), note=r['reviewReason'],
            cited=src.get('mn', '') if src.get('mn') != r['mn'] else ''))
    for r in regular:
        ref = r.get('mnReference') or {}
        form = ref.get('form')
        zh = ref.get('zh') or r.get('placeName') or r['name']
        item = dict(code=r['code'], parents=[r['prefecture'], r['county'], r['town']],
                    zh=zh, old=r['name'], kind='村居', form=form or '暂无蒙古文')
        item['reason'] = village_reason(ref, zh)
        if ref.get('mn'):
            note = ref.get('note', '')
            if zh.endswith('嘎查村'):
                note = '中文底表含“嘎查村”，蒙古文用例可能只含“嘎查”。请复核通名。' + note
            item.update(mn=ref['mn'], note=note,
                        source=ref['kind'], url=ref['url'] if _public(ref) else '',
                        published=ref.get('published') or ref.get('modifiedAt', ''),
                        retrieved=ref.get('retrieved', ''), encoding=ref.get('encoding', ''))
        result.append(item)
    return result


def _json(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def render(root: Path, version: str, rows, regular) -> bytes:
    """Return a deterministic page. Creating or checking releases needs only stdlib."""
    def read(path):
        return (root / path).read_text(encoding='utf-8')

    names = labels(rows, regular)
    font = (root / 'assets/NotoSansMongolian-Regular.ttf').read_bytes()
    data = json.loads(read('assets/sign-outlines.json'))
    if data['fontSha256'] != hashlib.sha256(font).hexdigest():
        raise ValueError('标牌蒙古文字体有变动，请更新字形表，见 SIGNS.md')
    for item in names:
        if item['reason']:
            continue
        if item['mn'] not in data['runs'] or not all(c in data['han'] for c in item['zh']):
            raise ValueError(f"{item['code']} 缺标牌字形，请按 SIGNS.md 更新字形表")
    page = read('tools/signs-viewer.html')
    bindings = dict(
        VERSION=html.escape(version), APP=read('tools/signs-app.js'),
        VECTORS=read('tools/sign-vectors.js'), DATA=_json(names), PATHS=_json(data),
        FONT=base64.b64encode(font).decode('ascii'),
        LICENSE=html.escape('\n'.join(read(f) for f in
            ('LICENSE', 'assets/OFL.txt', 'assets/OFL-CJK.txt'))))
    for key, value in bindings.items():
        page = page.replace('@@' + key + '@@', value)
    return page.encode('utf-8')


def build(root: Path, version: str):
    root = Path(root)
    def load(name):
        return json.loads((root / 'data' / name).read_text(encoding='utf-8'))
    target = root / 'docs/signs.html'
    target.parent.mkdir(exist_ok=True)
    target.write_bytes(render(root, version, load('full.json')['records'], load('villages.json')))
    return target
