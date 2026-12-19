"""只读核对村级地方政府蒙古文证据的原页摘要。默认不联网。"""
import argparse
import hashlib
import json
import re
import time
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, build_opener

SOURCE = Path(__file__).resolve().parents[1] / 'source/references/local-mn.json'


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)


class SameHost(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(req.full_url).hostname != urlsplit(newurl).hostname:
            raise ValueError('跨站重定向，需重新核实链接')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def check(data, group):
    digest = hashlib.sha256(data).hexdigest()
    parser = Text()
    parser.feed(data.decode('utf-8', 'replace'))
    body = ' '.join(' '.join(parser.parts).split())
    for code, ref in group:
        if digest != ref['pageSha256']:
            raise ValueError(f'{code} 页面内容有变化，需复看日期和名称')
        if ref['encoding'] == 'Unicode':
            original = ref.get('attested') or ref.get('original') or ref['mn']
            if ' '.join(original.split()) not in body:
                raise ValueError(f'{code} 未在页面文字中找到原写法')


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument('--directory', type=Path, help='读取网页原始字节，文件名为网址的 SHA-256 前 15 位')
    mode.add_argument('--online', action='store_true', help='依次请求来源表中列出的政府网页')
    ap.add_argument('--code', default='', help='限定统计代码前缀')
    args = ap.parse_args()
    groups = defaultdict(list)
    for code, ref in json.loads(SOURCE.read_text(encoding='utf-8')).items():
        if code.startswith(args.code):
            groups[ref['url']].append((code, ref))
    audits = json.loads(SOURCE.with_name('town-audit.json').read_text(encoding='utf-8'))
    for item in audits:
        sheet = item.get('mnList')
        if sheet and 'names' in sheet and item['code'].startswith(args.code):
            for name in sheet['names']:
                groups[sheet['url']].append((item['code'], dict(sheet, mn=name)))
    if not groups:
        ap.error('没有符合条件的地方政府蒙古文来源')
    errors = 0
    opener = build_opener(SameHost)
    for url, group in groups.items():
        try:
            if not re.fullmatch(r'https?://[a-z0-9.-]+\.gov\.cn/[^\s]+', url):
                raise ValueError('非政府原网页')
            if args.directory:
                data = (args.directory / hashlib.sha256(url.encode()).hexdigest()[:15]).read_bytes()
            else:
                time.sleep(0.6)
                with opener.open(url, timeout=15) as response:
                    data = response.read(2_500_001)
            check(data, group)
        except (OSError, ValueError) as exc:
            errors += 1
            print(url, exc)
    print(f'检查 {len(groups)} 页，{errors} 页需复查。旧字形页面仅核摘要，文字转写仍需人工核对。')
    return int(bool(errors))


if __name__ == '__main__':
    raise SystemExit(main())
