"""只读检查民政厅两栏、蒙古文区划原文及来源链接，标准输出为 JSON。"""
import argparse
import hashlib
import io
import json
import re
from collections import Counter
from contextlib import redirect_stdout
from datetime import date, datetime, timedelta, timezone
from html.parser import HTMLParser
from http.client import HTTPException
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

if __package__:
    from . import check_official as official
else:
    import check_official as official

BEIJING = timezone(timedelta(hours=8))
LIMIT = 4 * 1024 * 1024
ERRORS = (OSError, HTTPException, ValueError, TypeError, KeyError)
# 仅摘要来自 2026-12-19 复查的公告首页目录和蒙古文正文。更新前请人工检查。
NOTICE_SHA256 = '232cd4ec0dd7fd0ee113d48e39f277494ad8ef6799ed3bb5e015fe3b58d9797f'
MONGOLIAN_SHA256 = 'c4d769da1b47fdc419c060d136d2bf054c142dc507547232fbc916c546bfe942'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def host(url):
    """只抽查本项目使用的政府和开放数据站点。禁止跨主机重定向。"""
    p = urlsplit(url)
    h = p.hostname or ''
    if (p.scheme not in ('https', 'http') or p.netloc.lower() != h or
            not re.fullmatch(r'[a-z0-9.-]+', h) or re.search(r'[\x00-\x20\x7f\\]', url) or
            not (h.endswith('.gov.cn') or h in ('www.wikidata.org', 'www.openstreetmap.org'))):
        raise ValueError('站点不在抽查范围')
    return h


class SameSite(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if host(newurl) != host(req.full_url) or (req.type == 'https' and urlsplit(newurl).scheme != 'https'):
            raise ValueError('重定向到其他站点或降级链接，需人工核实')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url, sample=False):
    host(url)
    req = Request(url, headers={'User-Agent': 'InnerMongoliaDivisions/1.2 (+https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions)'})
    with build_opener(SameSite).open(req, timeout=15) as response:
        content = response.read(2048 if sample else LIMIT + 1)
        if not content.strip() or len(content) > LIMIT or response.status != 200:
            raise ValueError(f'HTTP {response.status}，空响应、不完整或正文过大')
        return content


class Page(HTMLParser):
    """民政厅正文链接及日期位于同一 li，蒙古文正文位于 p。"""
    def __init__(self, data):
        super().__init__()
        self.items, self.paragraphs = [], []
        self.li = self.p = self.anchor = None
        self.feed(data.decode('utf-8-sig'))
        self.close()

    def handle_starttag(self, tag, attrs):
        props = dict(attrs)
        if tag == 'li':
            self.li = []
            self.anchor = None
        elif tag == 'a' and self.li is not None and props.get('href'):
            self.anchor = (props['href'], props.get('title'))
        elif tag == 'p':
            self.p = []

    def handle_data(self, text):
        if self.li is not None:
            self.li.append(text)
        if self.p is not None:
            self.p.append(text)

    def handle_endtag(self, tag):
        if tag == 'li' and self.li is not None:
            if self.anchor:
                href, title = self.anchor
                text = ''.join(self.li).strip()
                dates = re.findall(r'\d{4}-\d{2}-\d{2}', text)
                if dates:
                    name = ''.join((title or text.replace(dates[-1], '')).split())
                    self.items.append((dates[-1], name, href))
            self.li = self.anchor = None
        if tag == 'p' and self.p is not None:
            text = ' '.join(''.join(self.p).split())
            if re.search(r'[\u1820-\u1842]', text):
                self.paragraphs.append(text)
            self.p = None


def directory(data, url):
    found = {}
    for d, title, href in Page(data).items:
        target = urljoin(url, href)
        if not target.startswith(url) or target == url:
            continue
        official.check_url(target)
        found[target] = dict(url=target, title=title, published=date.fromisoformat(d).isoformat())
    if not found:
        raise ValueError('未识别到带日期的栏目文章，请核实网站格式')
    return sorted(found.values(), key=lambda a: a['published'], reverse=True)


def directory_hash(items):
    return digest(json.dumps(items, sort_keys=True, ensure_ascii=False).encode())


def mongolian_text(data):
    text = '\n'.join(Page(data).paragraphs)
    if len(re.findall(r'[\u1820-\u1842]', text)) < 500:
        raise ValueError('蒙古文区划正文未识别或不完整')
    return text


def samples(rows, count, month, skip):
    """按政府、Wikidata、OSM 分组轮换抽查，每组先按网址去重。"""
    groups = [set(), set(), set()]
    for row in rows:
        for ref in row['sources']:
            url = ref.get('url')
            if not url or url in skip or ref.get('excluded'):
                continue
            try:
                h = host(url)
            except ValueError:
                continue
            groups[1 if h == 'www.wikidata.org' else 2 if h == 'www.openstreetmap.org' else 0].add(url)
    ordered = []
    for group in groups:
        if group:
            values = sorted(group)
            start = month * max(1, count // 3) % len(values)
            ordered.append(values[start:] + values[:start])
    return [g[i] for i in range(count) for g in ordered if i < len(g)][:count]


def run(doc, upstream, count=6, *, get=fetch, now=None):
    now = now or datetime.now(BEIJING)
    meta, rows = doc['source'], doc['records']
    cn = upstream['chineseRoster']
    report = dict(checkedAt=now.isoformat(timespec='seconds'), asOf=meta['asOf'], version=meta['version'],
                  checks=[], changes=[], unavailable=[])
    checks, changes, unavailable = (report[k] for k in ('checks', 'changes', 'unavailable'))

    def check(task, url, action):
        context = dict(task=task, url=url)
        try:
            info = action(url)
            checks.append({**context, **info})
            return info
        except ERRORS as exc:
            unavailable.append({**context, 'error': str(exc)[:350]})
            return None

    def index(url):
        official.check_url(url)
        articles = directory(get(url), url)
        found = [a for a in articles if '乡级以上' in a['title'] and '区划' in a['title'] and '代码' in a['title']]
        if not found:
            raise ValueError('栏目中未识别到乡级以上区划表')
        latest = found[0]
        for item in articles:
            if item['url'] != meta['url'] and item['published'] >= meta['published']:
                changes.append({'task': '栏目新增或同日更新，核实是否为新版', **item})
        if latest['published'] < meta['published']:
            raise ValueError('栏目返回的最新完整表早于基准，可能为过期页面')
        if latest['url'] == meta['url'] and latest['published'] != meta['published']:
            changes.append({'task': '原表发布日期变化', **latest})
        return dict(latest=latest, articles=len(articles))

    def roster(url):
        official.check_url(url)
        old = {r['code']: r['name'] for r in rows}
        if len(old) != len(rows) or Counter(map(official.level, old)) != meta['levels']:
            raise ValueError('本地名录数量不符或有重复代码')
        page = get(url)
        new = official.extract(page)
        with redirect_stdout(io.StringIO()):
            official.check_complete(new, meta['levels'])
        diff = list(official.differences(old, new))
        if diff:
            changes.append(dict(task='中文名或代码差异', url=url, differences=diff))
        sha = digest(page)
        if url == meta['url'] and sha != meta['referencePageSHA256']:
            changes.append(dict(task='原表网页摘要变化，可能仅为模板变动', url=url, sha256=sha))
        return dict(count=len(new), differences=len(diff), sha256=sha)

    def notices(url):
        official.check_url(url)
        items = directory(get(url), url)
        sha = directory_hash(items)
        if sha != NOTICE_SHA256:
            changes.append(dict(task='变更公告首页条目变化', url=url, sha256=sha, items=items))
        return dict(articles=len(items), latest=items[0], sha256=sha)

    def mongolian(url):
        if host(url) != 'mgl.nmg.gov.cn' or not url.startswith('https://'):
            raise ValueError('蒙古文区划页地址异常')
        text = mongolian_text(get(url))
        sha = digest(text.encode())
        refs = [(r['code'], s['mn']) for r in rows for s in r['sources']
                if s['kind'] == '自治区区划' and s['url'] == url]
        if not refs:
            raise ValueError('没有可核对的自治区区划摘录，请检查基准链接')
        missing = [c for c, n in refs if ' '.join(n.split()) not in text]
        if sha != MONGOLIAN_SHA256 or missing:
            changes.append(dict(task='蒙古文正文或摘录变化，需人工核实', url=url, sha256=sha, missingCodes=missing))
        return dict(excerpts=len(refs), found=len(refs) - len(missing), sha256=sha)

    found = check('民政厅区划地名栏目', cn['indexUrl'], index)
    check('基准区划表', meta['url'], roster)
    if found and found['latest']['url'] != meta['url']:
        check('最新区划表候选', found['latest']['url'], roster)
    check('变更公告栏目', cn['announcementsUrl'], notices)
    check('自治区政府蒙古文区划页', meta['mongolianSource'], mongolian)
    month = now.year * 12 + now.month - 1
    sample = samples(rows, count, month, {item['url'] for item in checks + unavailable})
    for link in sample:
        check('来源抽样，仅检查可访问性', link, lambda u: {'bytesRead': len(get(u, sample=True))})
    report['sampled'] = len(sample)
    report['exitCode'] = 2 if unavailable else 1 if changes else 0
    return report


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, epilog='退出码 0 已检项无差异，1 有差异，2 检查不完整。')
    parser.add_argument('--sample', type=int, default=6, help='轮换抽查的出处网址数，0 可禁用，最大 30')
    args = parser.parse_args(argv)
    if not 0 <= args.sample <= 30:
        parser.error('--sample 仅接受 0 到 30')
    try:
        data = official.DATA
        report = run(json.loads(data.read_bytes()), json.loads((data.parents[1] / 'upstream.json').read_bytes()), args.sample)
    except ERRORS as exc:
        report = dict(checkedAt=datetime.now(BEIJING).isoformat(timespec='seconds'), asOf=None, version=None,
                      checks=[], changes=[], unavailable=[dict(task='读取本地基准', error=str(exc)[:350])], exitCode=2)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return report['exitCode']


if __name__ == '__main__':
    raise SystemExit(main())
