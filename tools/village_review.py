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
LIST_TYPES = ('政府整表（时点明确）', '政府整表（时点未明）', '历史整表', '二手整表')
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


def valid_url(url, url_host):
    host = url_host(url)
    return url.startswith('https://') or (url.startswith('http://') and
           (host.endswith('.gov.cn') or host in {'ydyl.china.com.cn', 'nm.people.com.cn', 'www.zblyw.net'}))


# Only hand-checked Chinese versions, never a general secondary-source fallback.
PARALLEL_MEDIA = {'szb.northnews.cn', 'www.baotounews.com.cn', 'www.thepaper.cn', 'www.bynesrmtzx.cn', 'www.zblyw.net'}


def validate_source(doc, url_host):
    code = doc['code']
    require(doc['scope'] in SCOPES and doc['title'] and doc['agency'] and doc['note'], f'{code} 来源信息不全')
    require(valid_url(doc['url'], url_host), f'{code} 资料地址异常')
    if doc.get('attachment'):
        require(valid_url(doc['attachment'], url_host) and url_host(doc['attachment']) == url_host(doc['url'])
                and re.fullmatch('[0-9a-f]{64}', doc['attachmentSha256']),
                f'{code} 资料附件站点不符')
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
        require(doc.get('listType') in LIST_TYPES, f'{code} 未说明整表时点或来源')
        if doc['listType'] in LIST_TYPES[:2]:
            require(url_host(doc['url']).endswith('.gov.cn')
                    and bool(doc['asOf']) == (doc['listType'] == LIST_TYPES[0]),
                    f'{code} 政府整表缺依据或时点分类不符')
    if doc.get('parallelMnUrl'):
        require(url_host(doc['parallelMnUrl']).endswith('.gov.cn') and names
                and (url_host(doc['url']).endswith('.gov.cn') or url_host(doc['url']) in PARALLEL_MEDIA),
                f'{code} 对照报道缺原文')
    for item in names:
        require(item['name'].strip() and item['locator'] and isinstance(item['town'], str), f'{code} 缺地名定位')


def trace_products(review, by_code, cohort, url_host):
    """Keep the v2.7 gaps stable even after their Mongolian references are found."""
    towns = {t['code'] for t in cohort if t.get('review28') == '2.8.0'}
    items, sources = review['items'], review['sources']
    require(len(towns) == 24 and len(items) == 112, '逐名核查范围有误')
    require(set(sources) == {u for t in items.values() for u in t['urls']}, '逐名核查网址未登记或有多余登记')
    rows, flat = [], []
    for code, t in sorted(items.items()):
        r = by_code[code]
        checked = date.fromisoformat(t['checkedOn'])
        require(code[:9] in towns and r['kind'] != '居委会' and t['note'] and t['mapNote']
                and t['mapQuery'] and t['queries'] and all(q.strip() for q in t['queries'])
                and t['urls'] and len(set(t['urls'])) == len(t['urls']), f'{code} 核查资料不全')
        require(not t['mapMn'] or village_mn.NAME.fullmatch(t['mapMn'].replace(' ', '᠎')),
                f'{code} 地图原字异常')
        for u in t['urls']:
            s = sources[u]
            require(valid_url(u, url_host) and s['title'] and
                    (not s['published'] or date.fromisoformat(s['published']) <= checked),
                    f'{code} 资料日期或地址异常')
        r['trace28'] = t
        ref = r['mnReference'] or {}
        row = {k: r[k] for k in ('code', 'prefecture', 'county', 'town', 'name', 'placeName',
                                  'committeeName', 'mnReference')}
        row.update(t, mapUrl=r['mapReview']['url'], mapPublished=None)
        rows.append(row)
        flat.append([code, r['prefecture'], r['county'], r['town'], r['name'], r['placeName'],
                     r['committeeName'], '已补参考' if ref else '待补', ref.get('mn'), ref.get('form'),
                     ref.get('url'), ref.get('published'), ' | '.join(t['queries']), t['note'],
                     ' | '.join(t['urls']), ' | '.join(sources[u]['published'] or '未注明' for u in t['urls']),
                     t['mapQuery'], t['mapNote'], t['mapMn'], row['mapUrl'], None, t['checkedOn']])
    fields = ['2023统计代码', '盟市', '旗县区', '2023统计乡级名称', '底表原称', '地名', '机构名',
              '蒙古文进度', '蒙古文参考', '写法范围', '蒙古文出处', '蒙古文出处发布日期', '检索词或转写检索片段',
              '查证说明', '资料网址', '网页发布日期（按网址顺序）', 'ONON检索词', 'ONON首屏核对',
              '另录地图标注（仅线索）', '地图入口', '地图条目更新日', '查阅日']
    return {'baseline': '2.7.0', 'items': rows, 'sources': sources}, csv_data(fields, flat)


def enrich(regular, refs, local, checks, url_host, searches):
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
                and ref['kind'] == '地方政府蒙古文用例' and ref['form'] in ('含通名', '专名参考', '分场名参考', '社区名参考')
                and url_host(ref['url']).endswith('.gov.cn') and ref['note'] and ref['field']
                and ref.get('ime', False) is False
                and ('imeReason' not in ref or (ref.get('ime') is False and ref['imeReason'] == '同名归属待复核'))
                and ref['encoding'] in ('Unicode', '蒙科立转写')
                and re.fullmatch('[0-9a-f]{64}', ref['pageSha256'])
                and date.fromisoformat(ref['published']) <= date.fromisoformat(ref['retrieved']),
                f'{c} 属地蒙古文证据不全')
        require(village_mn.NAME.fullmatch(ref['mn'])
                and raw.replace('\u202f', '\u180e').replace(' \u180e', '\u180e') == ref['mn'],
                f'{c} 蒙古文或间隔异常')
        if ref['form'] == '专名参考':
            require(r['kind'] == '嘎查' and ref['attested'].startswith(raw + ' ')
                    and re.fullmatch(r'ᠭᠠᠴᠠᠭ᠋?ᠠᠨ[᠎ ](?:ᠤ᠋?|ᠳᠠᠬᠢ|ᠳᠤ)', ref['attested'].rsplit(' ', 1)[-1]),
                    f'{c} 缺少原文属格、与位格或处所形式')
        if ref['form'] == '分场名参考':
            require(re.fullmatch(r'[一二三四五六七八九十]+分场村', r['placeName'])
                    and ref['attested'].endswith(' ' + raw)
                    and re.fullmatch(r'[^ ]+ ᠬᠤᠪᠢᠶᠠᠷᠢ ᠲᠠᠯᠠᠪᠠ[ᠢᠶ]', raw), f'{c} 分场称谓异常')
        if ref['form'] == '社区名参考':
            require(r['kind'] == '居委会' and raw.endswith(' ᠨᠡᠶᠢᠭᠡᠮ ᠲᠣᠭᠣᠷᠢᠭ'), f'{c} 社区称谓异常')
        generic = re.sub('[\u180b-\u180f]', '', ref['mn'].split(' ')[-1])
        require(ref['form'] != '含通名' or (' ' in ref['mn'] and generic in
                ({'ᠭᠠᠴᠠᠭᠠ'} if r['kind'] == '嘎查' else {'ᠲᠣᠰᠬᠣᠨ', 'ᠲᠣᠰᠬᠤᠨ', 'ᠲᠣᠰᠭᠣᠨ', 'ᠲᠣᠰᠭᠤᠨ'})),
                f'{c} 蒙古文或通名异常')
        refs[c] = ref
        r['mnReference'] = ref
    # Keep the search history separate from adopted references. Some searches
    # qualify a numbered branch with the farm, others shorten a committee label.
    seen = set()
    for item in searches:
        c, query = item['code'], item['query']
        require(c in checks and (by_code[c]['placeName'] or by_code[c]['name']) == item['placeName'] and query.strip()
                and not re.match(r'[=+@\s-]', query) and item['result'] and (c, query) not in seen
                and date.fromisoformat(item['checkedOn']), f'{c} 地图检索记录异常')
        seen.add((c, query))
        by_code[c].setdefault('mapSearches', []).append(item)
    for c, check in checks.items():
        query = check['query']
        place = by_code[c]['placeName']
        direct = place in (query, query + '村', query + '社区')
        require(check['url'] == 'https://map.onon.cn/home/index' and (direct or (c, query) in seen)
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


def bilingual_rows(regular, sources, url_host):
    """Pair first-party examples without treating project matches as official translations."""
    result = []
    for r in regular:
        mn = r['mnReference']
        if not mn or mn['kind'] not in ('地方政府蒙古文用例', '内蒙古自治区民政厅'):
            continue
        candidates = []
        for key in r['zhEvidence'] + r['zhCandidates']:
            doc_id, ordinal = key.rsplit(':', 1)
            doc = sources[doc_id]
            if key in r['zhCandidates']:
                if (doc.get('parallelMnUrl') != mn['url']
                        or doc['names'][int(ordinal)-1]['status'] != '同乡通名待核'):
                    continue
            if url_host(doc['url']).endswith('.gov.cn') or doc.get('parallelMnUrl') == mn['url']:
                candidates.append((doc, int(ordinal), key))
        doc, n, evidence = max(candidates, key=lambda item: (
            item[0].get('parallelMnUrl') == mn['url'], item[0]['published'] or '',
            item[0]['asOf'] or '', item[2]), default=({}, 0, ''))
        if mn['field'] == '蒙汉地名对照':
            kind = '原文蒙汉对照'
        elif evidence in r['zhCandidates']:
            kind = '同一报道两版（通名待核）'
        elif doc.get('parallelMnUrl') == mn['url']:
            kind = '同一报道两版' if url_host(doc['url']).endswith('.gov.cn') else '同一报道两版（中文媒体）'
        elif doc:
            kind = '不同政府资料对照'
        else:
            kind = '仅与统计底表对照'
        result.append([r['code'], r['prefecture'], r['county'], r['town'], r['placeName'], r['committeeName'],
                       mn['mn'], mn['form'], kind, mn['kind'], mn['url'], mn['published'], mn['retrieved'],
                       mn['encoding'], mn.get('attested') or mn.get('original') or mn['mn'], evidence,
                       doc['names'][n-1]['name'] if doc else '', doc.get('url'), doc.get('published'),
                       doc.get('asOf'), doc.get('checkedOn'), mn['note']])
    return result


def town_summary(names, records, in_county=True):
    towns = []
    # Both sides of this grouping use the 2023 statistical hierarchy only.
    town_rows = defaultdict(list)
    for r in records:
        town_rows[r['code'][:9]].append(r)
    missing = []
    for town_code, villages in sorted(town_rows.items()):
        town = villages[0]['town']
        require(all(r['town'] == town for r in villages), f'{town_code} 统计乡级名称不一致')
        hits = sum(bool(r['zhEvidence']) for r in villages)
        if not hits:
            missing.append(town)
        towns.append([*names, town_code, town, len(villages), hits if in_county else None,
                      len(villages)-hits if in_county else None,
                      sum(bool(r['mnReference']) for r in villages),
                      sum(bool(r['observedCommittees']) for r in villages) if in_county else None,
                      '旗县' if in_county else '单列统计分组'])
    return towns, missing


TOWN_FIELDS = ['县级代码','盟市','旗县区','2023统计乡级代码','2023统计乡级名称','2023嘎查村数',
               '同乡同名数','尚无同乡同名数','有蒙古文参考数','有机构原称用例数','统计范围']
AUDIT_FIELDS = ['复查结果','复查资料','复查网址','网页发布日期','查阅日','复查说明','整表来源类型',
                '整表原文乡名','整表列名数','整表资料时点','整表发布日期','整表网址','整表范围说明','整表逐名原称']


def place_report(cohort, regular, docs):
    """One row per historical rural record, with separate evidence and candidates."""
    towns = {a['code']: a for a in cohort if a.get('rechecked') == '2.4.0'}
    sources = {d['id']: d for d in docs}
    rows = []
    for r in regular:
        t = towns.get(r['code'][:9])
        if not t or r['kind'] == '居委会':
            continue
        exact = bool(r['zhEvidence'])
        recent = r['code'] in t['recentGovCodes']
        choices = []
        for key in r['zhEvidence'] or r['zhCandidates']:
            ref, index = key.split(':')
            source = sources[ref]
            doc = source['names'][int(index)-1]
            choices.append((source, doc, key))
        source, doc, key = max(choices, key=lambda item: (
            item[0]['url'].split('/')[2].endswith('.gov.cn'),
            item[0]['asOf'] or item[0]['published'] or '', item[2]), default=({}, {}, ''))
        mn, onon = r['mnReference'] or {}, r['mapReview'] or {}
        rows.append([r['code'], t['prefecture'], t['county'], t['town'], r['placeName'], r['committeeName'],
                     r['name'], '是' if exact else '否', '是' if recent else '否', doc.get('status'), key,
                     doc.get('town'), doc.get('name'), source.get('url'), source.get('asOf'), source.get('published'),
                     source.get('checkedOn'), mn.get('mn'), mn.get('form'), mn.get('url'),
                     mn.get('published') or mn.get('modifiedAt'), mn.get('retrieved'),
                     onon.get('status'), onon.get('query'), onon.get('url'), onon.get('checkedOn')])
    return csv_data(['2023统计代码','盟市','旗县区','统计乡名','地名或检索名','机构原称','统计原名','同乡同名含历史',
                     '2024起发布政府网页同乡同名','示例状态','示例编号','示例乡名','示例原称','示例网址','资料时点',
                     '网页发布日期','查阅日','蒙古文参考','通名情况','蒙古文网址','发布日期或修订时间','蒙古文查阅日',
                     'ONON取舍','ONON查询词','地图网址','地图查阅日'], rows)


def recheck(cohort, regular, docs, url_host):
    """Keep historical coincidences distinct from recent dated government examples."""
    sources = {d['id']: d for d in docs}
    by_town = defaultdict(list)
    for r in regular:
        if r['kind'] != '居委会':
            by_town[r['code'][:9]].append(r)
    report = []
    for a in cohort:
        if a.get('rechecked') != '2.4.0':
            continue
        recent = []
        for row in by_town[a['code']]:
            for key in row['zhEvidence']:
                doc = sources[key.split(':')[0]]
                if ((doc['published'] or '') >= '2024-01-01' and url_host(doc['url']).endswith('.gov.cn')
                        and (not doc['asOf'] or doc['asOf'] >= '2024')):
                    recent.append(row['code'])
                    break
        a['recentGovCodes'] = recent
        f = a.get('fullList', {})
        farm = a.get('farmGroups', {})
        m = a.get('mnList', {})
        if m and 'codes' in m:
            refs = [r for r in by_town[a['code']] if r['code'] in m['codes']]
            require([r['code'] for r in refs] == m['codes'] and m['codes'] and m['note']
                    and all(r['mnReference'] and r['mnReference']['form'] == '含通名'
                            and r['mnReference']['url'] == m['url']
                            and r['mnReference']['published'] == m['published']
                            and r['mnReference']['retrieved'] == m['checkedOn'] for r in refs),
                    f"{a['code']} 蒙古文整表与逐条证据不一致")
            m['names'] = [r['mnReference']['mn'] for r in refs]
        report.append([a['code'], a['prefecture'], a['county'], a['town'], a['baseCount'], a['matchedCount'],
                       len(recent), '、'.join(recent), a['mnCount'], a['title'], a['url'], a['published'],
                       a['checkedOn'], a['note'], *(f.get(k) for k in ('category','sourceTown','count','asOf',
                       'published','url','note')), '、'.join(f.get('names', [])), len(a.get('otherLists', [])),
                       '、'.join(farm.get('groups', [])), farm.get('attachment'), farm.get('published'), farm.get('coverage'),
                       '、'.join(m.get('names', [])), m.get('url'), m.get('published'), m.get('note')])
    return csv_data(['2023统计乡级代码','盟市','旗县区','2023统计乡级名称','2023嘎查村数','同乡同名含历史',
                     '其中2024起发布政府网页同名数','对应统计代码','有蒙古文参考数','复查资料','复查网址','网页发布日期',
                     '查阅日','复查说明','整表来源类型','整表原文乡名','整表列名数','整表资料时点','整表发布日期',
                     '整表网址','整表范围说明','整表逐名原称','另有整表数','河湖长责任范围','河湖长附件','公示日',
                     '责任范围限制','蒙古文公告列名','蒙古文网址','蒙古文发布日期','蒙古文范围说明'], report)


def town_audit(towns, others, counties, checks, url_host):
    """Track an immutable cohort independently of current exact matches."""
    entries = {r['code']: r for r in checks}
    require(len(entries) == len(checks) and entries.keys() <= {t[3] for t in towns}, '复查乡级代码重复或超出旗县')
    by_county = {r['code']: r for r in counties}
    sources = {d['id']: d for row in counties for d in row['docs']}
    reviewed, rows, progress = [], [], []
    for base in towns + others:
        county, area, name, code, town, total, hits, _, mn, orgs, _ = base
        if code not in entries:
            progress.append(base + [None] * len(AUDIT_FIELDS))
            continue
        a = entries[code].copy()
        if a.get('review28'):
            require(a.get('review27') == '2.7.0' and a['review28'] == '2.8.0'
                    and all(sources[k]['code'] == county for k in a['countySources28']),
                    f'{code} 逐名核查旗县资料不符')
            for s in a['support28']:
                require(s['code'] == code and s['title'] and s['note'] and valid_url(s['url'], url_host)
                        and (not s['published'] or date.fromisoformat(s['published']) <= date.fromisoformat(s['checkedOn'])),
                        f'{code} 补充出处不完整')
        if a.get('review27'):
            require(a.get('review26') == '2.6.0' and a['review27'] == '2.7.0'
                    and all(sources[k]['code'] == county for k in a['countySources27']),
                    f'{code} 复查范围或旗县级资料不符')
        checked = date.fromisoformat(a['checkedOn'])
        require(a['title'] and a['note'] and valid_url(a['url'], url_host)
                and (not a['published'] or date.fromisoformat(a['published']) <= checked), f'{code} 复查信息异常')
        if a.get('mnList') and 'codes' not in a['mnList']:
            sheet = a['mnList']
            require(sheet['code'] == code and sheet['title'] and sheet['note'] and sheet['sourceTown']
                    and sheet['encoding'] in ('Unicode', '蒙科立转写')
                    and re.fullmatch('[0-9a-f]{64}', sheet['pageSha256'])
                    and date.fromisoformat(sheet['published']) <= date.fromisoformat(sheet['checkedOn'])
                    and url_host(sheet['url']).endswith('.gov.cn')
                    and len(sheet['names']) == sheet['count'] > 0
                    and list(dict.fromkeys(sheet.get('attestedNames', sheet['names']))) == sheet['names'],
                    f'{code} 蒙古文列名或来源不符')
        if a.get('ononRevisit'):
            follow = a['ononRevisit']
            require(follow['url'] == 'https://map.onon.cn/home/index' and follow['published'] is None
                    and date.fromisoformat(follow['checkedOn']) <= checked and follow['note']
                    and len(set(follow['queries'])) == total, f'{code} 地图复查范围不符')
        for mirror in a.get('mirrors', []):
            require(valid_url(mirror['url'], url_host) and mirror['title'] and mirror['asOf'] == '2023'
                    and date.fromisoformat(mirror['checkedOn']) <= checked, f'{code} 统计转载信息不全')
        full = a.get('fullList', {})
        state = '有同乡同名' if hits else '尚无同乡同名'
        if a.get('clueOnly'):
            state += '（复查入口仅见摘要）'
        for sheet in ([full] if full else []) + a.get('otherLists', []):
            doc = sources[sheet['sourceId']]
            require(all(doc.get(k) == sheet.get(k) for k in ('attachment', 'attachmentSha256')),
                    f'{code} 整表附件不符')
            require(doc['code'] == county and not doc.get('clueOnly') and sheet['note'] and sheet['category']
                    and all(doc[k] == sheet[k] for k in ('url','title','published','asOf')), f'{code} 整表来源不符')
            headings = sheet.get('sourceTowns', [sheet['sourceTown']])
            require(sheet['sourceTown'] in headings and len(set(headings)) == len(headings)
                    and set(headings) <= {n['town'] for n in doc['names']}, f'{code} 原文乡名未在来源中出现')
            names = [n['name'] for n in doc['names'] if n['town'] in headings
                     and (re.match(r'^[0-9]{9}2[0-9]{2}', n['locator']) if sheet.get('statisticalSection')
                          else not n['name'].endswith(('社区','居委会','居民委员会')))]
            require(len(names) == len(set(names)) == sheet['count'] > 0, f'{code} 整表数量或原文乡名不符')
            sheet['names'] = names
        if full:
            state = full['category'] + '列全 · ' + state
        if a.get('farmGroups'):
            farm = a['farmGroups']
            require(farm['code'] == code and farm['groups'] and farm['coverage'] and farm['note']
                    and valid_url(farm['url'], url_host) and valid_url(farm['attachment'], url_host)
                    and date.fromisoformat(farm['published']) <= date.fromisoformat(farm['checkedOn']),
                    f'{code} 农场分组缺来源')
        a.update(prefecture=area, county=name, town=town, baseCount=total, matchedCount=hits,
                 mnCount=mn, committeeCount=orgs, result=state)
        reviewed.append(a)
        by_county[county].setdefault('townAudits', []).append(a)
        row = base + [state, a['title'], a['url'], a['published'], a['checkedOn'], a['note'],
                      *(full.get(k) for k in ('category','sourceTown','count','asOf','published','url','note')),
                      '、'.join(full.get('names', []))]
        rows.append(row)
        progress.append(row)
    stats = dict(checked=len(rows), rural=sum(r[5] for r in rows), matchedTowns=sum(bool(r[6]) for r in rows),
                 matchedRural=sum(r[6] for r in rows), stillZero=sum(not r[6] for r in rows),
                 mnCount=sum(r[8] for r in rows), snippets=sum(bool(r.get('clueOnly')) for r in reviewed),
                 fullLists=sum('fullList' in r for r in reviewed), checkedOn=max(r['checkedOn'] for r in reviewed))
    return reviewed, stats, csv_data(TOWN_FIELDS + AUDIT_FIELDS, rows), csv_data(TOWN_FIELDS + AUDIT_FIELDS, progress)


def review(rows, regular, docs, audit, checks, url_host):
    counties = {r['code']: r for r in rows if r['level'] == '县级'}
    require({d['code'] for d in docs} == counties.keys(), '旗县资料未逐一覆盖')
    revisits = {entry['code']: entry for entry in audit}
    require(revisits.keys() == counties.keys() and len(audit) == len(counties), '复查记录须每县一条')
    for a in audit:
        require(a['title'] and a['note'] and date.fromisoformat(a['checkedOn'])
                and url_host(a['url']) and a['url'].startswith('https://'), '复查记录缺日期、链接或说明')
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
    towns = []
    for doc in docs:
        validate_source(doc, url_host)
        require(doc['id'] not in ids and doc['id'].startswith(doc['code'] + '-'), '来源编号异常')
        ids.add(doc['id'])
        sources[doc['code']].append(doc)
    for code, county in counties.items():
        group = sources[code]
        group.sort(key=lambda d: (SCOPES.index(d['scope']),
                   LIST_TYPES.index(d['listType']) if d.get('listType') else 0,
                   -int((d['published'] or '0').replace('-', '')), d['id']))
        names = [code, county['prefecture'], county['name']]
        for doc in group:
            for n, item in enumerate(doc['names'], 1):
                place, committee, _ = split_name(item['name'])
                options = by_name[code, place or item['name']]
                state, match, candidate = compare(item, options, doc.get('clueOnly'))
                # Some tables supply a generic only in a column heading.
                # Keep the literal name and never count an expanded string as a hit.
                if state == '未对应' and not place and item.get('shortSuffix'):
                    suffix = item['shortSuffix']
                    kind = {'村': '村委会', '嘎查': '嘎查'}[suffix]
                    expanded = [r for r in by_name[code, item['name'] + suffix] if r['kind'] == kind]
                    _, proposed, _ = compare(item, expanded)
                    if proposed:
                        state, candidate = '同乡简称待核', proposed
                if state == '未对应' and (place or item['name']).endswith('嘎查'):
                    # A source saying 嘎查 does not prove the extra 村 or 社区 in the statistical label.
                    options = [r for suffix in ('村', '社区')
                               for r in by_name[code, (place or item['name']) + suffix] if r['kind'] == '嘎查']
                    _, proposed, _ = compare(item, options)
                    if proposed:
                        state, candidate = '同乡通名待核', proposed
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
        town_rows, missing = town_summary(names, base[code])
        towns.extend(town_rows)
        a = revisits[code]
        best = group[0]
        output.append(dict(code=code, county=county['name'], prefecture=county['prefecture'], scope=scope,
                           baseCount=len(base[code]), matchedCount=matched, townCount=len(town_rows),
                           missingTowns=missing, listType=best.get('listType'), audit=a, docs=group))
        summary.append([*names, scope, len(base[code]), matched, len(group), sum(len(d['names']) for d in group),
                        *(best[k] for k in ('title','url','published','asOf','checkedOn','note')),
                        best.get('listType'), len(town_rows), len(town_rows)-len(missing), '、'.join(missing),
                        *(a[k] for k in ('title','url','checkedOn','note'))])
    # Development zones are separate statistical groups, not additional counties.
    other_towns = []
    for code in sorted(base.keys() - counties.keys()):
        items = base[code]
        names = [code, items[0]['prefecture'], items[0]['county']]
        extra, _ = town_summary(names, items, in_county=False)
        other_towns.extend(extra)
    pairs = bilingual_rows(regular, {d['id']: d for d in docs}, url_host)
    info = dict(counties=len(output), scope=dict(Counter(g['scope'] for g in output)), sources=len(docs),
                listTypes=dict(Counter(g['listType'] for g in output if g['listType'])),
                outsideCountyTowns=len(other_towns), outsideCountyRural=sum(t[5] for t in other_towns),
                ruralTowns=len(towns), matchedTowns=sum(bool(t[6]) for t in towns),
                bilingual=dict(Counter(item[8] for item in pairs)),
                urls=len({d['url'] for d in docs}), items=len(flat), status=dict(status),
                committeeMentions=sum(bool(n['committeeName']) for d in docs for n in d['names']),
                committeeMatches=sum(len(r['observedCommittees']) for r in regular),
                matchedRural=sum(g['matchedCount'] for g in output),
                matchedRegular=sum(bool(r['zhEvidence']) for r in regular),
                checkedOn=max(d['checkedOn'] for d in docs))
    cohort, info['townAudit'], subset, progress = town_audit(towns, other_towns, output, checks, url_host)
    repeated = recheck(cohort, regular, docs, url_host)
    if __package__:
        from .followup import followup
    else:
        from followup import followup
    revisit = [a for a in cohort if a.get('review26') == '2.6.0']
    latest = [a for a in cohort if a.get('furtherReview') == '2.5.0']
    require(all(r.get('rechecked') == '2.4.0' for r in latest), '25 乡级单位超出前次范围')
    return output, info, cohort, {
        'data/county-review.csv': csv_data(
            ['县级代码','盟市','旗县区','最广资料范围','2023嘎查村条数','同乡同名嘎查村数','资料组数','列名次数',
             '代表资料','原文','网页发布日期','资料时点','查阅日','范围与限制','整表类型','含嘎查村的统计乡级数',
             '有同乡同名的统计乡级数','尚无同乡同名的统计乡级','复查资料','复查网址','复查日','复查结论'], summary),
        'data/town-review.csv': progress,
        'data/town-recheck.csv': repeated,
        'data/town-revisit.csv': recheck(revisit, regular, docs, url_host),
        'data/places-revisit.csv': followup(revisit, regular, docs),
        'data/town-followup.csv': recheck(latest, regular, docs, url_host),
        'data/places-followup.csv': followup(cohort, regular, docs),
        'data/town-places.csv': place_report(cohort, regular, docs),
        'data/town-audit.csv': subset,
        'data/village-bilingual.csv': csv_data(
            ['2023统计代码','盟市','旗县区','苏木乡镇','地名或检索名','底表机构原称','蒙古文参考','通名情况',
             '对照方式','蒙古文来源','蒙古文网址','蒙古文发布日期','蒙古文查阅日','文字编码','规范间隔前的词组',
             '中文证据编号','中文资料原称','中文网址','中文发布日期','中文资料时点','中文查阅日','说明'], pairs),
        'data/village-evidence.csv': csv_data(
            ['县级代码','盟市','旗县区','来源编号','序号','来源乡级名称','来源原称','地名或检索名','原载委员会名称',
             '比对结果','同乡同名统计代码','待核统计代码','原文定位','范围','发布方','标题','网址','网页发布日期',
             '资料时点','查阅日','说明'], flat),
    }
