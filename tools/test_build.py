"""Offline build checks. Run from the repository root with unittest discover."""
import copy
import csv
import io
import json
import re
import unittest

import build


class BuildTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files = build.products()
        cls.doc = json.loads(cls.files['data/full.json'])
        cls.meta = cls.doc['source']
        cls.rows = {r['code']: r for r in cls.doc['records']}

    def test_exports(self):
        simple = json.loads(self.files['data/names.json'])
        csv_rows = list(csv.DictReader(io.StringIO(self.files['data/names.csv'].decode('utf-8-sig'))))
        self.assertEqual(len(csv_rows), len(self.rows))
        self.assertEqual(len(simple), len(self.rows))
        for a, b in zip(simple, csv_rows):
            r = self.rows[a['code']]
            for field in build.FIELDS:
                self.assertEqual(a[field], r[field])
                self.assertEqual(b[field], r[field] or '')
            self.assertEqual(b['sourceUrl'], r['sources'][r['sourceIndex']]['url'] or '')
            self.assertEqual(b['reviewReason'], r['reviewReason'])
        match = re.search(r'id="data" type="application/json">(.*?)</script>', self.files['docs/index.html'].decode(), re.S)
        self.assertEqual(json.loads(match[1]), self.doc)

    def test_bad_edits_are_rejected(self):
        item = self.rows['150000']
        for change in ({'sourceIndex': -1}, {'governmentMatchIndex': 1}, {'parentCode': '150000'},
                       {'mn': item['mn'].replace(' ', '  ')}, {'mn': item['mn'].replace('᠎', ' ')},
                       {'reviewReason': ''}, {'name': '=1+1'}, {'edited': True}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                build.validate_record({**item, **change}, self.meta)
        r = copy.deepcopy(item)
        r['sources'][r['sourceIndex']]['excluded'] = True
        with self.assertRaises(ValueError):
            build.validate_record(r, self.meta)

    def test_review_and_namesakes(self):
        queue = json.loads(self.files['data/review.json'])
        self.assertEqual({r['code'] for r in queue}, {c for c, r in self.rows.items() if r['reviewFlags']})
        for r in self.rows.values():
            urls = [s['url'] for s in r['sources'] if s['url'] and not s.get('excluded')]
            self.assertEqual('缺公开全称' in r['reviewFlags'], not urls)
        pairs = json.loads(self.files['data/homonyms.json'])
        self.assertTrue(any(g['sameParent'] and '150502108' in g['codes'] for g in pairs['mn']))

    def test_new_evidence(self):
        self.assertEqual(self.rows['150403102']['mn'], 'ᠮᠤᠬᠤᠷ ᠭᠣᠣᠯ ᠪᠠᠯᠭᠠᠰᠤ')
        r = self.rows['150102002']
        self.assertNotIn('缺公开全称', r['reviewFlags'])
        self.assertEqual(r['sources'][r['governmentIndex']]['published'], '2026-07-02')
        self.assertTrue(any(s['kind'] == 'ONON 地图' for s in r['sources']))

    def test_tree_and_versions(self):
        records = json.loads(self.files['data/names.json'])
        index = json.loads(self.files['data/code-map.json'])
        self.assertEqual(index, {r['code']: r for r in records})
        queue = json.loads(self.files['data/tree.json'])
        self.assertEqual([r['code'] for r in queue], ['150000'])
        seen = set()
        while queue:
            r = queue.pop()
            children = r.pop('children')
            self.assertTrue(all(ch['parentCode'] == r['code'] for ch in children))
            self.assertNotIn(r['code'], seen)
            self.assertEqual(index[r['code']], r)
            seen.add(r['code'])
            queue.extend(children)
        self.assertEqual(seen, index.keys())
        delta = json.loads(self.files['data/changes.json'])
        self.assertEqual(delta['version'], self.meta['version'])
        self.assertTrue(any(d['code'] == '150403102' and 'mn' in d['fields'] for d in delta['records']))
        refs = json.loads(self.files['data/aliases.json'])
        for a in refs:
            self.assertIn(a, self.rows[a['code']]['aliases'])

    def test_evidence(self):
        self.assertEqual(self.rows['150104009']['governmentMatchIndex'], 0)
        self.assertIsNone(self.rows['150621111']['governmentMatchIndex'])
        self.assertEqual(self.rows['150621111']['mn'], 'ᠪᠠᠢ ᠨᠢ ᠵᠢᠩ ᠪᠠᠯᠭᠠᠰᠤ')
        self.assertNotIn('originalMenk', self.files['data/full.json'].decode())


if __name__ == '__main__':
    unittest.main()
