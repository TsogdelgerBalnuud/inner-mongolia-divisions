"""只读核对民政厅乡级以上区划表中的中文名称和代码。"""
import argparse
import hashlib
import json
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from http.client import HTTPException
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, build_opener

DATA = Path(__file__).resolve().parents[1] / 'data/full.json'
CODE = re.compile(r'15[0-9]{4}(?:[0-9]{3})?')
STATS = re.compile(r'[（(](?:\d+个?(?:街道|镇|苏木|乡|民族乡|民族苏木)[，,、]?)+[）)]$')
LEVELS = ('省级', '地级', '县级', '乡级')


def check_url(url):
    parts = urlsplit(url)
    if (parts.scheme != 'https' or parts.netloc.lower() != 'mzt.nmg.gov.cn'
            or re.search(r'[\x00-\x20\x7f\\]', url)):
        raise ValueError('仅允许 https://mzt.nmg.gov.cn/ 下的网页')


class OfficialRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def download(url):
    check_url(url)
    with build_opener(OfficialRedirect).open(url, timeout=30) as response:
        return response.read()


class TableRows(HTMLParser):
    """保留单元格边界，合并同一单元格中分散在不同标签下的文本。"""
    def __init__(self):
        super().__init__()
        self.rows = []
        self.row = self.cell = None

    def handle_starttag(self, tag, attrs):
        if tag == 'tr':
            self.row = []
        elif tag in ('td', 'th') and self.row is not None:
            self.cell = []

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag in ('td', 'th') and self.cell is not None:
            self.row.append(''.join(''.join(self.cell).split()))
            self.cell = None
        elif tag == 'tr' and self.row is not None:
            self.rows.append(self.row)
            self.row = self.cell = None


def level(code):
    if len(code) == 9:
        return '乡级'
    if code == '150000':
        return '省级'
    return '地级' if code.endswith('00') else '县级'


def extract(page):
    parser = TableRows()
    parser.feed(page.decode('utf-8-sig'))
    parser.close()
    records = {}
    for cells in parser.rows:
        codes = [text for text in cells if CODE.fullmatch(text)]
        if not codes:
            continue
        if len(cells) != 2 or len(codes) != 1:
            raise ValueError(f'无法识别区划行 {cells}')
        code = codes[0]
        name = STATS.sub('', cells[1] if cells[0] == code else cells[0])
        if not name or not re.fullmatch(r'[\u3400-\u9fff·]+', name):
            raise ValueError(f'{code} 名称格式异常 {name!r}')
        # 现版网站为桌面和移动端各展示一份表。
        if records.setdefault(code, name) != name:
            raise ValueError(f'同码异名 {code} {records[code]} / {name}')
    if not records:
        raise ValueError('未提取到区划表，请检查网页内容和表格格式')
    counts = Counter(map(level, records))
    for row in parser.rows:
        for key, number in re.findall(r'([地县乡]级)行政区划(\d+)个', ''.join(row)):
            if counts[key] != int(number):
                raise ValueError(f'{key}提取 {counts[key]} 条，网页统计 {number} 条')
    return records


def check_complete(records, expected):
    counts = Counter(map(level, records))
    for key in LEVELS:
        # 新版总数可以变化。大幅减少时先检查页面是否被截断。
        if counts[key] < expected[key] * 0.9:
            raise ValueError(f'{key}仅提取 {counts[key]} 条，不足本地条数的 90%，请核查完整性')
    for code in records:
        parent = code[:6] if len(code) == 9 else code[:4] + '00'
        if level(code) in ('乡级', '县级') and parent not in records:
            raise ValueError(f'{code} 缺少上级代码 {parent}')
    print('网页去重后共', len(records), '条，' + '，'.join(f'{k} {counts[k]}' for k in LEVELS))


def differences(old, new):
    for code in sorted(new.keys() - old.keys()):
        yield f'新增 {code} {new[code]}'
    for code in sorted(old.keys() - new.keys()):
        yield f'撤销候选 {code} {old[code]}'
    for code in sorted(new.keys() & old.keys()):
        if new[code] != old[code]:
            yield f'改名 {code} {old[code]} → {new[code]}'


def main(argv=None):
    parser = argparse.ArgumentParser(
        description=__doc__ + '默认访问 data/full.json 中所列的民政厅页面。',
        epilog='退出码 0 表示名称和代码一致，1 表示有差异，2 表示无法完成核对。')
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--html', type=Path, help='读取本地 UTF-8 HTML 文件，全程离线')
    group.add_argument('--url', help='指定新版民政厅完整名录的 HTTPS 地址')
    args = parser.parse_args(argv)
    try:
        doc = json.loads(DATA.read_bytes())
        meta = doc['source']
        old = {r['code']: r['name'] for r in doc['records']}
        if len(old) != len(doc['records']) or Counter(map(level, old)) != meta['levels']:
            raise ValueError('data/full.json 代码重复或与本地层级统计不符')
        url = args.url or meta['url']
        print('比对来源', args.html or url)
        page = args.html.read_bytes() if args.html else download(url)
        digest = hashlib.sha256(page).hexdigest()
        same = digest == meta['referencePageSHA256']
        print('网页 SHA-256', digest, '与参考快照一致' if same else '与参考快照不同')
        new = extract(page)
        check_complete(new, meta['levels'])
        changes = list(differences(old, new))
        if changes:
            print(*changes, sep='\n')
            print('代码变化可能涉及重新编码或隶属调整，请核实撤销候选。')
            return 1
        print('中文名称和区划代码与本地数据一致。')
        return 0
    except (OSError, HTTPException, ValueError, KeyError, TypeError) as exc:
        print(f'核对失败，{exc}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
