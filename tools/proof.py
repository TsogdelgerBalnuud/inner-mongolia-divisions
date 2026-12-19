"""Build the self-contained traditional Mongolian place-name proofreader."""
import base64
import html
import json
import re
from pathlib import Path
from urllib.parse import urlsplit


def reference(source):
    """Retain the selected project's spelling separately from source evidence."""
    url = source.get('url') or ''
    if url and (urlsplit(url).scheme not in ('http', 'https') or not urlsplit(url).hostname):
        raise ValueError('地名校对资料地址无效')
    return {
        'kind': source['kind'], 'url': url, 'title': source.get('title') or source.get('field') or '',
        'mn': source.get('attested') or source.get('original') or source['mn'],
        'published': source.get('published') or '',
        'modified': (source.get('modifiedAt') or '')[:10],
        'checked': source.get('checkedOn') or source.get('retrieved') or '',
        'encoding': source.get('encoding') or '',
    }


def payload(full, villages):
    rows = []
    for item in full['records']:
        primary = reference(item['sources'][item['sourceIndex']])
        variants = {}
        for source in item['sources']:
            if (source.get('excluded') or source['kind'] == 'ONON 地图'
                    or not source.get('url') or not source.get('mn') or source['mn'] == item['mn']):
                continue
            # One original per attested spelling. Never index a rejected form,
            # internal transcription or dynamic map query as an alternative.
            variants.setdefault(source['mn'], reference(source))
        rows.append({
            'code': item['code'], 'name': item['name'], 'mn': item['mn'],
            'path': ' · '.join(filter(None, (item['prefecture'], item['county']))),
            'scope': item['level'] + ' · ' + item['status'], 'primary': primary,
            'variants': list(variants.values()), 'note': item['reviewReason'],
        })
    for item in villages:
        source = item.get('mnReference')
        if not source:
            continue
        rows.append({
            'code': item['code'], 'name': item['placeName'] or item['name'],
            'mn': source['mn'], 'primary': reference(source), 'variants': [],
            'path': ' · '.join([item['prefecture'], item['county'], item['town']]),
            'scope': '历史村居 · ' + source['form'], 'form': source['form'],
            'note': source.get('note') or '',
        })
    return rows


def render(root, version, full, villages):
    root = Path(root)
    rows = payload(full, villages)
    template = (root / 'tools/proof-viewer.html').read_text(encoding='utf-8')
    def read(name):
        return (root / name).read_text(encoding='utf-8')

    values = {
        'FONT': base64.b64encode((root / 'assets/NotoSansMongolian-Regular.ttf').read_bytes()).decode(),
        'LICENSE': html.escape(read('LICENSE') + '\n' + read('assets/OFL.txt')),
        'VERSION': html.escape(version),
        'DATA': json.dumps(rows, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003C'),
        'ENGINE': read('tools/proof.js'),
        'APP': read('tools/proof-app.js'),
        'NADMIN': f"{len(full['records']):,}",
        'NVILLAGES': f"{len(rows) - len(full['records']):,}",
        'ASOF': html.escape(full['source']['asOf']),
        'REVIEW': html.escape(full['source']['reviewDate']),
    }
    return re.sub(r'@@([A-Z]+)@@', lambda m: values[m[1]], template).encode('utf-8')


def build(root, version):
    root = Path(root)
    full = json.loads((root / 'data/full.json').read_bytes())
    villages = json.loads((root / 'data/villages.json').read_bytes())
    destination = root / 'docs/proof.html'
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(render(root, version, full, villages))
    return destination


if __name__ == '__main__':
    base = Path(__file__).resolve().parents[1]
    print(build(base, json.loads((base / 'data/full.json').read_bytes())['source']['version']))
