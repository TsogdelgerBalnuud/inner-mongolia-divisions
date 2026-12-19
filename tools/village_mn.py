"""Match community name references to a Chinese statistical roster, offline or with an explicit download.

Requires Python 3.10+ and osmium 4.4.0. Read name/code tags only.
Provide --zh CSV or JSON with records containing code, name and town. Supply the
regional PBF and the Wikidata snapshot folder (wikidata.json, Q*.json).
The results are candidates, not official names. No geographic coordinates.
"""
import argparse
import csv
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

LETTERS = r'(?:[\u1820-\u1842][\u180b-\u180d\u180f]?)+'
NAME = re.compile(LETTERS + r'(?:[ \u180e\u202f]' + LETTERS + ')*')
VILLAGE = re.compile(r'15[0-9]{10}')
TOWNSHIP = re.compile(r'15[0-9]{7}(?:000)?')
GENERIC = {'嘎查': 'ᠭᠠᠴᠠᠭ᠎ᠠ', '村': 'ᠲᠣᠰᠬᠣᠨ', '社区': 'ᠨᠡᠢᠭᠡᠮ'}


# 逐项复核暂时排除的疑点。仅用于这版中文底册，避免下次更新自动带回。
# 不采用拼音或拉丁转写反推蒙古文，不作地名正误的最终裁定。
REVIEW_HOLD = {
    '150421103205': '英文标注 Bûlang、中文包冷，蒙文尾词标作 ᠪᠤᠯᠠᠭ，需核对本地写法',  # 尚欣包冷嘎查
    '150421105207': '蒙文词干出现连写双元音，接后缀处需核对',  # 爱根苏木村
    '150421206204': '与达兰花嘎查 150421204202 蒙文完全相同，英文分别为 Talin Hûa 和 Dalan Hûa',  # 塔林花嘎查
    '150421206207': '蒙文末字母及英文对读需复核',  # 毛浩尔嘎查
    '150421206210': '蒙文词界或词尾疑有缺字、多字，需回看地名原件',  # 阿拉坦温都尔嘎查
    '150422103219': '蒙文与英文拉丁转写的词组不同，需核验当地名称',  # 土木富州村
    '150422200200': '蒙文末字母及英文对读需复核',  # 乌兰格日勒嘎查
    '150422201203': '蒙古文以属格后缀结尾，暂无法确认词组是否完整',  # 浩尔吐嘎查
    '150423100201': '蒙文词界或词尾疑有缺字、多字，需回看地名原件',  # 巴罕宝拉格村
    '150423100208': '中文伊逊、英文 Yisen 与蒙古文首词读法不一致',  # 伊逊毛都嘎查
    '150423105206': '蒙古文两词均为 ᠳᠣᠣᠳᠣ，疑重复而漏写专名',  # 下要日吐村
    '150423200208': '蒙文词界或词尾疑有缺字、多字，需回看地名原件',  # 沙布嘎嘎查
    '150423203206': '蒙古文首词与中英文对读存疑，需核验本地写法',  # 毛敦敦达嘎查
    '150426100227': '同节点 name 或 nat_name 与 name:zh 标注不同，排除含歧义记录',  # 巴彦罕嘎查
    '150426100232': '英文 Hadat 与中文呼日哈对应存疑',  # 呼日哈嘎查
    '150426106201': '专名与同镇散达嘎嘎查 150426106203 一致，英文却为 Hailas',  # 海拉苏嘎查
    '150426106203': '同镇海拉苏嘎查 150426106201 的蒙古文也写作此专名，需查本地来源',  # 散达嘎嘎查
    '150426202203': '与同苏木白音文都嘎查 150426202207 蒙文相同，英文分别为 Bayan Nûûr 和 Bayan Ontor',  # 白音诺尔嘎查
    '150426202205': '蒙古文辅音连写疑误，需核对原件',  # 巴彦舒海嘎查
    '150426202207': '同苏木白音诺尔嘎查 150426202203 蒙古文完全相同，需查本地来源',  # 白音文都嘎查
    '150524100215': '蒙古文出现连续三个相同字母，需核对原件',  # 西皂户沁嘎查
    '150524100228': '蒙古文仅有短词尾，英文 Jaisangt 对应疑缺字',  # 宰曾图嘎查
    '150524102208': '蒙古文首词与中英文对读存疑，需核验本地写法',  # 少荣稿嘎查
    '150524103204': '蒙文与英文拉丁转写的词组不同，需核验当地名称',  # 西胡金稿村
    '150524202221': '同节点 name 或 nat_name 与 name:zh 标注不同，排除含歧义记录',  # 图力稿嘎查
    '150525100215': '蒙古文出现连续三个相同字母，需核对原件',  # 尧勒甸子村
    '150525100230': '蒙古文出现连续三个相同字母，需核对原件',  # 章古台嘎查
    '150525201208': '蒙文词界或词尾疑有缺字、多字，需回看地名原件',  # 多日奔敖包嘎查
    '150525203204': '蒙古文较中英文多出首词 ᠭᠠᠷᠤᠨ，需核对来源',  # 前乌兰额日格嘎查
    '150525203221': '英文 Togrog Hailas 与中文塔班乌素指向存疑',  # 塔班乌素嘎查
    '150825100205': '同旗一组蒙古文标签疑有转码错字，缺少独立对照',  # 那仁乌拉嘎查
    '150825102201': '同旗一组蒙古文标签疑有转码错字，缺少独立对照',  # 宝日布嘎查
    '150825102202': '同旗一组蒙古文标签疑有转码错字，缺少独立对照',  # 哈日朝鲁嘎查
    '150825201203': '同旗一组蒙古文标签疑有转码错字，缺少独立对照',  # 哈拉图嘎查
    '150825201205': '同旗一组蒙古文标签疑有转码错字，缺少独立对照',  # 巴音高勒嘎查
    '150825201207': '同旗一组蒙古文标签疑有转码错字，缺少独立对照',  # 阿布日勒图嘎查
    '152527201201': '中文五旗、英文 Wuqi 与蒙古文首词乌珠穆沁不一致',  # 五旗敖包村
    '152529100204': '蒙古文首词与中英文对读存疑，需核验本地写法',  # 呼和陶勒盖嘎查
    '152529100208': '蒙古文后词字母顺序与英文 Ail 不符',  # 塔林艾力嘎查
    '152529200200': '同节点 name 或 nat_name 与 name:zh 标注不同，排除含歧义记录',  # 宝日陶勒盖嘎查
    '152529200205': '蒙古文词序与中文及英文 Har Môd 相反',  # 哈日毛都嘎查
    '152529200215': '蒙古文首词与中英文对读存疑，需核验本地写法',  # 舒日嘎嘎查
    '152529201201': '蒙文末字母及英文对读需复核',  # 敖伦淖尔嘎查
    '152529201202': '蒙古文末段与英文 Balag 对应存疑',  # 赛音宝拉格嘎查
    '152529201204': '蒙古文首词与中英文对读存疑，需核验本地写法',  # 夏日嘎淖尔嘎查
    '152529201206': '蒙古文首词与中英文对读存疑，需核验本地写法',  # 浩雅尔胡都嘎嘎查
    '152530100201': '中文黄旗、英文 Huangqi，蒙文首词 ᠬᠥᠬᠡ 表蓝色，需核实当地异名',  # 黄旗嘎查
    '152530100212': '蒙文词界或词尾疑有缺字、多字，需回看地名原件',  # 敖伦毛都嘎查
    '152530101201': '蒙古文未见中英文所列塔拉一词',  # 岗根塔拉嘎查
    '152530101213': '后缀、词界和蒙古文词干对读存疑',  # 乌日图音敖包嘎查
    '152530102208': '后缀、词界和蒙古文词干对读存疑',  # 辉斯高村
    '152530201208': '后缀、词界和蒙古文词干对读存疑',  # 乌日图塔拉嘎查
    '152530201211': '蒙文词界或词尾疑有缺字、多字，需回看地名原件',  # 古日图塔拉嘎查
}


SPARQL = """SELECT DISTINCT ?item ?code ?zh ?field ?mn ?town ?townCode ?townZh WHERE {
  ?item wdt:P442 ?code .
  FILTER(STRSTARTS(STR(?code),"15") && STRLEN(REPLACE(STR(?code)," ","")) = 12)
  ?item ?field ?mn .
  VALUES ?field { wdt:P1448 wdt:P1705 rdfs:label skos:altLabel }
  FILTER(REGEX(STR(?mn),"[ᠠ-ᡂ]"))
  OPTIONAL { ?item rdfs:label ?zh . FILTER(LANG(?zh)="zh") }
  OPTIONAL {
    ?item wdt:P131 ?town .
    OPTIONAL { ?town wdt:P442 ?townCode }
    OPTIONAL { ?town rdfs:label ?townZh . FILTER(LANG(?townZh)="zh") }
  }
}
ORDER BY ?code ?item
"""


def download(folder):
    """Save new rolling snapshots separately. Never replace existing source files."""
    from datetime import datetime, timezone
    from urllib.parse import urlencode
    from urllib.request import Request, urlopen

    import osmium

    folder.mkdir(parents=True, exist_ok=False)
    manifest = {}
    headers = {'User-Agent': 'InnerMongoliaDivisions/2.0 (+https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions)'}

    def get(name, url):
        with urlopen(Request(url, headers=headers), timeout=150) as response:
            content = response.read()
        (folder / name).write_bytes(content)
        manifest[name] = dict(url=url, retrievedAt=datetime.now(timezone.utc).isoformat(timespec='seconds'),
                              sha256=hashlib.sha256(content).hexdigest())
        return content

    base = 'https://download.openstreetmap.fr/extracts/asia/china/inner_mongolia.'
    state = get('state.txt', base + 'state.txt').decode().replace('\\:', ':')
    expected = get('osm.pbf.md5', base + 'osm.pbf.md5').decode().split()[0]
    content = get('osm.pbf', base + 'osm.pbf')
    if hashlib.md5(content, usedforsecurity=False).hexdigest() != expected:
        raise ValueError('OSM 文件与上游校验值不一致，请另建目录重新获取')
    header = osmium.FileProcessor(str(folder / 'osm.pbf')).header
    if ('sequenceNumber=' + header.get('osmosis_replication_sequence_number') not in state.splitlines()
            or 'timestamp=' + header.get('osmosis_replication_timestamp') not in state.splitlines()):
        raise ValueError('OSM 同步状态与文件版本不一致，请稍后另建目录重新获取')

    url = 'https://query.wikidata.org/sparql?' + urlencode({'query': SPARQL, 'format': 'json'})
    bindings = json.loads(get('wikidata.json', url))['results']['bindings']
    entities = {b[key]['value'].split('/')[-1] for b in bindings for key in ('item', 'town') if key in b}
    for q in sorted(entities):
        if not re.fullmatch('Q[0-9]+', q):
            raise ValueError(q)
        get(q + '.json', 'https://www.wikidata.org/wiki/Special:EntityData/' + q + '.json')
    save(folder / 'manifest.json', manifest)


def read(path):
    return json.loads(path.read_bytes())


def save(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def zh_forms(full):
    """Match registered place name or known Chinese committee endings only."""
    forms = {full}
    for ending, new in [('村民委员会', '村'), ('村委会', '村'), ('居民委员会', ''), ('居委会', '')]:
        if full.endswith(ending):
            forms.add(full.removesuffix(ending) + new)
    if full.endswith('嘎查委会'):
        forms.add(full.removesuffix('委会'))
    for form in list(forms):
        if form.endswith('嘎查村'):
            forms.add(form[:-1])
    return forms


def osm_ref(obj):
    kind = {'n': 'node', 'r': 'relation', 'w': 'way'}[obj.type_str()]
    return f'https://www.openstreetmap.org/{kind}/{obj.id}'


def osm_candidates(pbf):
    import osmium
    parents = defaultdict(list)
    rows = []
    for obj in osmium.FileProcessor(str(pbf)).with_filter(osmium.filter.KeyFilter('division_code')):
        t = dict(obj.tags)
        code = t['division_code'].replace(' ', '')
        if TOWNSHIP.fullmatch(code):
            if t.get('name:zh'):
                parents[code[:9]].append((t['name:zh'], osm_ref(obj), obj.version))
            continue
        if obj.type_str() != 'n' or t.get('place') != 'village' or not VILLAGE.fullmatch(code):
            continue
        if not any(re.search('[ᠠ-ᡂ]', text) for text in t.values()):
            continue
        field = 'name:mn-Mong' if 'name:mn-Mong' in t else 'name:mn'
        rows.append((code, dict(zh=t.get('name:zh'), mn=t.get(field), kind='OpenStreetMap',
                               url=osm_ref(obj), field=field, revision=obj.version,
                               modifiedAt=obj.timestamp.isoformat().replace('+00:00', 'Z')),
                     t.get('is_in:town')))
    for code, row, expected_town in rows:
        town_refs = parents[code[:9]]
        titles = {v[0] for v in town_refs}
        if expected_town and titles != {expected_town}:
            yield code, row, '节点和上级乡镇标注不同'
        elif len(titles) != 1:
            yield code, row, '上级乡镇缺少独立代码记录或名称不唯一'
        else:
            town, link, version = sorted(town_refs)[0]
            row.update(town=town, townUrl=link, townRevision=version)
            yield code, row, None


def wd_candidates(folder):
    def entity(q):
        if not re.fullmatch('Q[0-9]+', q):
            raise ValueError(q)
        return read(folder / (q + '.json'))['entities'][q]

    def values(e, prop):
        return [claim['mainsnak']['datavalue']['value'] for claim in e['claims'].get(prop, ())
                if claim['rank'] != 'deprecated' and 'datavalue' in claim['mainsnak']
                and 'P582' not in claim.get('qualifiers', {})]

    data = read(folder / 'wikidata.json')
    for binding in data['results']['bindings']:
        t = {k: v['value'] for k, v in binding.items()}
        q = t['item'].split('/')[-1]
        code = t['code'].replace(' ', '')
        e = entity(q)
        field = t['field'].split('/')[-1].split('#')[-1]
        row = dict(zh=t.get('zh'), mn=t['mn'], kind='Wikidata', url='https://www.wikidata.org/wiki/' + q,
                   field=field, revision=e['lastrevid'], modifiedAt=e['modified'])
        if t['code'] not in values(e, 'P442') or values(e, 'P576'):
            yield code, row, '代码已结束、已撤销或与条目修订不一致'
            continue
        if not t.get('townZh') or 'town' not in t or t.get('townCode', '').replace(' ', '') != code[:9]:
            yield code, row, '缺少与村级代码相符的 P131 及上级代码'
            continue
        town_q = t['town'].split('/')[-1]
        parent = entity(town_q)
        lang = binding['mn'].get('xml:lang')
        if field == 'label':
            names = [e['labels'].get(lang, {}).get('value')]
        elif field in ('P1448', 'P1705'):
            names = [v['text'] for v in values(e, field) if v['language'] == lang]
        else:
            names = []
        if (t['mn'] not in names or lang not in ('mn', 'mn-mong')
                or not row['zh'] or e['labels'].get('zh', {}).get('value') != row['zh']
                or town_q not in [v['id'] for v in values(e, 'P131')]
                or parent['labels'].get('zh', {}).get('value') != t['townZh']
                or t['townCode'] not in values(parent, 'P442')):
            yield code, row, 'Wikidata 名称或所属关系需复查'
            continue
        row.update(town=t['townZh'], townUrl='https://www.wikidata.org/wiki/' + town_q,
                   townRevision=parent['lastrevid'])
        yield code, row, None


def validate(code, row, lookup):
    if not VILLAGE.fullmatch(code) or code not in lookup:
        return '无匹配的统计代码'
    source = lookup[code]
    if row['zh'] not in zh_forms(source['name']):
        return '中文名称未精确对应'
    if source['town'] != row['town']:
        return '上级乡镇名不同'
    if not NAME.fullmatch(row['mn'] or ''):
        return '传统蒙古文标签缺失、夹杂其他文字或分隔符异常'
    expected = next((v for k, v in GENERIC.items() if row['zh'].endswith(k)), None)
    if not expected:
        return '非明确村、嘎查或社区'
    raw = row['mn']
    if '\u202f' in raw:
        row['original'] = raw
        row['mn'] = raw.replace('\u202f', '\u180e')
    suffix = row['mn'].split(' ')[-1]
    if suffix in GENERIC.values() and suffix != expected:
        return '中蒙通名不一致'
    row['form'] = '含通名' if suffix == expected else '专名参考'
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--zh', type=Path, required=True)
    parser.add_argument('--osm', type=Path, default=Path('osm.pbf'))
    parser.add_argument('--wd', type=Path, default=Path('.'))
    parser.add_argument('--out', type=Path, default=Path('.'))
    parser.add_argument('--download', type=Path, help='Download rolling OSM and Wikidata snapshots into a new directory and use them as input.')
    args = parser.parse_args()
    if args.download:
        download(args.download)
        args.osm = args.download / 'osm.pbf'
        args.wd = args.download
    if args.zh.suffix.lower() == '.csv':
        with args.zh.open(encoding='utf-8-sig', newline='') as fp:
            rows = list(csv.DictReader(fp))
    else:
        rows = read(args.zh)['records']
    lookup = {r['code']: r for r in rows}
    if len(rows) != len(lookup):
        raise ValueError('统计代码重复')
    candidates = defaultdict(list)
    skipped = []
    for provider in (wd_candidates(args.wd), osm_candidates(args.osm)):
        for code, entry, issue in provider:
            issue = issue or validate(code, entry, lookup)
            if not issue and entry['kind'] == 'OpenStreetMap' and code in REVIEW_HOLD:
                issue = '蒙古文或标签存疑'
                entry['reviewNote'] = REVIEW_HOLD[code]
            if issue:
                skipped.append(dict(code=code, reason=issue, source=entry))
            else:
                candidates[code].append(entry)
    matched = {}
    for code, entries in sorted(candidates.items()):
        if len(entries) > 1:
            skipped.extend(dict(code=code, reason='同一代码有多项待评估', source=v) for v in entries)
            continue
        matched[code] = entries[0]
    args.out.mkdir(parents=True, exist_ok=True)
    save(args.out/'matches.json', matched)
    save(args.out/'skipped.json', skipped)
    import osmium
    header = osmium.FileProcessor(str(args.osm)).header
    summary = dict(count=len(matched), provider=Counter(v['kind'] for v in matched.values()),
                   forms=Counter(v['form'] for v in matched.values()),
                   converted=sum('original' in v for v in matched.values()),
                   excluded=Counter(r['reason'] for r in skipped),
                   osmSha256=hashlib.sha256(args.osm.read_bytes()).hexdigest(),
                   osmReplicationTimestamp=header.get('osmosis_replication_timestamp'),
                   osmReplicationSequence=header.get('osmosis_replication_sequence_number'),
                   wikidataQueryResultSha256=hashlib.sha256((args.wd / 'wikidata.json').read_bytes()).hexdigest())
    save(args.out/'summary.json', summary)
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == '__main__':
    main()
