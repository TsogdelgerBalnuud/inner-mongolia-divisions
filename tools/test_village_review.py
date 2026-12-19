"""Regression checks for name splitting and dated evidence links."""
import json
import unittest
from collections import Counter
import build
import village_review as vr


class ReviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        files = build.products()
        cls.counties = json.loads(files['data/county-review.json'])
        cls.villages = {r['code']: r for r in json.loads(files['data/villages.json'])}
        cls.summary = json.loads(files['data/manifest.json'])['villages']['review']

    def test_committee_splitting(self):
        for raw, expected in [('一家村村民委员会', '一家村'), ('公主府社区居委会', '公主府社区'),
                              ('长安村委会', '长安村'), ('甲嘎查村委员会', '甲嘎查'),
                              ('甲嘎查委会', '甲嘎查'), ('甲嘎查人民委员会', '甲嘎查'),
                              ('嘎查甸子村委会', '嘎查甸子村'), ('甲嘎查村民委员会', '甲嘎查')]:
            self.assertEqual(vr.split_name(raw), (expected, raw, '机构名拆分'))
        for raw in ['甲嘎查村', '甲嘎查社区', '甲嘎查', '一家村']:
            self.assertEqual(vr.split_name(raw), (raw, None, '底表原载'))
        self.assertEqual(vr.split_name('良种场社区筹备处')[:2], ('良种场社区', None))
        self.assertEqual(vr.split_name('机械生产队')[:2], (None, None))

    def test_refuse_ambiguous_matches(self):
        a = dict(code='1', town='红旗街道')
        b = dict(code='2', town='西镇')
        self.assertEqual(vr.compare(dict(town='红旗街道办事处'), [a, b]), ('同乡同名', '1', None))
        self.assertEqual(vr.compare(dict(town='西镇'), [a]), ('仅县内同名', None, '1'))
        self.assertEqual(vr.compare(dict(town=''), [a, b]), ('同名待分辨', None, None))
        self.assertEqual(vr.compare(a, [a, a]), ('同名待分辨', None, None))
        self.assertEqual(vr.compare(a, [a], True), ('仅线索', None, None))

    def test_source_links(self):
        self.assertEqual(len(self.counties), 103)
        self.assertEqual(sum(c['matchedCount'] for c in self.counties), self.summary['matchedRural'])
        counts = Counter()
        reverse = set()
        for county in self.counties:
            for d in county['docs']:
                for i, n in enumerate(d['names'], 1):
                    counts[n['status']] += 1
                    key = f"{d['id']}:{i}"
                    code = n['matchedCode'] or n['candidateCode']
                    if not code:
                        continue
                    item = self.villages[code]
                    self.assertEqual(code[:6], county['code'])
                    self.assertEqual(n['placeName'], item['placeName'])
                    field = 'zhEvidence' if n['matchedCode'] else 'zhCandidates'
                    self.assertIn(key, item[field])
                    reverse.add(key)
                    if n['matchedCode']:
                        self.assertEqual(vr.town_key(n['town']), vr.town_key(item['town']))
        self.assertEqual(counts, self.summary['status'])
        self.assertEqual(reverse, {k for r in self.villages.values() for k in r['zhEvidence'] + r['zhCandidates']})

    def test_historical_vs_observed(self):
        row = self.villages['150303104240']
        self.assertEqual(row['town'], '巴音陶亥镇')
        self.assertFalse(row['zhEvidence'])
        self.assertTrue(row['zhCandidates'])
        self.assertTrue(all(v['committeeName'] is None or v['committeeName'] == v['name']
                            for v in self.villages.values()))
        self.assertTrue(all(o['evidence'] in v['zhEvidence'] for v in self.villages.values()
                            for o in v['observedCommittees']))

    def test_mongolian_sources(self):
        row = self.villages['150207202201']
        self.assertEqual(row['mapReview']['status'], '不采用')
        self.assertEqual(row['mnReference']['kind'], '地方政府蒙古文用例')
        self.assertIsNone(row['committeeName'])
        self.assertEqual(sum(bool(r['mapReview']) for r in self.villages.values()), 57)
        old = json.loads(build.read('source/references/village-mn.json'))
        self.assertEqual(len(old), 551)
        for code, ref in old.items():
            self.assertEqual(self.villages[code]['mnReference'], ref)
        for code in json.loads(build.read('source/references/local-mn-pending.json')):
            self.assertIsNone(self.villages[code]['mnReference'])
