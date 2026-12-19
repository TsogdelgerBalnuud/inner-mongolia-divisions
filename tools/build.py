"""Build and verify the public exports. Requires Python 3.10+, no dependencies."""
import argparse
import base64
import csv
import hashlib
import html
import io
import zipfile
import json
import re
from collections import Counter
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

if __package__:
    from . import villages, village_mn, village_review, batch, toolkit, localdata, history, variants, research, signs, offline, proof
else:
    import villages, village_mn, village_review, batch, toolkit, localdata, history, variants, research, signs, offline, proof

ROOT = Path(__file__).resolve().parents[1]
FIELDS = ('code', 'name', 'mn', 'parentCode', 'level', 'type', 'prefecture', 'county', 'status')
LEVELS = ('省级', '地级', '县级', '乡级')
TYPES = (
    ('自治区',), ('地级市', '盟'), ('市辖区', '县级市', '旗', '自治旗', '县'),
    ('街道', '镇', '乡', '民族乡', '苏木', '民族苏木')
)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


def url_host(url):
    parts = urlsplit(url)
    require(parts.scheme in ('https', 'http') and parts.hostname and not parts.username
            and not parts.password and not re.search(r'[\s<>"]', url), f'非法链接 {url}')
    return parts.hostname


def normalized(text):
    """Only for comparing historical sources. Never rewrite an adopted spelling."""
    text = re.sub('[\u200b-\u200d]', '', text)
    text = re.sub('[ \u00a0]*[\u180e\u202f][ \u00a0]*', '\u180e', text)
    return re.sub(' +', ' ', text.strip())


def validate_record(r, meta):
    code = r['code']
    level = LEVELS.index(r['level'])
    require(re.fullmatch(r'15[0-9]{4}(?:[0-9]{3})?', code), f'{code} 区划代码格式')
    if code == '150000':
        parent, depth = None, 0
    elif len(code) == 9:
        parent, depth = code[:6], 3
    elif code.endswith('00'):
        parent, depth = '150000', 1
    else:
        parent, depth = code[:4] + '00', 2
    require((parent, depth) == (r['parentCode'], level) and r['type'] in TYPES[level],
            f'{code} 上级、层级或类型不符')
    require(r['name'].strip() == r['name'] and r['name'] and r['reviewReason'].strip(), f'{code} 缺名称或依据')
    require(r['status'] in meta['labels'] and r['basis'] in ('政府名录', '政务用例', '公开资料', '仅内部参考'),
            f'{code} 选用类别有误')
    if r['status'] == '人工确认':
        require(date.fromisoformat(r['confirmedOn']) <= date.fromisoformat(meta['reviewDate']), f'{code} 复核日期')
    # Each separator belongs between Mongolian letters. FVS immediately follows its letter.
    part = r'(?:[\u1820-\u1842][\u180b-\u180d\u180f]?)+'
    require(re.fullmatch(part + '(?:[ \u180e]' + part + ')*', r['mn']), f'{code} 蒙古文或间隔无效')
    refs = r['sources']
    require(refs, f'{code} 没有来源')
    matches = []
    for i, s in enumerate(refs):
        require(all(s[k].strip() for k in ('title', 'kind', 'mn', 'note')), f'{code} 来源 {i} 不完整')
        require(s['encoding'] in ('Unicode', '蒙科立转写'), f'{code} 来源 {i} 编码')
        require((s['url'] is None) == (s['kind'] == '项目审阅'), f'{code} 来源 {i} 链接')
        if 'checkedOn' in s:
            checked = date.fromisoformat(s['checkedOn'])
            if s.get('published'):
                require(date.fromisoformat(s['published']) <= checked, f'{code} 来源日期顺序异常')
        if s['url'] is not None:
            gov = url_host(s['url']).endswith('.gov.cn')
            if gov and not s.get('excluded') and s['encoding'] == 'Unicode' and normalized(s['mn']) == r['mn']:
                matches.append(i)
    for key in ('sourceIndex', 'governmentIndex', 'governmentMatchIndex'):
        i = r[key]
        if key != 'sourceIndex' and i is None:
            continue
        require(type(i) is int and 0 <= i < len(refs) and not refs[i].get('excluded'), f'{code} {key} 索引有误')
        if key != 'sourceIndex':
            require(refs[i]['url'] and url_host(refs[i]['url']).endswith('.gov.cn'), f'{code} 非政府链接')
    require(r['governmentMatchIndex'] in (matches or [None]), f'{code} 政府原文匹配不符')
    require(r['edited'] is (normalized(refs[r['sourceIndex']]['mn']) != r['mn']), f'{code} edited 不符')
    for ref in r.get('background', []):
        require(ref['title'].strip() and url_host(ref['url']), f'{code} 沿革链接')
    for k in ('name', 'type', 'level', 'reviewReason', 'basis', 'status'):
        require(not r[k].lstrip().startswith(('=', '+', '-', '@')), f'{code} 不安全的 CSV 字段 {k}')


def load():
    meta = json.loads(read('source/meta.json'))
    require(re.fullmatch(r'\d+\.\d+\.\d+', meta['version']), '数据版本号')
    require(re.fullmatch(r'[\w.-]+/[\w.-]+', meta['repository']), '仓库名')
    require(date.fromisoformat(meta['asOf']) <= date.fromisoformat(meta['published'])
            <= date.fromisoformat(meta['reviewDate']), '请核对元数据中的三个日期')
    for key in ('url', 'mongolianSource', 'chineseSeats'):
        url_host(meta[key])
    rows = {}
    for file in sorted((ROOT / 'source').glob('*.json')):
        if file.name == 'meta.json':
            continue
        bucket = json.loads(read(file))
        require(bucket and bucket[0]['code'] == file.stem, f'{file.name} 缺少首条记录')
        for r in bucket:
            c = r['code']
            require(c[:4] + '00' == file.stem and c not in rows, f'{c} 文件不符或代码重复')
            validate_record(r, meta)
            rows[c] = r
    require(Counter(r['level'] for r in rows.values()) == meta['levels'], '各层级计数与 meta.json 不同')
    require(set(meta['spacing']['adjustedCodes']) <= rows.keys(), '间隔复查含失效代码')
    for c, r in rows.items():
        p = r['parentCode']
        require(p is None or p in rows, f'{c} 缺少上级 {p}')
        r['prefecture'] = rows[c[:4]+'00']['name'] if r['level'] in LEVELS[2:] else ''
        r['county'] = rows[c[:6]]['name'] if r['level'] == '乡级' else ''
    return meta, [rows[c] for c in sorted(rows)]


def encode(obj):
    return (json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '\n').encode()


def script_json(doc):
    return encode(doc).decode().strip().replace('<', r'\u003c')


def shared_entries(meta):
    repo = meta['repository']
    return {
        'REPO': 'https://github.com/' + repo,
        'RAW': 'https://raw.githubusercontent.com/' + repo + '/main',
        'FONT': base64.b64encode((ROOT / 'assets/NotoSansMongolian-Regular.ttf').read_bytes()).decode(),
        'OFL': html.escape(read('assets/OFL.txt')),
    }


def render(doc):
    entries = shared_entries(doc['source'])
    entries.update(SEARCH=read('search.js'), DATA=script_json(doc))
    return fill_template(read('tools/viewer.html'), entries)


def fill_template(template, entries):
    for key in entries:
        require(template.count(f'@@{key}@@') == 1, f'网页占位符异常 {key}')
    return re.sub(r'@@([A-Z_]+)@@', lambda m: entries[m[1]], template).encode()


def homonyms(rows):
    report = {}
    for field in ('name', 'mn'):
        groups = {}
        for r in rows:
            groups.setdefault(r[field], []).append(r)
        report[field] = [
            {'name': value, 'codes': [r['code'] for r in group],
             'differentSpelling': len({re.sub(r'[\s\u180b-\u180f]', '', r['mn']) for r in group}) > 1,
             'sameParent': len({r['parentCode'] for r in group}) < len(group)}
            for value, group in groups.items() if len(group) > 1]
    return report


def review_flags(rows, homonyms):
    conflicts = {c for group in homonyms['name'] if group['differentSpelling'] for c in group['codes']}
    for r in rows:
        refs = [s for s in r['sources'] if not s.get('excluded') and s['url']]
        governments = [s for s in refs if url_host(s['url']).endswith('.gov.cn')]
        spellings = {re.sub(r'[\s\u180b-\u180f\u200b-\u200d]', '', s['mn']) for s in governments}
        flags = []
        if r.get('needsReview'):
            flags.append('优先核对专名')
        if not refs:
            flags.append('缺公开全称')
        if len(spellings) > 1:
            flags.append('政府出处异写')
        if r['code'] in conflicts:
            flags.append('中文重名异写')
        if len(refs) == 1 and refs[0]['kind'] == '维基数据':
            flags.append('仅一项维基数据')
        if r['sources'][r['sourceIndex']]['kind'] == '项目审阅' and refs:
            flags.append('主要依据为内部审阅')
        r['reviewFlags'] = flags


def reference_data(meta, rows):
    # Fixed public baseline allows offline diffs even in a source archive without .git.
    baseline = json.loads(read('source/history/v1.0.0.json'))
    before = baseline['records']
    current = {r['code']: r for r in rows}
    changes = []
    for c in sorted(before.keys() | current.keys()):
        old, new = before.get(c), current.get(c)
        if old is None or new is None:
            changes.append(dict(code=c, action='added' if new else 'removed',
                                name=(new or old)['name']))
            continue
        fields = {}
        for key, value in old.items():
            now = len(new['sources']) if key == 'sourceCount' else new[key]
            if now != value:
                fields[key] = {'before': value, 'after': now}
        if fields:
            changes.append(dict(code=c, action='modified', fields=fields, name=new['name']))
    aliases = json.loads(read('source/references/aliases.json'))
    seen = set()
    for a in aliases:
        c = a['code']
        key = (c, a['name'])
        require(c in current and key not in seen and a['name'].strip() and a['name'] != current[c]['name']
                and a['type'] in ('简称', '历史名称') and a['note'].strip()
                and url_host(a['url']).endswith('.gov.cn'), f'{c} 别名或依据不符')
        require(date.fromisoformat(a.get('published', a['checkedOn'])) <= date.fromisoformat(a['checkedOn']),
                f'{c} 别名日期顺序异常')
        current[c].setdefault('aliases', []).append(a)
        seen.add(key)
    return aliases, dict(base=baseline['version'], baseCommit=baseline['commit'],
                         version=meta['version'], records=changes)


def tree(simple):
    nodes = {r['code']: dict(r, children=[]) for r in simple}
    roots = []
    for r in nodes.values():
        if r['parentCode'] is None:
            roots.append(r)
        else:
            nodes[r['parentCode']]['children'].append(r)
    return roots


def village_products(meta, rows):
    records = villages.records(rows)
    by_code = {r['code']: r for r in records}
    refs = json.loads(read('source/references/village-mn.json'))
    require(refs.keys() <= by_code.keys(), '村级对照含未知代码')
    urls = set()
    for c, ref in refs.items():
        raw = {**ref, 'mn': ref.get('original', ref['mn'])}
        error = village_mn.validate(c, raw, by_code)
        require(not error and raw == ref and ' ' not in ref['mn'], f'{c} 村级对照或分隔符错误 {error or ""}')
        host = url_host(ref['url'])
        require(villages.is_standard(by_code[c]) and ref['url'] not in urls, f'{c} 非常规或重复村级证据')
        urls.add(ref['url'])
        expected = {'OpenStreetMap': 'www.openstreetmap.org', 'Wikidata': 'www.wikidata.org',
                    '内蒙古自治区民政厅': 'mgl.nmg.gov.cn'}
        require(expected.get(ref['kind']) == host and ref['field'], f'{c} 来源或字段有误')
        if host == 'mgl.nmg.gov.cn':
            require(date.fromisoformat(ref['published']) <= date.fromisoformat(ref['retrieved'])
                    and ref['note'] and ref['encoding'], f'{c} 政府出处日期或注释缺失')
        else:
            require(url_host(ref['townUrl']) == host and ref['revision'] and ref['townRevision']
                    and ref['modifiedAt'], f'{c} 缺上级证据或修订版')
            require(c not in village_mn.REVIEW_HOLD, f'{c} 标为存疑，请先复查')
    for r in records:
        r['mnReference'] = refs.get(r['code'])
    regular = [r for r in records if villages.is_standard(r)]
    extra = [r for r in records if not villages.is_standard(r)]
    local = json.loads(read('source/references/local-mn.json'))
    checks = json.loads(read('source/references/onon-checks.json'))
    pending = json.loads(read('source/references/local-mn-pending.json'))
    require(pending.keys() <= by_code.keys() and not pending.keys() & (refs.keys() | local.keys()),
            '待核蒙古文已混入参考或代码无效')
    for code, entry in pending.items():
        require(entry['reason'] and entry['source']['zh'] == by_code[code]['name'], f'{code} 待核原因或地名异常')
        for ref in [entry['source']] + ([entry['other']] if entry.get('other') else []):
            require(url_host(ref['url']).endswith('.gov.cn') and ref['mn']
                    and date.fromisoformat(ref['published']) <= date.fromisoformat(ref['retrieved']),
                    f'{code} 待核记录缺出处')
    searches = json.loads(read('source/references/onon-revisit.json'))
    village_review.enrich(regular, refs, local, checks, url_host, searches)
    documents = json.loads(read('source/references/county-rosters.json'))
    audit = json.loads(read('source/references/county-audit.json'))
    township_checks = json.loads(read('source/references/town-audit.json'))
    counties, stats, cohort, exports = village_review.review(rows, regular, documents, audit, township_checks, url_host)
    trace, exports['data/trace-112.csv'] = village_review.trace_products(
        json.loads(read('source/references/trace-112.json')), by_code, cohort, url_host)
    exports['data/trace-112.json'] = encode(trace)
    exports['data/onon-revisit.csv'] = village_review.csv_data(
        ['2023统计代码', '地名或检索名', '统计乡名', '当次查询词', '首屏核对结果', '地图入口', '条目更新日', '查阅日'],
        [[s['code'], s['placeName'], by_code[s['code']]['town'], s['query'], s['result'],
          checks[s['code']]['url'], None, s['checkedOn']] for s in searches])
    exports['docs/local.html'] = fill_template(read('tools/local-viewer.html'), {
        **shared_entries(meta), 'LOCAL': script_json(localdata.payload(meta, rows, regular, documents, cohort)),
        'TABLE': read('batch.js'), 'XLSX': read('tools/region-xlsx.js'), 'FORMS': read('tools/region-forms.js'),
        'APP': read('tools/local-app.js')})
    exports['data/town-revisit.json'] = encode([a for a in cohort if a.get('review26') == '2.6.0'])
    exports['data/town-audit.json'] = encode(cohort)
    exports['data/town-followup.json'] = encode([a for a in cohort if a.get('furtherReview') == '2.5.0'])
    exports['data/town-recheck.json'] = encode([a for a in cohort if a.get('rechecked') == '2.4.0'])
    exports.update(toolkit.products(meta, rows, regular, read, script_json))
    exports['docs/workbench.html'] = fill_template(read('tools/workbench-viewer.html'), {
        **shared_entries(meta), 'KIT': exports['docs/diming.js'].decode(),
        'TABLE': read('batch.js'), 'WORK': read('tools/workbench.js')})
    exports['docs/toolkit.html'] = fill_template(read('tools/toolkit-viewer.html'), {
        **shared_entries(meta), 'KIT': exports['docs/diming.js'].decode()})
    keys = (*villages.FIELDS, 'kind', 'townMatch', 'townCandidateCode')
    header = ['asOf', *keys, 'mnReference', 'form', 'sourceKind', 'sourceUrl', 'revision', 'sourceDate',
              'placeName', 'committeeName', 'nameMethod', 'zhEvidence', 'retrieved', 'encoding',
              'mapQuery', 'mapStatus', 'mapCandidate', 'mapCheckedOn', 'mapUrl', 'mapNote', 'zhCandidates', 'observedCommittees']
    cells = []
    for r in regular:
        s = r['mnReference'] or {}
        check = r['mapReview'] or {}
        cells.append([villages.AS_OF, *(r[k] for k in keys), *(s.get(k) for k in ('mn', 'form', 'kind', 'url', 'revision')),
                      s.get('published') or s.get('modifiedAt'), r['placeName'], r['committeeName'], r['nameMethod'],
                      '|'.join(r['zhEvidence']), s.get('retrieved'), s.get('encoding'),
                      *(check.get(k) for k in ('query', 'status', 'mn', 'checkedOn', 'url', 'note')),
                      '|'.join(r['zhCandidates']), '|'.join(x['name'] for x in r['observedCommittees'])])
    summary = dict(asOf=villages.AS_OF, count=len(regular), statisticalOther=len(extra),
                   withReference=len(refs), forms=dict(Counter(r['form'] for r in refs.values())),
                   kinds=dict(Counter(r['kind'] for r in regular)),
                   providers=dict(Counter(r['kind'] for r in refs.values())),
                   nameMethods=dict(Counter(r['nameMethod'] for r in regular)), review=stats,
                   mapChecks=dict(Counter(r['status'] for r in checks.values())))
    template = read('tools/village-viewer.html')
    entries = shared_entries(meta)
    entries.update(COUNTIES=script_json({g['code']: g['scope'] for g in counties}),
                   VILLAGES=script_json(records), TRACE_SOURCES=script_json(trace['sources']),
                   PARENTS=script_json({r['code']: r['mn'] for r in rows}))
    return summary, {
        **exports,
        'docs/batch.html': fill_template(read('tools/batch-viewer.html'), {
            **shared_entries(meta), 'MATCH': read('batch.js'),
            'DATA': script_json(dict(version=meta['version'],
                                     records=batch.records(meta, rows, regular, counties, villages.AS_OF))),
        }),
        'data/county-review.json': encode(counties),
        'docs/review.html': fill_template(read('tools/review-viewer.html'),
                                          dict(REPO=entries['REPO'], RAW=entries['RAW'], RAW_TOWNS=entries['RAW'],
                                               RAW_PAIRS=entries['RAW'], RAW_AUDIT=entries['RAW'], REVIEW=script_json(counties))),
        'data/villages.json': encode(regular),
        'data/villages.csv': village_review.csv_data(header, cells),
        'data/statistical-other.json': encode(extra),
        'docs/villages.html': fill_template(template, entries),
    }


def products():
    meta, rows = load()
    aliases, changes = reference_data(meta, rows)
    groups = homonyms(rows)
    review_flags(rows, groups)
    queue = [{k: r[k] for k in ('code', 'name', 'mn', 'prefecture', 'county', 'reviewFlags', 'reviewReason')}
             for r in rows if r['reviewFlags']]
    queue.sort(key=lambda r: ('优先核对专名' not in r['reviewFlags'], '缺公开全称' not in r['reviewFlags'], '政府出处异写' not in r['reviewFlags'], r['code']))
    doc = dict(source=meta, records=rows)
    simple = [{k: r[k] for k in FIELDS} for r in rows]
    buf = io.StringIO(newline='')
    writer = csv.writer(buf, lineterminator='\r\n')
    writer.writerow([*FIELDS, 'basis', 'sourceKind', 'sourceUrl', 'reviewReason'])
    for r in rows:
        s = r['sources'][r['sourceIndex']]
        writer.writerow([*(r[k] for k in FIELDS), r['basis'], s['kind'], s['url'], r['reviewReason']])
    files = {
        'data/names.json': encode(simple),
        'data/homonyms.json': encode(groups),
        'data/aliases.json': encode(aliases),
        'data/changes.json': encode(changes),
        'data/code-map.json': encode({r['code']: r for r in simple}),
        'data/tree.json': encode(tree(simple)),
        'data/review.json': encode(queue),
        'data/names.csv': buf.getvalue().encode('utf-8-sig'),
        'data/full.json': encode(doc),
        'docs/index.html': render(doc),
    }
    refs = [s for r in rows for s in r['sources']]
    village_summary, village_files = village_products(meta, rows)
    files.update(village_files)
    files.update(variants.products(ROOT, meta, json.loads(files['data/villages.json']), shared_entries(meta)['FONT'], fill_template))
    timeline, yearly = history.products(rows, meta)
    files['data/history.json'] = encode(timeline)
    files['data/history.csv'] = yearly
    files['docs/history.html'] = fill_template(read('tools/history-viewer.html'), {
        **shared_entries(meta), 'HISTORY': script_json(dict(timeline, edits=changes)),
        'HISTORY_APP': read('tools/history-app.js')})
    address_rows = [[r['code'], r['prefecture'], r['county'], r['town'], r['placeName']]
                    for r in json.loads(files['data/villages.json'])]
    files['docs/address.html'] = fill_template(read('tools/address-viewer.html'), {
        'VERSION': meta['version'], 'TIMELINE': script_json(timeline), 'VILLAGES': script_json(address_rows),
        'EVIDENCE': script_json(json.loads(files['data/variants.json'])), 'BATCH': read('batch.js'),
        'ENGINE': read('address-history.js'), 'APP': read('tools/address-app.js')})
    files['docs/spacing.html'] = fill_template(read('tools/spacing-viewer.html'), {
        **shared_entries(meta), 'SPACING': read('tools/spacing.js')})
    files['docs/proof.html'] = proof.render(ROOT, meta['version'], doc, json.loads(files['data/villages.json']))
    files.update(offline.products(ROOT, files))
    files['docs/signs.html'] = signs.render(ROOT, meta['version'], rows, json.loads(files['data/villages.json']))
    files.update(research.products(ROOT, json.loads(files['data/villages.json']), encode, village_review.csv_data))
    files['docs/tools.html'] = fill_template(read('tools/tools-viewer.html'), {'VERSION': meta['version']})
    files['data/manifest.json'] = encode({
        'villages': village_summary,
        **{k: meta[k] for k in ('schemaVersion', 'version', 'asOf', 'published', 'reviewDate', 'levels', 'credit')},
        'count': len(rows), 'sources': len(refs), 'urls': len({s['url'] for s in refs if s['url']}),
        'status': dict(Counter(r['status'] for r in rows)),
        'sha256': {path: hashlib.sha256(body).hexdigest() for path, body in files.items()},
    })
    # The deployed archive is already in the manifest. Keep its component source
    # runnable from the checkout without adding a second release asset.
    with zipfile.ZipFile(io.BytesIO(files['data/diming-picker.zip'])) as archive:
        name = 'components/diming-picker/dataset.js'
        files['miniprogram/' + name] = archive.read(name)
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='只核对导出物，不写文件')
    args = parser.parse_args()
    files = products()
    offline.install(ROOT, files, args.check)
    for path, body in files.items():
        dest = ROOT / path
        if args.check:
            require(dest.exists() and dest.read_bytes() == body, f'{path} 与源数据不一致，请运行 python3 tools/build.py')
        else:
            dest.parent.mkdir(exist_ok=True)
            dest.write_bytes(body)
        print(path, len(body))


if __name__ == '__main__':
    main()
