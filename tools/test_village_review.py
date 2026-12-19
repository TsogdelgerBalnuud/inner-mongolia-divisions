"""Regression checks for name splitting and dated evidence links."""
import csv
import hashlib
import io
import json
import unittest
from collections import Counter
import build
import village_review as vr


class ReviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        files = build.products()
        cls.tables = {name: list(csv.DictReader(io.StringIO(files[f'data/{name}.csv'].decode('utf-8-sig'))))
                      for name in ('village-bilingual', 'town-review', 'town-audit')}
        cls.cohort = json.loads(files['data/town-audit.json'])
        cls.counties = json.loads(files['data/county-review.json'])
        cls.villages = {r['code']: r for r in json.loads(files['data/villages.json'])}
        cls.summary = json.loads(files['data/manifest.json'])['villages']['review']

    def test_town_cohort(self):
        # Sorted codes with zero matches in v2.2.0's county subset of town-review.csv.
        codes = [r['code'] for r in self.cohort]
        self.assertEqual(hashlib.sha256(''.join(sorted(codes)).encode()).hexdigest(),
                         '5f425f1eb32a40c97780bf8f887e05135f1b2a37eed216339c0fbf50775706e5')
        self.assertEqual(len(codes), 280)
        self.assertEqual(sum(r['baseCount'] for r in self.cohort), 3203)
        self.assertEqual(codes, [r['2023统计乡级代码'] for r in self.tables['town-audit']])
        self.assertEqual(self.tables['town-audit'], [r for r in self.tables['town-review'] if r['复查结果']])
        info = self.summary['townAudit']
        self.assertEqual(info['stillZero'] + info['matchedTowns'], len(codes))
        self.assertEqual(info['matchedTowns'] + 528, self.summary['matchedTowns'])
        self.assertEqual(info['fullLists'], sum('fullList' in r for r in self.cohort))
        for row in self.cohort:
            if 'fullList' in row:
                f = row['fullList']
                self.assertEqual(f['count'], len(set(f['names'])))
        example = next(r for r in self.cohort if r['code'] == '150429203')
        self.assertEqual(example['fullList']['count'], 14)
        self.assertLess(example['matchedCount'], 14)
        source = next(d for c in self.counties for d in c['docs'] if d['id'] == example['fullList']['sourceId'])
        self.assertEqual({n['status'] for n in source['names']}, {'同乡简称待核'})
        check = self.villages['152923202200']
        self.assertEqual(check['mapReview']['rank'], 2)
        self.assertNotEqual(check['mapReview']['mn'], check['mnReference']['mn'])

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
                    if n['status'] == '同乡简称待核':
                        self.assertIn(n['shortSuffix'], ('村', '嘎查'))
                        self.assertEqual(n['name'] + n['shortSuffix'], item['placeName'])
                        self.assertFalse(n['matchedCode'])
                    elif n['status'] == '同乡通名待核':
                        self.assertNotIn(key, item['zhEvidence'])
                        self.assertEqual(vr.town_key(n['town']), vr.town_key(item['town']))
                        self.assertIn(item['placeName'], [n['placeName'] + e for e in ('村', '社区')])
                    else:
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
        maps = {c: r['mapReview'] for c, r in self.villages.items() if r['mapReview']}
        self.assertEqual(maps, json.loads(build.read('source/references/onon-checks.json')))
        self.assertEqual(len(maps), 314)
        searches = [q for r in self.villages.values() for q in r.get('mapSearches', [])]
        self.assertEqual((len(searches),len({r['code'] for r in searches})), (92,85))
        for row in self.cohort:
            if row.get('review27'):
                codes = {c for c,r in self.villages.items() if c[:9] == row['code'] and r['kind'] != '居委会'}
                self.assertTrue(codes <= maps.keys())
        y = self.villages['150821402204']
        self.assertEqual(y['mnReference']['mn'], 'ᠶᠦᠩ ᠰᠢᠩ ᠲᠣᠰᠬᠣᠨ')
        self.assertEqual(y['mnReference']['attested'], y['mnReference']['mn'] + '᠎ᠤ')
        self.assertEqual(y['mnReference']['published'], '2021-09-10')
        self.assertEqual(len(y['mapSearches']), 6)
        self.assertIsNone(y['mapReview']['mn'])
        self.assertEqual(y['committeeName'], '永星村委会')
        for c in ('150821402203', '150821402205'):
            self.assertEqual(maps[c]['status'], '旗县吻合')
            self.assertNotEqual(maps[c]['mn'], self.villages[c]['mnReference']['mn'])
            self.assertFalse(self.villages[c]['mnReference']['ime'])
        old = json.loads(build.read('source/references/village-mn.json'))
        self.assertEqual(len(old), 551)
        for code, ref in old.items():
            self.assertEqual(self.villages[code]['mnReference'], ref)
        for code in json.loads(build.read('source/references/local-mn-pending.json')):
            self.assertIsNone(self.villages[code]['mnReference'])

    def test_county_audit_and_towns(self):
        all_towns = self.tables['town-review']
        self.assertEqual(sum(int(t['2023嘎查村数']) for t in all_towns), 11112)
        outside = [t for t in all_towns if t['统计范围'] == '单列统计分组']
        self.assertEqual(sum(int(t['2023嘎查村数']) for t in outside), 71)
        self.assertTrue(all(not t['同乡同名数'] for t in outside))
        towns = [t for t in all_towns if t['统计范围'] == '旗县']
        self.assertEqual(len(towns), self.summary['ruralTowns'])
        self.assertEqual(sum(int(t['同乡同名数']) > 0 for t in towns), self.summary['matchedTowns'])
        self.assertEqual(len({t['2023统计乡级代码'] for t in towns}), len(towns))
        for county in self.counties:
            self.assertEqual(county['audit']['code'], county['code'])
            group = [t for t in towns if t['县级代码'] == county['code']]
            self.assertEqual(len(group), county['townCount'])
            self.assertEqual(sum(int(t['同乡同名数']) for t in group), county['matchedCount'])
            self.assertEqual([t['2023统计乡级名称'] for t in group if t['同乡同名数'] == '0'],
                             county['missingTowns'])
            self.assertEqual(bool(county['listType']), county['scope'] == '整县名单')
        new_left = next(c for c in self.counties if c['code'] == '150726')
        self.assertEqual(new_left['listType'], '历史整表')
        self.assertEqual(new_left['docs'][0]['published'], '2026-03-09')
        self.assertEqual(new_left['docs'][0]['asOf'], '2020-08')
        self.assertEqual(len(new_left['docs'][0]['names']), 55)

    def test_bilingual_evidence(self):
        pairs = self.tables['village-bilingual']
        self.assertEqual(len({p['2023统计代码'] for p in pairs}), len(pairs))
        self.assertEqual(Counter(p['对照方式'] for p in pairs), self.summary['bilingual'])
        for p in pairs:
            r = self.villages[p['2023统计代码']]
            self.assertEqual(r['mnReference']['mn'], p['蒙古文参考'])
            self.assertEqual(r['placeName'], p['地名或检索名'])
            self.assertEqual(r['committeeName'] or '', p['底表机构原称'])
            self.assertNotIn('onon.cn', p['蒙古文网址'])
            if p['中文证据编号']:
                if p['对照方式'] == '同一报道两版（通名待核）':
                    self.assertIn(p['中文证据编号'], r['zhCandidates'])
                    self.assertNotIn(p['中文证据编号'], r['zhEvidence'])
                else:
                    self.assertIn(p['中文证据编号'], r['zhEvidence'])
            else:
                self.assertIn(p['对照方式'], ('仅与统计底表对照', '原文蒙汉对照'))
        self.assertTrue({'石窑沟村','安定壕村'} <= {p['地名或检索名'] for p in pairs if p['对照方式'] == '同一报道两版'})
