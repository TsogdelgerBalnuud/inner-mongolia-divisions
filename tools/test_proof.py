"""Check the proofreader bundle against the current released name sources."""
import json
import re
import unittest
from pathlib import Path

import proof

ROOT = Path(__file__).resolve().parents[1]


class MongolianProof(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.full = json.loads((ROOT / 'data/full.json').read_bytes())
        cls.villages = json.loads((ROOT / 'data/villages.json').read_bytes())
        cls.rows = proof.payload(cls.full, cls.villages)
        cls.by_code = {r['code']: r for r in cls.rows}

    def test_corpus(self):
        self.assertEqual(len(self.rows), len(self.by_code))
        for item in self.full['records']:
            row = self.by_code[item['code']]
            self.assertEqual(row['mn'], item['mn'])
            self.assertEqual(row['primary']['url'], item['sources'][item['sourceIndex']]['url'] or '')
            public = {(s.get('mn'), s.get('url')) for s in item['sources']
                      if not s.get('excluded') and s.get('url') and s['kind'] != 'ONON 地图'}
            self.assertTrue(all((s['mn'], s['url']) in public for s in row['variants']))
        village_count = 0
        for item in self.villages:
            ref = item.get('mnReference')
            if not ref:
                self.assertNotIn(item['code'], self.by_code)
                continue
            village_count += 1
            row = self.by_code[item['code']]
            self.assertEqual(row['form'], ref['form'])
            self.assertEqual(row['mn'], ref['mn'])
            self.assertEqual(row['primary']['url'], ref['url'])
            self.assertEqual(row['primary']['mn'], ref.get('attested') or ref.get('original') or ref['mn'])
            self.assertEqual(row['variants'], [])
        self.assertEqual(len(self.rows), len(self.full['records']) + village_count)

    def test_bundle(self):
        version = self.full['source']['version']
        rendered = proof.render(ROOT, version, self.full, self.villages)
        self.assertEqual(rendered, (ROOT / 'docs/proof.html').read_bytes())
        html = rendered.decode('utf-8')
        self.assertIsNone(re.search(r'@@[A-Z]+@@', html))
        self.assertIn('data:font/ttf;base64,', html)
        self.assertIn('SIL OPEN FONT LICENSE', html)
        self.assertNotIn('<script src=', html)
        self.assertIn('default-src \'none\'', html)
        self.assertNotIn('innerHTML', html)
        self.assertIn('v' + version + '/proof.html', html)
        records = re.search(r'<script id="records" type="application/json">(.*?)</script>', html, re.S)
        self.assertEqual(json.loads(records.group(1)), self.rows)

    def test_untrusted_text(self):
        with self.assertRaises(ValueError):
            proof.reference({'url': 'javascript:alert(1)'})
        row = dict(self.full['records'][0], reviewReason='</script><script>BAD</script>')
        page = proof.render(ROOT, '0.0.1', dict(self.full, records=[row]), [])
        self.assertNotIn(b'<script>BAD', page)
        self.assertIn(br'\u003Cscript>BAD', page)


if __name__ == '__main__':
    unittest.main()
