"""Checks for the offline sign page. Run with python3 -m unittest discover -s tools."""
import json
from pathlib import Path
import unittest

import signs

ROOT = Path(__file__).resolve().parents[1]


class SignTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        def read(file):
            return json.loads((ROOT / file).read_text(encoding='utf-8'))
        cls.records = read('data/full.json')['records']
        cls.villages = read('data/villages.json')
        cls.cache = read('assets/sign-outlines.json')
        cls.labels = signs.labels(cls.records, cls.villages)
        cls.lookup = {r['code']: r for r in cls.labels}

    def test_coverage(self):
        self.assertEqual(len(self.lookup), len(self.records)+len(self.villages))
        self.assertFalse(self.lookup['150100']['reason'])
        self.assertFalse(self.lookup['150821402204']['reason'])
        self.assertEqual(self.lookup['150821402204']['zh'], '永星村')
        self.assertEqual(self.lookup['150821402204']['old'], '永星村委会')
        for row in self.labels:
            if not row['reason']:
                self.assertTrue(signs._public(row))
                self.assertIn(row['mn'], self.cache['runs'])
                self.assertTrue(all(c in self.cache['han'] for c in row['zh']))

    def test_no_guesses(self):
        for r in self.villages:
            ref = r.get('mnReference') or {}
            d = self.lookup[r['code']]
            if ref.get('form') != '含通名' or ref.get('signHold') or ref.get('imeReason'):
                self.assertTrue(d['reason'])
            if not d['reason']:
                self.assertEqual(d['mn'], ref['mn'])
                self.assertEqual(d['zh'], ref['zh'])
        for r in self.records:
            if not r['sources'][r['sourceIndex']]['url'] or r['basis'] == '仅内部参考':
                self.assertTrue(self.lookup[r['code']]['reason'])

    def test_shapes(self):
        data = self.cache
        for text, parts in data['runs'].items():
            self.assertEqual(len(parts), text.count(' ')+1)
            for glyphs in parts:
                self.assertTrue(glyphs)
                for gid, x, y in glyphs:
                    self.assertIn(str(gid), data['glyphs'])
        for contours in (data['han'], data['glyphs']):
            for path in contours.values():
                self.assertTrue(path)
                for op, *numbers in path:
                    self.assertEqual(len(numbers), {'M':2,'L':2,'C':6,'Z':0}[op])
                    self.assertTrue(all(isinstance(n, (float,int)) for n in numbers))

    def test_stale_name(self):
        item = dict(self.records[0], mn='未排形')
        with self.assertRaisesRegex(ValueError, '缺标牌字形'):
            signs.render(ROOT, 'test', [item], [])

    def test_embedded_sources(self):
        page = signs.render(ROOT, 'test', self.records[:1], self.villages[:1]).decode()
        self.assertIn('data:font/ttf;base64,', page)
        self.assertIn('© 2014-2021 Adobe', page)
        self.assertIn('Noto Project Authors', page)
        self.assertIn('OFL-1.1', page)
        self.assertNotIn('@@', page)
        self.assertNotIn('<script src=', page)
        self.assertNotIn('<', signs._json('</script>'))


if __name__ == '__main__':
    unittest.main()
