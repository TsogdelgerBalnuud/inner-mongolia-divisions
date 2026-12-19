"""The v2.8 gap list stays fixed as new evidence is recorded."""
import csv
import hashlib
import json
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class ResearchTests(unittest.TestCase):
    def test_cohort(self):
        raw = (ROOT / 'data/research-106.json').read_text(encoding='utf-8')
        report = json.loads(raw)
        self.assertNotRegex(raw, r'/Users/|/private/tmp/|/tmp/|api_key|Authorization:|sk-[a-zA-Z0-9]{20}')
        items = report['items']
        self.assertEqual(len(items), 106)
        self.assertEqual(hashlib.sha256(''.join(sorted(items)).encode()).hexdigest(),
                         'c0095b0fd0453276fa023f045ce8e60b6f5df9b463b6b2f858f4c7c3e99fffce')
        self.assertEqual([sum(r[k] for r in items.values()) for k in ('search','openPage','find')],
                         [348, 474, 8])
        with (ROOT / 'data/research-106.csv').open(encoding='utf-8-sig', newline='') as f:
            rows = list(csv.DictReader(f))
        self.assertEqual([r['统计代码'] for r in rows], sorted(items))
        for row in rows:
            r = items[row['统计代码']]
            self.assertTrue(r['note'] and r['query'] and r['traceUrls'])
            self.assertEqual(row['蒙古文参考'], (r['reference'] or {}).get('mn', ''))
            self.assertEqual(row['本轮查阅日'], report['checkedOn'])
            if r['reference']:
                self.assertTrue(row['对读链接'] and row['对读网页日期'])
        for source in report['sources'].values():
            self.assertRegex(source['url'], '^https?://')
            self.assertTrue(source['title'] and source['locator'])
        current = {r['code']: r.get('mnReference') for r in json.loads((ROOT/'data/villages.json').read_bytes())}
        additions = {'150102403201','150625200209'}
        self.assertEqual({c for c,r in items.items() if r['reference']}, additions)
        self.assertEqual(set(report['beyondCohort']), {'150102101202','150102101206','150102101207','150102101210'})
        with (ROOT/'data/ime.csv').open(encoding='utf-8-sig', newline='') as f:
            output = {r['代码']: r['蒙古文输出'] for r in csv.DictReader(f)}
        for c in additions.union(report['beyondCohort']):
            ref = current[c]
            self.assertTrue(ref['signHold'] and not ref['ime'])
            self.assertFalse(output[c])
            self.assertIn('.gov.cn/', ref['url'])
            self.assertLessEqual(ref['published'], ref['retrieved'])
            self.assertRegex(ref['pageSha256'], r'^[0-9a-f]{64}$')
            if c in items:
                self.assertEqual(ref, items[c]['reference'])

    def test_directory(self):
        directory = (ROOT / 'docs/tools.html').read_text(encoding='utf-8')
        links = re.findall(r'href="\./([a-z]+\.html(?:#[a-z]+)?)"', directory)
        self.assertEqual(len(set(links)), 15)
        for link in links:
            self.assertTrue((ROOT/'docs'/link.split('#')[0]).is_file(), link)
