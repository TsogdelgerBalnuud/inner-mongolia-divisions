"""Validate annual Civil Affairs tables, keeping the original width of every code."""
import argparse
import csv
import hashlib
import io
import json
import re
from datetime import date
from pathlib import Path

if __package__:
    from . import check_official as official
else:
    import check_official as official

ROOT = Path(__file__).resolve().parents[1] / 'source/history'


def normalized(raw):
    return raw[:6] if len(raw) == 9 and raw.endswith('000') else raw


def extract(page):
    table = official.TableRows()
    table.feed(page.decode('utf-8-sig'))
    table.close()
    rows = {}
    for cells in table.rows:
        codes = [v for v in cells if official.CODE.fullmatch(v)]
        if not codes:
            continue
        if len(cells) != 2 or len(codes) != 1:
            raise ValueError(cells)
        raw = codes[0]
        name = official.STATS.sub('', cells[1 - cells.index(raw)])
        if rows.setdefault(raw, name) != name:
            raise ValueError(f'同码异名 {raw}')
    if not rows:
        raise ValueError('未找到区划表')
    return sorted(rows.items())


def load(file):
    return json.loads((ROOT / file).read_text(encoding='utf-8'))


def validate_source(item):
    official.check_url(item['url'])
    if not re.fullmatch('[a-f0-9]{64}', item['sha256']):
        raise ValueError('网页摘要格式异常')
    if date.fromisoformat(item['checkedOn']) < date.fromisoformat(item['published']):
        raise ValueError('核对日早于发布日期')


def snapshot(item):
    validate_source(item)
    if date.fromisoformat(item['asOf']) > date.fromisoformat(item['checkedOn']):
        raise ValueError('名录晚于核对日')
    year = item['asOf'][:4]
    entries = []
    names = {}
    for line in (ROOT / f'{year}.tsv').read_text(encoding='utf-8').splitlines():
        raw, name = line.split('\t')
        code = normalized(raw)
        if (not official.CODE.fullmatch(raw) or code in names
                or not re.fullmatch(r'[\u3400-\u9fff·]+', name)):
            raise ValueError(f'{year} 代码、名称或重复行异常 {raw}')
        names[code] = name
        entries.append([raw, name])
    if len(names) != item['count'] or entries != sorted(entries):
        raise ValueError(f'{year} 行数或顺序异常')
    for code in names:
        if (official.level(code) == '县级' and code[:4] + '00' not in names
                or len(code) == 9 and code[:6] not in names):
            raise ValueError(f'{year} 缺上级 {code}')
    return dict(item, rows=entries), names


def products(latest, meta):
    tables, notices = load('tables.json'), load('notices.json')
    dates = [item['asOf'] for item in tables]
    if dates != sorted(set(dates)) or dates[-1] != meta['asOf']:
        raise ValueError('名录时点顺序或最新时点异常')
    buf = io.StringIO(newline='')
    writer = csv.writer(buf, lineterminator='\r\n')
    writer.writerow(['asOf', 'rawCode', 'code', 'name', 'level', 'prefecture', 'county',
                     'published', 'checkedOn', 'url'])
    snapshots = []
    for item in tables:
        table, names = snapshot(item)
        snapshots.append(table)
        for raw, name in table['rows']:
            code = normalized(raw)
            level = official.level(code)
            writer.writerow([item['asOf'], raw, code, name, level,
                             names.get(code[:4] + '00', '') if level != '省级' else '',
                             names[code[:6]] if level in ('乡级', '县级') else '',
                             item['published'], item['checkedOn'], item['url']])
    if names != {r['code']: r['name'] for r in latest} or tables[-1]['url'] != meta['url']:
        raise ValueError('最新历史表与当前区划不符')
    for notice in notices:
        validate_source(notice)
        for event in notice['events']:
            approved = event['approved']
            if not event['note'] or not event['area'] or not re.fullmatch(r'\d{4}-\d\d(?:-\d\d)?', approved):
                raise ValueError(event)
            date.fromisoformat(approved + ('-01' if len(approved) == 7 else ''))
    return dict(agency='内蒙古自治区民政厅', tables=snapshots, notices=notices), buf.getvalue().encode('utf-8-sig')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='只读核对民政厅历史名录，不覆盖源文件')
    parser.add_argument('--directory', type=Path, help='使用目录中按年份命名的 HTML，如 2024.html')
    args = parser.parse_args()
    for record in load('tables.json'):
        year = record['asOf'][:4]
        body = ((args.directory / f'{year}.html').read_bytes() if args.directory
                else official.download(record['url']))
        if extract(body) != list(map(tuple, snapshot(record)[0]['rows'])):
            raise SystemExit(f'{year} 名录内容有差异，请人工核实')
        same = hashlib.sha256(body).hexdigest() == record['sha256']
        print(year, record['count'], '原页一致' if same else '名录一致，网页字节变化')
