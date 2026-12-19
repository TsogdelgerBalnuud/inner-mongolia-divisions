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
                self.assertEqual(r['蒙古文输出'], mn['mn'] if mn.get('form') == '含通名' else '')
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
