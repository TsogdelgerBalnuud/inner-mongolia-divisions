"""Build the address parser, cascading selector and standalone Rime tables offline."""
import io
import json
import re
import zipfile
from collections import defaultdict

if __package__:
    from . import villages, village_review
else:
    import villages, village_review


def picker(payload, read, script_json):
    # The native selectors only need labels, paths and scope. Exclude addresses,
    # search aliases and keyboard metadata to keep the mini program data small.
    compact = {'version': payload['version']}
    for scope in ('admin', 'history'):
        edition = payload[scope]
        compact[scope] = dict(asOf=edition['asOf'], rows=[
            node[:6] if node[4] else node[:4] for node in edition['nodes']])
    folder = 'components/diming-picker/'
    data = ('// ODbL 1.0 · © OpenStreetMap contributors · see README.md\nmodule.exports = '
            + script_json(compact) + '\n').encode()
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w') as archive:
        for name in ['LICENSE', 'LICENSE-MIT', 'README.md', folder + 'dataset.js', folder + 'model.js',
                     *(base + 'index.' + ext for base in (folder, 'pages/example/')
                       for ext in ('js', 'json', 'wxml', 'wxss'))]:
            item = zipfile.ZipInfo(name)
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            if name == folder + 'dataset.js':
                body = data
            else:
                body = read(name if name.startswith('LICENSE') else 'miniprogram/' + name).encode()
            archive.writestr(item, body)
    return {'data/diming-picker.zip': out.getvalue()}


def rime(version, tables, read):
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w') as archive:
        def add(name, text):
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, text.encode())
        for name in ('LICENSE', 'LICENSE-MIT'):
            add(name, read(name))
        add('README.txt', read('tools/rime.txt').replace('@@VERSION@@', version))
        for scheme, title in [('diming','内蒙古地名·蒙古文'), ('diming_zh','内蒙古地名·中文')]:
            add(scheme + '.schema.yaml', f'''# Rime schema
schema:
  schema_id: {scheme}
  name: {title}
  version: "{version}"
engine:
  processors: [ascii_composer, speller, selector, navigator, express_editor]
  segmentors: [ascii_segmentor, abc_segmentor, fallback_segmentor]
  translators: [table_translator]
  filters: [uniquifier]
speller:
  alphabet: abcdefghijklmnopqrstuvwxyz
translator:
  dictionary: {scheme}
  enable_sentence: false
  enable_user_dict: false
  enable_completion: true
''')
            add(scheme + '.dict.yaml', f'''# Rime dictionary
# ODbL 1.0 · © OpenStreetMap contributors · see README.txt
---
name: {scheme}
version: "{version}"
sort: original
use_preset_vocabulary: false
...
''' + ''.join(f'{text}\t{key}\n' for text, key in tables[scheme]))
    return out.getvalue()


def products(meta, rows, regular, read, script_json):
    aliases = defaultdict(list)
    for a in json.loads(read('source/references/aliases.json')):
        if a['type'] == '简称':
            aliases[a['code']].append(a['name'])
    spellings = {}
    for line in read('source/references/ime-pinyin.tsv').splitlines():
        name, syllables = line.split('\t')
        parts = syllables.split(' ')
        if (name in spellings or len(parts) != len(name)
                or not all(re.fullmatch('[a-z]+', s) for s in parts)):
            raise ValueError('请检查拼音表 ' + name)
        spellings[name] = (''.join(parts), ''.join(s[0] for s in parts))
    tables = {'diming': {}, 'diming_zh': {}}
    csv_rows = []

    def words(code, name, date, mn, form, zh_url, mn_url, published, place_path):
        py, initials = spellings[name]
        output = mn if form in ('含通名', '项目选用') else ''
        for key in (py, initials):
            tables['diming_zh'][name, key] = True
            if output:
                tables['diming'][output, key] = True
        if form == '项目选用' and not mn_url:
            mn_url = f"https://github.com/{meta['repository']}/blob/v{meta['version']}/data/full.json"
        csv_rows.append([code, date, place_path, name, py, initials, output, form, zh_url, mn_url, published,
                         meta['reviewDate'] if mn else None])
        return [py, initials]

    admin = []
    for row in rows:
        c, name, mn = row['code'], row['name'], row['mn']
        more = list(aliases[c])
        if name.endswith('街道'):
            more.append(name + '办事处')
        source = row['sources'][row['sourceIndex']]
        path = ' / '.join(x for x in [row['prefecture'], row['county'], name] if x)
        admin.append([c, row['parentCode'], list(meta['levels']).index(row['level']),
                      name, mn, '项目选用', more, *words(c, name, meta['asOf'], mn, '项目选用',
                      meta['url'], source['url'], source.get('published'), path)])
    parents = {'15': ['15', None, 0, '内蒙古自治区', None, None, aliases['150000']]}
    leaves = []
    for row in regular:
        c = row['code']
        parent = '15'
        for depth, (field, width) in enumerate([('prefecture',4), ('county',6), ('town',9)], 1):
            code = c[:width]
            name = row[field]
            more = list(aliases[code.ljust(6, '0')]) if depth < 3 else []
            if name.endswith('街道办事处'):
                more.append(name.removesuffix('办事处'))
            node = [code, parent, depth, name, None, None, more]
            if parents.setdefault(code, node) != node:
                raise ValueError('统计上级名称冲突 ' + code)
            parent = code
        place = row['placeName']
        more = [row['name']] + [o['name'] for o in row['observedCommittees']]
        ref = row['mnReference'] or {}
        mn, form = ref.get('mn'), ref.get('form')
        path = ' / '.join([row['prefecture'], row['county'], row['town'], place or row['name']])
        ime_form = form if ref.get('ime', True) else ref.get('imeReason', '转写待复核')
        keys = words(c, place, villages.AS_OF, mn, ime_form, villages.ORIGIN + '/villages.csv',
                     ref.get('url'), ref.get('published') or ref.get('modifiedAt'), path) if place else []
        leaves.append([c, parent, 4, place or row['name'], mn, form, sorted(set(more) - {place}), *keys])
    if set(spellings) != {r[3] for r in csv_rows}:
        raise ValueError('拼音表与本版地名不符')
    payload = dict(version=meta['version'], admin=dict(asOf=meta['asOf'], nodes=admin),
                   history=dict(asOf=villages.AS_OF, nodes=list(parents.values()) + leaves))
    script = read('tools/region-kit.js').replace('@@PAYLOAD@@', script_json(payload))
    header = ['代码','底表截至','层级路径','地名','全拼键','首字母键','蒙古文输出','蒙古文依据范围',
              '中文上游','蒙古文参考','蒙古文来源发布日期或修订时间','项目蒙古文核对日']
    return {**picker(payload, read, script_json), 'docs/diming.js':script.encode(), 'data/ime.csv':village_review.csv_data(header, csv_rows),
            'data/diming-rime.zip':rime(meta['version'],tables,read)}
