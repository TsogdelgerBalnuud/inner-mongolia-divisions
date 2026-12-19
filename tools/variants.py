"""Generate the same evidence-bearing search rows for Node and the offline page."""
import html
import json


def products(root, meta, villages, font, fill):
    def read(name):
        return (root / name).read_text(encoding='utf-8')

    def pack(value):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')

    data = json.loads(read('source/references/variants.json'))
    sources = data['sources']
    rows = []
    found = set()
    for r in villages:
        m = r['mnReference'] or {}
        case = data['records'].get(r['code'])
        ref = None
        if case:
            if (case['code'], case['historical']) != (r['code'], r['name']):
                raise ValueError('统计原称或代码已变化')
            found.add(r['code'])
            refs = [sources[k] for k in case['sources']]
            if case['type'] == 'variant' and case['town'] == r['town']:
                ref = ['variant', case['label'], case['locator'], refs[0]['url']]
            elif case['type'] == 'town':
                ref = ['town', case['town'], case['label'], refs[0]['url'], refs[1]['url'], refs[1]['published']]
            else:
                raise ValueError('须核对异写与所属乡镇')
        rows.append([r['code'], r['prefecture'], r['county'], r['town'], r['placeName'] or '',
                     r['name'], m.get('mn', ''), m.get('form', ''), m.get('kind', ''), m.get('url', ''),
                     m.get('published') or '', m.get('retrieved') or '', ref,
                     [o['name'] for o in r['observedCommittees']]])
    if found != set(data['records']):
        raise ValueError('异写依据存在未知统计代码')
    page = fill(read('tools/variant-viewer.html'), dict(
        FONT=font, NOTICES=html.escape(read('LICENSE') + '\n' + read('assets/OFL.txt')),
        VERSION=meta['version'], MCOUNT=f"{sum(bool(r[6]) for r in rows):,}",
        DATA=pack(rows), ENGINE=read('variant-index.js')))
    return {'data/variants.json': (pack(data)+'\n').encode(), 'docs/variants.html': page}
