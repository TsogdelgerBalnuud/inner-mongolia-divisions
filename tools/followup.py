"""Side-by-side evidence for the fixed v2.5.0 review. No changes to roster matches."""
import re
from collections import defaultdict
from urllib.parse import urlsplit


# These are lookup scopes, not equivalences. All are further scoped by county.
# Other headings come from the specific town's reviewed sheets, never a county-wide
# search for bare numbers such as 一分场.
SHORT_HEADINGS = {
    '150625200': ('伊和乌素',),
    '150821402': ('荣丰办事处', '五原县荣丰办事处', '隆兴昌镇荣丰办事处'),
    '152524101': ('朱日和',),
    '152525103': ('满都宝力格镇',),
}
OTHER_HEADINGS = {'150102403': ('万通路街道',), '150821402': ('隆兴昌镇', '五原县隆兴昌镇', '')}

PREFIXES = ('严格', '同乡候选', '乡名异写候选', '另署乡名')
DETAILS = ('关系', '编号', '乡名', '原称', '地名或检索名', '机构原称', '网址', '资料时点',
           '网页发布日期', '查阅日', '原文定位', '全部编号')
FARM_FIELDS = ('河湖长原文农场', '河湖长责任范围原称', '分组对照说明', '河湖长公示', '河湖长附件',
               '公示日', '公示查阅日')
FIELDS = ['2023统计代码', '盟市', '旗县区', '统计乡名', '地名或检索名', '机构原称', '统计原名',
          '同乡同名含历史', '2024起发布政府网页同乡同名',
          *(p if p.endswith(f) else p + f for p in PREFIXES for f in DETAILS), *FARM_FIELDS,
          '蒙古文参考', '通名情况', '蒙古文来源', '蒙古文网址', '发布日期或修订时间', '蒙古文查阅日',
          '文字编码', '蒙古文说明', 'ONON取舍', 'ONON查询词', 'ONON地图写法', '地图网址', '地图查阅日', '地图说明']


def _parts(name):
    # Keep 村 and 嘎查 distinct. Only compare the listed qualifiers within each family.
    for suffix in ('嘎查(村)(居委会)', '嘎查(社区)', '嘎查社区', '嘎查村', '嘎查',
                   '村委会社区', '村(社区)', '村社区', '村'):
        if name.endswith(suffix):
            return name[:-len(suffix)], suffix
    return name, ''


def _relation(row, item):
    base = row['placeName'] or row['name']
    source = item['placeName']
    if base == source:
        return '同名待核'
    stem, suffix = _parts(base)
    other, ending = _parts(source)
    if re.fullmatch('[一二三四五六七八九十]+(?:分场|实验场)', stem):
        if other.removeprefix('第') == stem and ending in ('', '村'):
            return '场名序号相同，称谓待核'
    if stem and stem == other and suffix:
        family = '嘎查' if suffix.startswith('嘎查') else '村'
        if ending.startswith(family):
            return f'通名待核（底表{suffix}，来源{ending}）'
        if not ending and item.get('shortSuffix') == family:
            return '仅列专名，表头通名为' + family
    # A dated historical row with the same code can have an unrelated new name.
    # Expose this discrepancy for review without extending it to other documents.
    if row['code'] in re.findall(r'(?<![0-9])[0-9]{12}(?![0-9])', item['locator']):
        return '同统计代码异名，沿革待核'
    return None


def _detail(entries):
    if not entries:
        return [None] * len(DETAILS)
    # Prefer recent examples, breaking date ties on government host then stable ID.
    entries.sort(key=lambda e: (e[0]['asOf'] or e[0]['published'] or '',
                                urlsplit(e[0]['url']).hostname.endswith('.gov.cn'), e[2]), reverse=True)
    doc, item, key, why = entries[0]
    return [why, key, item['town'], item['name'], item['placeName'], item['committeeName'],
            doc['url'], doc['asOf'], doc['published'], doc['checkedOn'], item['locator'],
            '、'.join(e[2] for e in entries)]


def _farm(row, farm):
    if not farm:
        return [None] * len(FARM_FIELDS)
    place = (row['placeName'] or row['name']).removesuffix('村')
    for group in farm['groups']:
        if place == '机械生产队' and '机械队' in group.split('、'):
            note = '机械队与机械生产队称谓不同，待核'
        else:
            # Explicit joint headings such as 一二分场 and 七、九分场. 十一 is one number.
            raw = group.split('分场', 1)[0]
            numbers = re.findall('十[一二三四五六七八九]?|[一二三四五六七八九]', raw)
            if '分场' not in group or place not in {n + '分场' for n in numbers}:
                continue
            note = '仅为河湖长责任范围，不能确认分场建制'
        return [farm['sourceTown'], group, note, farm['url'], farm['attachment'],
                farm['published'], farm['checkedOn']]
    return [None] * len(FARM_FIELDS)


def followup(cohort, regular, docs, relations=None):
    """Return a BOM-prefixed CSV, keeping candidate scopes and map labels separate."""
    if __package__:
        from .village_review import csv_data
    else:
        from village_review import csv_data

    towns = {t['code']: t for t in cohort if t.get('furtherReview') == '2.5.0'}
    counties = {c[:6] for c in towns}
    index = defaultdict(list)
    for doc in docs:
        if doc['code'] not in counties or doc.get('clueOnly'):
            continue
        for n, item in enumerate(doc['names'], 1):
            index[doc['code'], item['town']].append((doc, item, f"{doc['id']}:{n}"))

    result = []
    for row in regular:
        code = row['code']
        town = towns.get(code[:9])
        if not town or row['kind'] == '居委会':
            continue
        tc = town['code']
        headings = {s['sourceTown'] for s in town.get('otherLists', [])}
        for field in ('fullList', 'farmGroups'):
            if town.get(field):
                headings.add(town[field]['sourceTown'])
        for sheet in [town.get('fullList', {}), *town.get('otherLists', [])]:
            headings.update(sheet.get('sourceTowns', ()))
        headings.update(SHORT_HEADINGS.get(tc, ()))
        others = set(OTHER_HEADINGS.get(tc, ()))
        headings.update(others)
        headings.add(row['town'])
        if row['town'].endswith('街道'):
            headings.add(row['town'] + '办事处')
        buckets = [[] for _ in PREFIXES]
        for heading in headings:
            for doc, item, key in index[tc[:6], heading]:
                if item['matchedCode'] == code:
                    buckets[0].append((doc, item, key, '同乡同名'))
                    continue
                if item['matchedCode'] or (not heading and item['candidateCode'] != code):
                    continue
                why = _relation(row, item)
                if not why:
                    continue
                if item['candidateCode'] not in (None, code):
                    # 明安镇那仁宝力格嘎查村 vs 查干哈达苏木那仁宝力格嘎查.
                    # A bare county-level candidate must not override an explicit township.
                    if heading != row['town']:
                        continue
                    why += '，县内另有同名'
                if heading in others:
                    which = 3
                    if not heading:
                        why = '未署乡名，仅县内同名，不能确认隶属'
                    elif item['status'] == '同名待分辨':
                        why = '另署乡名，县内重名，不能确认隶属'
                    else:
                        why = '另署乡名，不能据此确认隶属'
                else:
                    which = 1 if heading == row['town'] else 2
                buckets[which].append((doc, item, key, why))
        if relations is not None:
            relations[code] = {key: label + ' · ' + why for label, bucket in zip(PREFIXES, buckets)
                               for doc, item, key, why in sorted(bucket, key=lambda e: e[2])}
        mn, onon = row['mnReference'] or {}, row['mapReview'] or {}
        result.append([code, town['prefecture'], town['county'], row['town'], row['placeName'],
                       row['committeeName'], row['name'], '是' if row['zhEvidence'] else '否',
                       '是' if code in town.get('recentGovCodes', []) else '否',
                       *(cell for bucket in buckets for cell in _detail(bucket)), *_farm(row, town.get('farmGroups')),
                       mn.get('mn'), mn.get('form'), mn.get('kind'), mn.get('url'),
                       mn.get('published') or mn.get('modifiedAt'), mn.get('retrieved'), mn.get('encoding'),
                       mn.get('note'), onon.get('status'), onon.get('query'), onon.get('mn'),
                       onon.get('url'), onon.get('checkedOn'), onon.get('note')])
    return csv_data(FIELDS, result)
