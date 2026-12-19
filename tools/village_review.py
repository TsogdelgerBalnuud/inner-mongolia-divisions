"""Compare dated, locally published usages with the immutable 2023 roster."""
import csv
import io
import re
from collections import Counter, defaultdict
from datetime import date

if __package__:
    from . import village_mn
else:
    import village_mn

SCOPES = ('整县名单', '局部名单', '数量', '沿革', '未找到')
SUFFIX = re.compile(r'(?<=嘎查)(?:村民|村|人民)?(?:委员会|委会)$|(?<=社区)委员会$|居民委员会$|居民委会$|居委会$|村民委员会$|村民委会$|村委会$|村委$')


def split_name(raw):
    """Only the committee text is verbatim. A derived place is a search aid."""
    m = SUFFIX.search(raw)
    if m:
        place = raw[:m.start()]
        if m[0].startswith('村') and not place.endswith(('村', '嘎查')) and place:
            place += '村'
        return place or None, raw, '机构名拆分' if place else '未拆出'
    if raw.endswith('社区筹备处'):
        return raw[:-3], None, '筹备处拆分'
    if raw.endswith(('村', '嘎查', '社区')):
        return raw, None, '底表原载'
    return None, None, '未拆出'


def require(test, msg):
    if not test:
        raise ValueError(msg)


def town_key(town):
    return town.removesuffix('办事处') if town.endswith('街道办事处') else town


def compare(item, candidates, clue=False):
    town = town_key(item['town'])
    same = [r for r in candidates if town and town_key(r['town']) == town]
    if clue:
        return '仅线索', None, None
    if len(same) == 1:
        return '同乡同名', same[0]['code'], None
    if len(candidates) == 1:
        return '仅县内同名', None, candidates[0]['code']
    return ('同名待分辨' if candidates else '未对应'), None, None


def validate_source(doc, url_host):
    code = doc['code']
    require(doc['scope'] in SCOPES and doc['title'] and doc['agency'] and doc['note'], f'{code} 来源信息不全')
    require(url_host(doc['url']) and doc['url'].startswith('https://'), f'{code} 资料地址异常')
    if doc.get('alternateUrl'):
        require(url_host(doc['alternateUrl']) and doc['alternateUrl'].startswith('https://'), f'{code} 补充链接异常')
    checked = date.fromisoformat(doc['checkedOn'])
    if doc['published']:
        require(date.fromisoformat(doc['published']) <= checked, f'{code} 发布日期异常')
    if doc['asOf']:
        parts = doc['asOf'].split('-')
        start = date.fromisoformat('-'.join(parts + ['01'] * (3-len(parts))))
        require(start <= checked, f'{code} 资料日期异常')
    names = doc['names']
    require(bool(names) == (doc['scope'] in SCOPES[:2]), f'{code} 名单范围不符')
    if doc['scope'] == SCOPES[0]:
        require(len(names) == doc['count'], f'{code} 整表数量不符')
    for item in names:
        require(item['name'].strip() and item['locator'] and isinstance(item['town'], str), f'{code} 缺地名定位')


def enrich(regular, refs, local, checks, url_host):
    by_code = {r['code']: r for r in regular}
    for r in regular:
        r['placeName'], r['committeeName'], r['nameMethod'] = split_name(r['name'])
        r['zhEvidence'] = []
        r['zhCandidates'] = []
        r['observedCommittees'] = []
        r['mapReview'] = checks.get(r['code'])
    require(local.keys() <= by_code.keys() and not (local.keys() & refs.keys()), '属地用例代码无效或覆盖旧记录')
    require(checks.keys() <= by_code.keys(), '地图核对代码无效')
    for c, ref in local.items():
        r = by_code[c]
        raw = ref.get('original', ref['mn'])
        require(r['town'] == ref['town'] and r['placeName'] == ref['zh']
                and ref['kind'] == '地方政府蒙古文用例' and ref['form'] in ('含通名', '专名参考')
                and url_host(ref['url']).endswith('.gov.cn') and ref['note'] and ref['field']
                and ref['encoding'] in ('Unicode', '蒙科立转写')
                and re.fullmatch('[0-9a-f]{64}', ref['pageSha256'])
                and date.fromisoformat(ref['published']) <= date.fromisoformat(ref['retrieved']),
                f'{c} 属地蒙古文证据不全')
        require(village_mn.NAME.fullmatch(ref['mn'])
                and raw.replace('\u202f', '\u180e').replace(' \u180e', '\u180e') == ref['mn'],
                f'{c} 蒙古文或间隔异常')
        if ref['form'] == '专名参考':
            require(r['kind'] == '嘎查' and ref['attested'].startswith(raw + ' ')
                    and re.fullmatch(r'ᠭᠠᠴᠠᠭ᠋?ᠠᠨ[᠎ ]ᠤ᠋?', ref['attested'].rsplit(' ', 1)[-1]),
                    f'{c} 缺少原文属格形式')
        generic = re.sub('[\u180b-\u180f]', '', ref['mn'].split(' ')[-1])
        require(ref['form'] == '专名参考' or (' ' in ref['mn'] and generic in
                ({'ᠭᠠᠴᠠᠭᠠ'} if r['kind'] == '嘎查' else {'ᠲᠣᠰᠬᠣᠨ', 'ᠲᠣᠰᠬᠤᠨ', 'ᠲᠣᠰᠭᠣᠨ'})),
                f'{c} 蒙古文或通名异常')
        refs[c] = ref
        r['mnReference'] = ref
    for c, check in checks.items():
        require(check['url'] == 'https://map.onon.cn/home/index' and by_code[c]['placeName'] in (check['query'], check['query'] + '村', check['query'] + '社区')
                and check['note'] and date.fromisoformat(check['checkedOn']) and check['published'] is None
                and check['status'] in ('待复核', '不采用', '旗县吻合'), f'{c} 地图核对异常')
        if check['status'] == '不采用':
            require(not check['mn'], f'{c} 未采用的地图结果不能附写法')
        else:
            require(village_mn.NAME.fullmatch(check['mn']) and '\u202f' not in check['mn']
                    and check.get('original', check['mn']).replace('\u202f', '\u180e') == check['mn'],
                    f'{c} 地图写法异常')


def csv_data(fields, rows):
    buf = io.StringIO(newline='')
    writer = csv.writer(buf, lineterminator='\r\n')
    writer.writerow(fields)
    for cells in rows:
        require(not any(str(v).lstrip().startswith(('=', '+', '-', '@')) for v in cells), 'CSV 存在不安全的字段')
        writer.writerow(cells)
    return buf.getvalue().encode('utf-8-sig')


def review(rows, regular, docs, url_host):
    counties = {r['code']: r for r in rows if r['level'] == '县级'}
    require({d['code'] for d in docs} == counties.keys(), '旗县资料未逐一覆盖')
    by_code = {r['code']: r for r in regular}
    by_name = defaultdict(list)
    base = defaultdict(list)
    for r in regular:
        code = r['code'][:6]
        if r['kind'] != '居委会':
            base[code].append(r)
        if r['placeName']:
            by_name[code, r['placeName']].append(r)
    sources = defaultdict(list)
    ids = set()
    status = Counter()
    flat = []
    summary = []
    output = []
    for doc in docs:
        validate_source(doc, url_host)
        require(doc['id'] not in ids and doc['id'].startswith(doc['code'] + '-'), '来源编号异常')
        ids.add(doc['id'])
        sources[doc['code']].append(doc)
    for code, county in counties.items():
        group = sources[code]
        group.sort(key=lambda d: (SCOPES.index(d['scope']), -int((d['published'] or '0').replace('-', '')), d['id']))
        names = [code, county['prefecture'], county['name']]
        for doc in group:
            for n, item in enumerate(doc['names'], 1):
                place, committee, _ = split_name(item['name'])
                options = by_name[code, place or item['name']]
                state, match, candidate = compare(item, options, doc.get('clueOnly'))
                status[state] += 1
                item.update(status=state, matchedCode=match, candidateCode=candidate,
                            placeName=place or item['name'], committeeName=committee)
                if match:
                    by_code[match]['zhEvidence'].append(f"{doc['id']}:{n}")
                    if committee:
                        by_code[match]['observedCommittees'].append(dict(
                            name=committee, url=doc['url'], published=doc['published'], asOf=doc['asOf'],
                            checkedOn=doc['checkedOn'], evidence=f"{doc['id']}:{n}"))
                elif candidate:
                    by_code[candidate]['zhCandidates'].append(f"{doc['id']}:{n}")
                flat.append([*names, doc['id'], n, item['town'], item['name'], item['placeName'], committee,
                             state, match, candidate, item['locator'], *(doc[k] for k in
                             ('scope', 'agency', 'title', 'url', 'published', 'asOf', 'checkedOn', 'note'))])
        matched = sum(bool(r['zhEvidence']) for r in base[code])
        scope = group[0]['scope']
        output.append(dict(code=code, county=county['name'], prefecture=county['prefecture'], scope=scope,
                           baseCount=len(base[code]), matchedCount=matched, docs=group))
        best = group[0]
        summary.append([*names, scope, len(base[code]), matched, len(group), sum(len(d['names']) for d in group),
                        *(best[k] for k in ('title','url','published','asOf','checkedOn','note'))])
    info = dict(counties=len(output), scope=dict(Counter(g['scope'] for g in output)), sources=len(docs),
                urls=len({d['url'] for d in docs}), items=len(flat), status=dict(status),
                committeeMentions=sum(bool(n['committeeName']) for d in docs for n in d['names']),
                committeeMatches=sum(len(r['observedCommittees']) for r in regular),
                matchedRural=sum(g['matchedCount'] for g in output),
                matchedRegular=sum(bool(r['zhEvidence']) for r in regular),
                checkedOn=max(d['checkedOn'] for d in docs))
    return output, info, {
        'data/county-review.csv': csv_data(
            ['县级代码','盟市','旗县区','最广资料范围','2023嘎查村条数','同乡同名嘎查村数','资料组数','列名次数',
             '代表资料','原文','网页发布日期','资料时点','查阅日','范围与限制'], summary),
        'data/village-evidence.csv': csv_data(
            ['县级代码','盟市','旗县区','来源编号','序号','来源乡级名称','来源原称','地名或检索名','原载委员会名称',
             '比对结果','同乡同名统计代码','待核统计代码','原文定位','范围','发布方','标题','网址','网页发布日期',
             '资料时点','查阅日','说明'], flat),
    }
