"""内蒙古村级历史统计快照。默认离线读取，只有 --download 才会访问固定上游。"""
import argparse
import csv
import gzip
import hashlib
import io
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'source' / 'villages-2023.csv'
AS_OF = '2023-06-30'
REPO = 'modood/Administrative-divisions-of-China'
COMMIT = 'c49d495b40ac73eb1a66f6eeae5f8fd10696f035'
ORIGIN = f'https://raw.githubusercontent.com/{REPO}/{COMMIT}/dist'
HASHES = {
    'cities':   'a9c818e8a5120189173668b40882ce8bf59a7ec2b057c49d7a724a04bec727f2',
    'areas':    '169b8d99654c28cbd285e771e00688837f77af8d50c2b703592146388d2a99ab',
    'streets':  '831dc1c483079cee166717118e57f4b69ef6212c699dbd4bff868b59513ac14b',
    'villages': '31a824829aeef7b472fced6a3f9f8321cbd9fb26661052be98904f9763ec88ce',
}
BASE_HASH = '9d66474379ef5664e08ef3237bc4d701ca661cf9707fe39030d9fee2ffe7b23f'
CHECK_URL = ('https://raw.githubusercontent.com/adyliu/china_area/'
             'eea7df71f46367de0bb8031d76a00b778c704cd6/area_code_2024.csv.gz')
CHECK_HASH = '4a978f5ebfcb3e023fa6188f57bd8115e95b9800fdbb58bb9041efba84fbb608'
FIELDS = ('code', 'name', 'town', 'county', 'prefecture')


def verify(data, expected, name):
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f'{name} 与固定上游的摘要不同，请核对版本和编码')


def extract(directory=None):
    """从固定的四份 CSV 只取区划代码以 15 开头的记录，保留原名。"""
    levels = {}
    for key, length, count in (('cities', 4, 12), ('areas', 6, 108),
                               ('streets', 9, 1225), ('villages', 12, 14592)):
        name = key + '.csv'
        if directory is None:
            with urlopen(ORIGIN + '/' + name, timeout=120) as response:
                data = response.read()
        else:
            data = (Path(directory) / name).read_bytes()
        verify(data, HASHES[key], name)
        rows = {}
        for r in csv.DictReader(io.TextIOWrapper(io.BytesIO(data), encoding='utf-8-sig', newline='')):
            if r['provinceCode'] != '15':
                continue
            c = r['code']
            if len(c) != length or not c.startswith('15') or not c.isdigit() or c in rows:
                raise ValueError(f'{name} 代码重复或格式错误 {c}')
            for field, digits, level in (('cityCode', 4, 'cities'), ('areaCode', 6, 'areas'),
                                         ('streetCode', 9, 'streets')):
                if length > digits and (r[field] != c[:digits] or r[field] not in levels[level]):
                    raise ValueError(f'{name} {c} 的 {field} 无法关联')
            rows[c] = r['name']
        if len(rows) != count:
            raise ValueError(f'{name} 内蒙古记录数异常 {len(rows)}')
        levels[key] = rows
    text = io.StringIO(newline='')
    writer = csv.writer(text, lineterminator='\n')
    writer.writerow(FIELDS)
    for c, n in sorted(levels['villages'].items()):
        writer.writerow([c, n, levels['streets'][c[:9]], levels['areas'][c[:6]], levels['cities'][c[:4]]])
    return text.getvalue().encode('utf-8')


def kind(code, name):
    """统计村级类别。嘎查是为检索从村委会段按名称单列的子集。"""
    tail = int(code[9:])
    if 1 <= tail < 200:
        return '居委会'
    if tail == 398:
        return '乡直管村民小组'
    if 200 <= tail < 400:
        return '嘎查' if '嘎查' in name else '村委会'
    if 400 <= tail < 500:
        return '虚拟社区' if tail == 498 else '类似居委会'
    if 500 <= tail < 600:
        return '虚拟生活区' if tail == 598 else '类似村委会'
    raise ValueError(f'村级统计编码超出范围 {code}')


def is_standard(row):
    return row['kind'] in ('居委会', '村委会', '嘎查')


def records(divisions):
    """上级代码对照只给出同一盟市、旗县及乡名的唯一候选，不改写历史隶属。"""
    candidates = defaultdict(list)
    for r in divisions:
        if r['level'] == '乡级':
            candidates[(r['prefecture'], r['parentCode'], r['county'], r['name'])].append(r['code'])
    data = BASE.read_bytes()
    # Some Git checkouts use CRLF. The reference hash is over UTF-8 with LF.
    data = data.replace(b'\r\n', b'\n')
    verify(data, BASE_HASH, BASE.name)
    result = []
    for r in csv.DictReader(io.StringIO(data.decode('utf-8'))):
        c, town = r['code'], r['town']
        if not re.fullmatch(r'15[0-9]{10}', c) or (result and c <= result[-1]['code']):
            raise ValueError(f'村级代码格式、次序或唯一性错误 {c}')
        if town.endswith('街道办事处'):
            town = town.removesuffix('办事处')
        options = candidates.get((r['prefecture'], c[:6], r['county'], town), ())
        candidate = options[0] if len(options) == 1 else None
        r['kind'] = kind(c, r['name'])
        r['townMatch'] = '未匹配' if not candidate else ('同名同码' if candidate == c[:9] else '同名异码')
        r['townCandidateCode'] = candidate
        result.append(r)
    return result


def crosscheck(path, rows):
    """第二份归档仅比对，不复制其字段。"""
    data = path.read_bytes()
    verify(data, CHECK_HASH, path.name)
    with gzip.open(io.BytesIO(data), 'rt', encoding='utf-8-sig', newline='') as f:
        pairs = Counter((c, n) for c, n, level, *_ in csv.reader(f) if level == '5' and c.startswith('15'))
    if pairs != Counter((r['code'], r['name']) for r in rows):
        raise ValueError('第二份归档与村级基表的代码或名称有差异')
    print(f'第二份归档的 {len(rows)} 组村级代码及名称完全相同')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--download', action='store_true', help='下载四份上游 CSV 并重建中文基表')
    group.add_argument('--extract', type=Path, help='指定已下载四份上游 CSV 的目录，离线重建中文基表')
    parser.add_argument('--crosscheck', type=Path, help='仅核对第二份历史归档，指定 area_code_2024.csv.gz')
    parser.add_argument('--roster', type=Path, default=ROOT / 'data' / 'names.json', help='乡级以上名录')
    args = parser.parse_args()
    if args.download or args.extract:
        data = extract(args.extract)
        verify(data, BASE_HASH, BASE.name)
        BASE.parent.mkdir(parents=True, exist_ok=True)
        BASE.write_bytes(data)
    rows = records(json.loads(args.roster.read_bytes()))
    print(f'{AS_OF} 共 {len(rows)} 条，常规村居 {sum(map(is_standard, rows))} 条')
    print(dict(Counter(r['kind'] for r in rows)))
    print(dict(Counter(r['townMatch'] for r in rows)))
    if args.crosscheck:
        crosscheck(args.crosscheck, rows)


if __name__ == '__main__':
    main()
