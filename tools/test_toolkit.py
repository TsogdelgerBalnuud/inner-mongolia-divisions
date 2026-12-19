"""Recheck scope, original names and Rime key coverage."""
import csv
import hashlib
import io
import json
import unittest
import zipfile

import build


class ToolkitTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files = build.products()

    def csv(self, name):
        return list(csv.DictReader(io.StringIO(self.files['data/' + name + '.csv'].decode('utf-8-sig'))))

    def test_cohort(self):
        rows = json.loads(self.files['data/town-recheck.json'])
        codes = [r['code'] for r in rows]
        self.assertEqual(hashlib.sha256(''.join(sorted(codes)).encode()).hexdigest(),
                         '5db020d98a7e4acb11c1093c06f7597ae688b5ea9034ab4c8ace4bdc67e808fd')
        self.assertEqual(codes, [r['2023统计乡级代码'] for r in self.csv('town-recheck')])
        places = self.csv('town-places')
        self.assertEqual(len(places), 440)
        self.assertEqual(len({r['2023统计代码'] for r in places}), 440)
        for t in rows:
            group = [r for r in places if r['2023统计代码'].startswith(t['code'])]
            self.assertEqual(len(group), t['baseCount'])
            self.assertEqual(sum(r['同乡同名含历史'] == '是' for r in group), t['matchedCount'])
            self.assertEqual(sum(bool(r['蒙古文参考']) for r in group), t['mnCount'])
            self.assertEqual(t['recentGovCodes'],
                             [r['2023统计代码'] for r in group if r['2024起发布政府网页同乡同名'] == '是'])
            for f in t.get('otherLists', []):
                self.assertEqual(len(set(f['names'])), f['count'])
        self.assertEqual(len(next(r for r in rows if r['code'] == '150223103')['mnList']['names']), 3)
        self.assertEqual(sum(len(t.get('farmGroups', {}).get('groups', [])) for t in rows), 32)

    def test_followup(self):
        towns = json.loads(self.files['data/town-followup.json'])
        codes = [r['code'] for r in towns]
        self.assertEqual(hashlib.sha256(''.join(sorted(codes)).encode()).hexdigest(),
                         '364333773dafbfd5c793a887e842c2ff526e5201aae25474772ddae9c4448ba1')
        self.assertEqual(codes, [r['2023统计乡级代码'] for r in self.csv('town-followup')])
        rows = self.csv('places-followup')
        self.assertEqual(len(rows), 214)
        self.assertEqual(len({r['2023统计代码'] for r in rows}), len(rows))
        for t in towns:
            group = [r for r in rows if r['2023统计代码'].startswith(t['code'])]
            self.assertEqual(len(group), t['baseCount'])
            self.assertEqual(sum(bool(r['严格编号']) for r in group), t['matchedCount'])
            self.assertEqual(sum(bool(r['蒙古文参考']) for r in group), t['mnCount'])
            self.assertEqual([r['2023统计代码'] for r in group if r['2024起发布政府网页同乡同名'] == '是'],
                             t['recentGovCodes'])
        rf = {r['地名或检索名']: r for r in rows if r['2023统计代码'].startswith('150821402')}
        self.assertEqual(set(rf), {'荣丰村','先锋村','迎丰村','荣义村','永星村','义丰村'})
        self.assertEqual(rf['先锋村']['另署乡名'], '隆兴昌镇')
        self.assertEqual(rf['荣丰村']['另署乡名'], '')
        self.assertTrue(rf['荣丰村']['另署乡名网址'])
        self.assertFalse(any(r['严格编号'] for r in rf.values()))
        self.assertEqual({k for k,r in rf.items() if r['蒙古文参考']},set(rf))
        self.assertEqual(sum(bool(r['乡名异写候选编号']) for r in rf.values()), 6)
        self.assertEqual({k for k, r in rf.items() if r['ONON地图写法']}, {'荣义村','义丰村'})
        exact = [r for r in rows if r['严格编号']]
        self.assertEqual([(r['地名或检索名'], r['严格资料时点']) for r in exact], [('赛湖洞嘎查村','2023-11')])
        self.assertFalse(any(t['recentGovCodes'] for t in towns))

    def test_revisit(self):
        towns = json.loads(self.files['data/town-revisit.json'])
        codes = [t['code'] for t in towns]
        self.assertEqual(hashlib.sha256(''.join(sorted(codes)).encode()).hexdigest(),
                         '6dc426a6a7c0bac23a29e5905ccf5ea63470614974d6f088ee3a7522564e8bd6')
        self.assertEqual(codes, [r['2023统计乡级代码'] for r in self.csv('town-revisit')])
        self.assertTrue(all(t['review27'] == '2.7.0' for t in towns))
        self.assertEqual(sum(t['mnCount'] for t in towns), 103)
        ma = next(r['mnList'] for r in towns if r['code'] == '150223107')
        self.assertEqual((ma['count'], len(ma['attestedNames'])), (7, 8))
        self.assertEqual(len(self.csv('onon-revisit')), 92)
        rows = self.csv('places-revisit')
        self.assertEqual(len(rows), 207)
        self.assertEqual(rows, [r for r in self.csv('places-followup') if r['2023统计代码'][:9] in codes])
        sheets = {t['code']: t.get('fullList') for t in towns}
        rf = sheets['150821402']
        self.assertEqual((rf['asOf'], rf['published']), ('2022', '2026-07-23'))
        self.assertEqual(rf['names'], '迎丰村 荣义村 永星村 先锋村 荣丰村 义丰村'.split())
        self.assertEqual(sheets['150625200']['count'], 12)
        self.assertEqual(len(sheets['150625200']['sourceTowns']), 2)
        self.assertTrue(all(t.get('review26') == '2.6.0' for t in towns))
        for t in towns:
            group = [r for r in rows if r['2023统计代码'].startswith(t['code'])]
            self.assertEqual(sum(bool(r['蒙古文参考']) for r in group), t['mnCount'])

    def test_trace_112(self):
        review = json.loads(self.files['data/trace-112.json'])
        flat = self.csv('trace-112')
        items = review['items']
        codes = [r['code'] for r in items]
        self.assertEqual(review['baseline'], '2.7.0')
        self.assertEqual(codes, [r['2023统计代码'] for r in flat])
        self.assertEqual(hashlib.sha256(''.join(codes).encode()).hexdigest(),
                         '8363159a569f841e5c728b99ae026826016eb5658f04f449375ce2f689b66211')
        by_code = {r['code']: r for r in json.loads(self.files['data/villages.json'])}
        self.assertEqual(set(codes), {c for c, r in by_code.items() if r.get('trace28')})
        self.assertEqual(sum(bool(r['mnReference']) for r in items), 8)
        self.assertEqual({r['code'] for r in items if r['mapMn']},
                         {'150822404200', '150822404202', '150822404205'})
        for r, row in zip(items, flat):
            original = by_code[r['code']]
            self.assertEqual(original['mnReference'], r['mnReference'])
            self.assertEqual(row['蒙古文参考'], (original['mnReference'] or {}).get('mn', ''))
            self.assertEqual(row['资料网址'].split(' | '), r['urls'])
            self.assertEqual(row['网页发布日期（按网址顺序）'].split(' | '),
                             [review['sources'][u]['published'] or '未注明' for u in r['urls']])
            self.assertIsNone(r['mapPublished'])
            if r['mapMn']:
                self.assertFalse(r['mnReference'])
                self.assertIn('分场', r['mapQuery'])
        self.assertIsNone(by_code['150822401206']['placeName'])
        for code in ['152524100201', '152524100205']:
            ref = by_code[code]['mnReference']
            self.assertEqual(ref['form'], '专名参考')
            self.assertTrue(ref['attested'].endswith('ᠳᠤ'))
            self.assertNotIn('ᠭᠠᠴᠠ', ref['mn'])

    def test_picker_zip(self):
        with zipfile.ZipFile(io.BytesIO(self.files['data/diming-picker.zip'])) as bundle:
            self.assertIsNone(bundle.testzip())
            names = bundle.namelist()
            self.assertEqual(len(names), len(set(names)))
            for field in ['dataset.js','index.wxml','index.wxss','index.js','model.js','index.json']:
                name, = [path for path in names if path.endswith('components/diming-picker/' + field)]
                if field == 'dataset.js':
                    self.assertEqual(bundle.read(name), self.files['miniprogram/components/diming-picker/dataset.js'])

    def test_rime(self):
        items = self.csv('ime')
        self.assertEqual(len(items), 15053)
        self.assertEqual(len({r['代码'] for r in items}), len(items))
        villages = {r['code']: r for r in json.loads(self.files['data/villages.json'])}
        for r in items:
            if r['代码'] in villages:
                v = villages[r['代码']]
                self.assertEqual(r['地名'], v['placeName'])
                mn = v['mnReference'] or {}
                self.assertEqual(r['蒙古文输出'], mn['mn'] if mn.get('form') == '含通名' and mn.get('ime', True) else '')
                if r['代码'] == '150625200211':
                    self.assertEqual(r['蒙古文依据范围'], '同名归属待复核')
                if r['代码'] == '150223213206':
                    self.assertEqual(r['蒙古文输出'], '')
                    self.assertEqual(r['蒙古文依据范围'], '转写待复核')
            if r['蒙古文输出']:
                self.assertTrue(r['蒙古文参考'])
                self.assertNotIn('onon.cn', r['蒙古文参考'])
        with zipfile.ZipFile(io.BytesIO(self.files['data/diming-rime.zip'])) as z:
            for name, field in [('diming', '蒙古文输出'), ('diming_zh', '地名')]:
                self.assertIn('dictionary: ' + name, z.read(name + '.schema.yaml').decode())
                rows = z.read(name + '.dict.yaml').decode().split('\n...\n')[1].splitlines()
                self.assertEqual(len(set(rows)), len(rows))
                self.assertEqual(set(rows), {r[field] + '\t' + r[key] for r in items if r[field]
                                             for key in ('全拼键', '首字母键')})
