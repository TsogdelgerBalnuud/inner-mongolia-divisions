"""按旗县构建、核验 SQLite 和增量。仅使用 Python 标准库。"""
import argparse
from collections import defaultdict
from contextlib import closing
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import re
import sqlite3
from tempfile import TemporaryDirectory
import zipfile

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = 'data/diming-offline.zip'
BASE = 'source/history/offline-base.json.gz'
INPUTS = ('data/full.json', 'data/villages.json')
STATS = ('https://raw.githubusercontent.com/modood/Administrative-divisions-of-China/'
         'c49d495b40ac73eb1a66f6eeae5f8fd10696f035/dist/villages.csv')
SCHEMA = 1
FIELDS = ('scope', 'code', 'parent_code', 'level', 'kind', 'name', 'source_name', 'committee_name',
          'mn', 'mn_form', 'mn_provider', 'mn_url', 'mn_date', 'mn_checked', 'mn_note')
DDL = (
    'CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID',
    'CREATE TABLE places(' + ', '.join(f + ' TEXT' for f in FIELDS) +
    ', PRIMARY KEY(scope,code), FOREIGN KEY(scope,parent_code) REFERENCES places(scope,code)) WITHOUT ROWID',
    'CREATE INDEX children ON places(scope,parent_code)',
    'CREATE INDEX by_name ON places(name)',
)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def encode(obj):
    return (json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n').encode()


def sha(body):
    return hashlib.sha256(body).hexdigest()


def digest(obj):
    return sha(encode(obj))


def version(text):
    require(re.fullmatch(r'\d+\.\d+\.\d+', text), '版本号格式不符')
    return tuple(map(int, text.split('.')))


def area(code):
    require(re.fullmatch(r'15[0-9]{4}', code), '请使用六位地区代码')
    return code


def snapshot(files):
    """Keep both hierarchies intact, including the four historical management areas."""
    doc = json.loads(files['data/full.json'])
    meta = doc['source']
    admin = {r['code']: r for r in doc['records']}
    stats = defaultdict(list)
    for row in json.loads(files['data/villages.json']):
        stats[row['code'][:6]].append(row)
    counties = {c for c, r in admin.items() if r['level'] == '县级'}
    towns = defaultdict(list)
    for r in admin.values():
        if r['level'] == '乡级':
            towns[r['parentCode']].append(r)
    require(towns.keys() <= counties, '有乡镇缺所属旗县')
    packages = {}
    for code in sorted(counties | stats.keys()):
        rows = {}

        def add(scope, c, parent, level, kind, name, source_name, committee=None, ref=None, note=None):
            src = ref or {}
            key = (scope, c)
            value = [scope, c, parent, level, kind, name, source_name, committee,
                     src.get('mn'), src.get('form'), src.get('kind'), src.get('url'),
                     src.get('published') or src.get('modifiedAt'),
                     src.get('retrieved') or src.get('checkedOn'), note or src.get('note')]
            require(key not in rows or rows[key] == value, '同版同码出现不同记录 ' + c)
            rows[key] = value

        if code in counties:
            county, pref = admin[code]['name'], admin[code]['prefecture']
            for r in [admin['150000'], admin[code[:4] + '00'], admin[code], *towns[code]]:
                src = dict(r['sources'][r['sourceIndex']], mn=r['mn'], form='项目选用')
                add('admin', r['code'], r['parentCode'], r['level'], r['type'], r['name'],
                    r['name'], ref=src, note=r['reviewReason'])
        else:
            county, pref = stats[code][0]['county'], stats[code][0]['prefecture']
        for r in stats[code]:
            c = r['code']
            add('history', '15', None, '省级', None, '内蒙古自治区', '内蒙古自治区')
            add('history', c[:4], '15', '地级', None, r['prefecture'], r['prefecture'])
            add('history', code, c[:4], '县级', None, r['county'], r['county'])
            add('history', c[:9], code, '乡级', None, r['town'], r['town'])
            add('history', c, c[:9], '村级', r['kind'], r['placeName'], r['name'],
                r.get('committeeName'), r.get('mnReference'))
        attrs = dict(version=meta['version'], area_code=area(code), county=county, prefecture=pref,
                     admin_as_of=meta['asOf'], admin_source=meta['url'], admin_published=meta['published'],
                     history_as_of='2023-06-30', history_source=STATS, project_reviewed=meta['reviewDate'],
                     project='https://github.com/' + meta['repository'], credit=meta['credit'],
                     database_license=meta['databaseLicense'])
        packages[code] = dict(meta=attrs, rows=[rows[k] for k in sorted(rows)])
    return dict(schema=SCHEMA, fields=list(FIELDS), version=meta['version'],
                inputs={name: sha(files[name]) for name in INPUTS}, packages=packages)


def baseline(root):
    """Bootstrap from a preceding tag, including releases without SQLite files."""
    info = json.loads((root / 'data/manifest.json').read_bytes())
    files = {k: (root / k).read_bytes() for k in INPUTS}
    doc = snapshot(files)
    require(info['version'] == doc['version'] and info['villages']['asOf'] == '2023-06-30'
            and all(info['sha256'][k] == v for k, v in doc['inputs'].items()), '前版清单与数据不符')
    return doc


def save_base(root, dest):
    old = baseline(root)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with dest.open('wb') as out, gzip.GzipFile(filename='', mode='wb', fileobj=out, mtime=0) as z:
        z.write(encode(old))
    return old['version']


def load_base(path):
    old = json.loads(gzip.decompress(path.read_bytes()))
    require(old['schema'] == SCHEMA and old['fields'] == list(FIELDS), '基线结构版本不匹配')
    return old


def no_journal(path):
    return not any(Path(str(path) + suffix).exists() for suffix in ('-wal', '-shm', '-journal'))


def read_db(path):
    """Read only a standalone, closed, canonical database. No journal recovery or writes."""
    require(path.is_file() and no_journal(path), '请提供独立且已关闭的 SQLite 文件')
    uri = path.resolve().as_uri() + '?mode=ro&immutable=1'
    with closing(sqlite3.connect(uri, uri=True)) as con:
        con.execute('PRAGMA trusted_schema=OFF')
        schema = tuple(s[0] for s in con.execute('SELECT sql FROM sqlite_master ORDER BY rowid'))
        require(schema == DDL and con.execute('PRAGMA user_version').fetchone() == (SCHEMA,),
                '数据库表结构不符')
        require(con.execute('PRAGMA integrity_check').fetchall() == [('ok',)]
                and not con.execute('PRAGMA foreign_key_check').fetchall(), '数据库完整性校验失败')
        return dict(meta=dict(con.execute('SELECT key,value FROM meta')),
                    rows=[list(r) for r in con.execute('SELECT * FROM places ORDER BY scope,code')])


def write_db(path, package):
    with closing(sqlite3.connect(path)) as con, con:
        con.execute('PRAGMA page_size=2048')
        con.execute('PRAGMA auto_vacuum=NONE')
        con.execute('PRAGMA foreign_keys=ON')
        con.execute(f'PRAGMA user_version={SCHEMA}')
        for sql in DDL:
            con.execute(sql)
        con.execute('PRAGMA defer_foreign_keys=ON')
        con.executemany('INSERT INTO meta VALUES (?,?)', sorted(package['meta'].items()))
        con.executemany('INSERT INTO places VALUES (' + ','.join('?' for _ in FIELDS) + ')',
                        package['rows'])
    require(read_db(path) == package, '写入后内容不符')


def create_new(package, dest):
    """Publish a verified new file without overwriting any existing path, including the input."""
    require(not dest.exists() and not dest.is_symlink() and no_journal(dest), '输出已存在，请另选新文件名')
    with TemporaryDirectory(dir=dest.parent) as tmp:
        stage = Path(tmp) / 'ready.sqlite'
        write_db(stage, package)
        os.link(stage, dest)


def changes(old, new):
    a = {tuple(r[:2]): r for r in old['rows']}
    b = {tuple(r[:2]): r for r in new['rows']}
    added = b.keys() - a.keys()
    removed = a.keys() - b.keys()
    revised = {k for k in a.keys() & b.keys() if a[k] != b[k]}
    stats = dict(added=len(added), removed=len(removed), modified=len(revised),
                 mnFilled=sum(not a[k][8] and bool(b[k][8]) for k in revised))
    return dict(schema=SCHEMA, area=new['meta']['area_code'], previous=old['meta']['version'],
                previousContent=digest(old), content=digest(new), meta=new['meta'], changes=stats,
                remove=[list(k) for k in sorted(removed)], put=[b[k] for k in sorted(added | revised)])


def upgrade(old, patch):
    require(patch['schema'] == SCHEMA and patch['area'] == old['meta']['area_code']
            == patch['meta']['area_code'], '结构或地区不匹配')
    require(patch['previous'] == old['meta']['version']
            and version(patch['previous']) < version(patch['meta']['version'])
            and digest(old) == patch['previousContent'], '旧版版本或内容不匹配')
    rows = {tuple(r[:2]): r for r in old['rows']}
    for key in patch['remove']:
        del rows[tuple(key)]
    for row in patch['put']:
        rows[tuple(row[:2])] = row
    result = dict(meta=patch['meta'], rows=[rows[k] for k in sorted(rows)])
    require(changes(old, result) == patch, '增量内容、行数或目标摘要不符')
    return result


def apply(old_path, delta_path, dest, index):
    entry = read_db(old_path)
    code = area(entry['meta']['area_code'])
    require(index['schema'] == SCHEMA and index['fields'] == list(FIELDS)
            and index['previous'] == entry['meta']['version'], '版本或表结构与清单不符')
    item = index['packages'][code]
    body = delta_path.read_bytes()
    require(sha(body) == item['deltaSha256'], '增量文件与清单不符')
    updated = upgrade(entry, json.loads(body))
    require(updated['meta']['version'] == index['version'] and digest(updated) == item['contentSha256'],
            '升级后与整包清单不符')
    create_new(updated, dest)
    return updated['meta']['version']


def image(path, package):
    # SQLite records the writer's library version in the file header. Keep a published
    # image only if its schema, integrity, metadata and *every row* match the source.
    # The manifest and the ZIP additionally pin the exact bytes on the release host.
    if path.is_file():
        try:
            if read_db(path) == package:
                return path.read_bytes()
        except (ValueError, sqlite3.DatabaseError):
            pass
    with TemporaryDirectory() as tmp:
        stage = Path(tmp) / 'new.sqlite'
        write_db(stage, package)
        return stage.read_bytes()


def products(root, files):
    now = snapshot(files)
    old = load_base(root / BASE)
    require(version(old['version']) < version(now['version']), '增量基线必须早于本版')
    require(now['packages'].keys() == old['packages'].keys(), '地区范围有变，请复核分包关系')
    index = dict(schema=SCHEMA, fields=list(FIELDS), version=now['version'], previous=old['version'],
                 inputs=now['inputs'], previousInputs=old['inputs'], packages={})
    payloads = {}
    for code, pack in now['packages'].items():
        start = old['packages'][code]
        patch = changes(start, pack)
        require(upgrade(start, patch) == pack, code + ' 增量无法重现本版数据')
        db_name, delta_name = f'offline/{code}.sqlite', f'offline/{code}.delta.json'
        db = payloads[db_name] = image(root / 'docs' / db_name, pack)
        delta = payloads[delta_name] = encode(patch)
        rows = pack['rows']
        index['packages'][code] = dict(
            prefecture=pack['meta']['prefecture'], county=pack['meta']['county'],
            admin=any(r[0] == 'admin' for r in rows),
            towns=sum(r[0] == 'admin' and r[3] == '乡级' for r in rows),
            villages=sum(r[3] == '村级' for r in rows),
            withMn=sum(r[3] == '村级' and bool(r[8]) for r in rows),
            bytes=len(db), sha256=sha(db), contentSha256=patch['content'],
            deltaBytes=len(delta), deltaSha256=sha(delta), changes=patch['changes'])
    labels = next(iter(now['packages'].values()))['meta']
    index.update(adminAsOf=labels['admin_as_of'], historyAsOf=labels['history_as_of'],
                 repository=labels['project'])
    payloads['offline/index.json'] = encode(index)
    page = (root / 'tools/offline-viewer.html').read_text(encoding='utf-8')
    page = page.replace('@@INDEX@@', encode(index).decode().strip().replace('<', r'\u003c')).encode()
    payloads['offline.html'] = page
    for name in ('tools/offline.py', 'OFFLINE.md', 'LICENSE', 'LICENSE-MIT'):
        payloads[name] = (root / name).read_text(encoding='utf-8').encode()
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as z:
        for name in sorted(payloads):
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, payloads[name])
    return {ARCHIVE: buf.getvalue(), 'docs/offline.html': page}


def install(root, files, check):
    """Mirror the release bundle under GitHub Pages, outside the single-asset manifest."""
    folder = root / 'docs/offline'
    with zipfile.ZipFile(io.BytesIO(files[ARCHIVE])) as z:
        for name in z.namelist():
            if not name.startswith('offline/'):
                continue
            path = root / 'docs' / name
            body = z.read(name)
            if check:
                require(path.is_file() and body == path.read_bytes(), f'{name} 与发布包不符')
            else:
                folder.mkdir(parents=True, exist_ok=True)
                path.write_bytes(body)
        require({p.name for p in folder.iterdir() if p.is_file() and not p.name.startswith('.')}
                == {Path(n).name for n in z.namelist() if n.startswith('offline/')}, '有过期分包，请人工核对')


def main():
    p = argparse.ArgumentParser(description=__doc__)
    commands = p.add_subparsers(dest='command', required=True)
    b = commands.add_parser('baseline', help='维护者从前一版仓库目录制作增量基线')
    b.add_argument('root', type=Path)
    b.add_argument('--output', type=Path, default=ROOT / BASE)
    s = commands.add_parser('bootstrap', help='从旧版仓库目录生成指定地区的旧版 SQLite')
    s.add_argument('root', type=Path)
    s.add_argument('code')
    s.add_argument('dest', type=Path)
    a = commands.add_parser('apply', help='应用指定地区增量，另存新库')
    a.add_argument('old', type=Path)
    a.add_argument('delta', type=Path)
    a.add_argument('dest', type=Path)
    a.add_argument('--index', type=Path)
    v = commands.add_parser('verify', help='对照清单核对数据库内容')
    v.add_argument('database', type=Path)
    v.add_argument('index', type=Path)
    args = p.parse_args()
    try:
        if args.command == 'baseline':
            print('基线版本', save_base(args.root, args.output))
        elif args.command == 'bootstrap':
            create_new(baseline(args.root)['packages'][area(args.code)], args.dest)
            print('已生成', args.dest)
        elif args.command == 'apply':
            idx = json.loads((args.index or args.delta.with_name('index.json')).read_bytes())
            print('已升级至', apply(args.old, args.delta, args.dest, idx))
        else:
            pack = read_db(args.database)
            idx = json.loads(args.index.read_bytes())
            item = idx['packages'][area(pack['meta']['area_code'])]
            require(idx['schema'] == SCHEMA and idx['fields'] == list(FIELDS)
                    and idx['version'] == pack['meta']['version']
                    and item['contentSha256'] == digest(pack), '与清单内容不符')
            print('内容一致', pack['meta']['version'], pack['meta']['county'])
    except (IndexError, KeyError, TypeError, ValueError, OSError, sqlite3.Error) as exc:
        p.error('核对失败 ' + str(exc))


if __name__ == '__main__':
    main()
