"""Annual editions, notices and comparable code widths."""
import csv
import io
import json
import unittest

import build
import history


class AnnualTables(unittest.TestCase):
    def test_raw_codes(self):
        page = '''<table><tr><td>新城区（8街道，1镇）</td><td>150102000</td></tr>
                  <tr><td>150102001</td><td>海拉尔东路街道</td></tr></table>'''
        self.assertEqual(history.extract((page + page).encode()),
                         [('150102000', '新城区'), ('150102001', '海拉尔东路街道')])
        self.assertEqual(history.normalized('150102000'), '150102')
        self.assertEqual(history.normalized('150000'), '150000')
        self.assertEqual(history.normalized('150102001'), '150102001')
        with self.assertRaises(ValueError):
            history.extract((page + page.replace('新城区', '赛罕区')).encode())

    def test_editions(self):
        latest = json.loads(build.read('data/names.json'))
        meta = json.loads(build.read('source/meta.json'))
        doc, content = history.products(latest, meta)
        self.assertEqual(len(doc['notices']), 6)
        self.assertEqual([t['count'] for t in doc['tables']], [1139]*3 + [1140]*3 + [1149]*3)
        maps = [{history.normalized(k): n for k,n in t['rows']} for t in doc['tables']]
        self.assertEqual(maps[-1], maps[-2])
        self.assertNotIn('150000', maps[5])
        self.assertEqual(maps[6]['150000'], '内蒙古自治区')
        self.assertEqual([m['150502006'] for m in maps[:2]], ['清真街道','团结街道'])
        rows = list(csv.DictReader(io.StringIO(content.decode('utf-8-sig'))))
        self.assertEqual(len(rows), 10284)
        self.assertEqual(rows[0]['rawCode'], '150100000')
        self.assertEqual(rows[0]['code'], '150100')
        self.assertEqual(rows[2]['county'], '新城区')
        with self.assertRaises(ValueError):
            history.products(latest[:-1], meta)
