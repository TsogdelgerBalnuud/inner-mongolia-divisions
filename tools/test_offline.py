"""Check every released SQLite file and every incremental upgrade offline."""
import copy
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import tempfile
import unittest
import zipfile

import offline


class OfflineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root = offline.ROOT
        cls.folder = cls.root / 'docs/offline'
        cls.index = json.loads((cls.folder / 'index.json').read_bytes())
        cls.old = offline.load_base(cls.root / offline.BASE)
        cls.new = offline.baseline(cls.root)

    def test_release_coverage(self):
        items = self.index['packages']
        self.assertEqual(self.index['inputs'], self.new['inputs'])
        self.assertEqual(self.index['previousInputs'], self.old['inputs'])
        self.assertEqual(self.index['previous'], self.old['version'])
        self.assertEqual(self.index['version'], self.new['version'])
        self.assertEqual(len(items), 107)
        extras = {c for c, r in items.items() if not r['admin']}
        self.assertEqual(extras, {'150271', '150571', '152571', '152971'})
        self.assertEqual(sum(items[c]['villages'] for c in extras), 129)
        self.assertEqual(sum(r['towns'] for r in items.values()), 1033)
        self.assertEqual(sum(r['villages'] for r in items.values()), 13905)
        expected = json.loads((self.root / 'data/manifest.json').read_bytes())['villages']['withReference']
        self.assertEqual(sum(r['withMn'] for r in items.values()), expected)
        self.assertEqual(items.keys(), self.old['packages'].keys())
        self.assertEqual(items.keys(), self.new['packages'].keys())
        with zipfile.ZipFile(self.root / offline.ARCHIVE) as bundle:
            self.assertIsNone(bundle.testzip())
            self.assertEqual(bundle.read('offline/index.json'), (self.folder / 'index.json').read_bytes())
            for key in ('LICENSE', 'tools/offline.py', 'OFFLINE.md'):
                self.assertEqual(bundle.read(key).decode(), (self.root / key).read_text(encoding='utf-8'))

    def test_previous_databases_rebuild_every_row(self):
        # Use real preceding snapshots, including the first release's JSON-only predecessor.
        with tempfile.TemporaryDirectory() as folder:
            for c, item in self.index['packages'].items():
                db, delta = self.folder / (c + '.sqlite'), self.folder / (c + '.delta.json')
                self.assertEqual(offline.sha(db.read_bytes()), item['sha256'])
                self.assertEqual(offline.sha(delta.read_bytes()), item['deltaSha256'])
                expected = self.new['packages'][c]
                self.assertEqual(offline.read_db(db), expected)
                self.assertEqual(offline.digest(expected), item['contentSha256'])
                start, fresh = Path(folder) / (c + '.old'), Path(folder) / (c + '.new')
                offline.create_new(self.old['packages'][c], start)
                before = start.read_bytes()
                offline.apply(start, delta, fresh, self.index)
                self.assertEqual(offline.read_db(fresh), expected)
                self.assertEqual(before, start.read_bytes())

    def test_history_scope_and_nulls(self):
        with closing(sqlite3.connect((self.folder / '152223.sqlite').as_uri() + '?mode=ro', uri=True)) as con:
            self.assertEqual(dict(con.execute("SELECT scope,name FROM places WHERE code='152223107'")),
                             {'admin': '图牧吉镇', 'history': '好力保镇'})
            pair = con.execute('''SELECT p.name, v.name FROM places v
                                  JOIN places p ON p.scope=v.scope AND p.code=v.parent_code
                                  WHERE v.code='152223106201' AND v.scope='history' ''').fetchone()
            self.assertEqual(pair, ('图牧吉镇', '乌雅嘎查'))
        rows = self.new['packages']['150821']['rows']
        village = next(v for v in rows if v[1] == '150821402204')
        self.assertEqual(village[5:9], ['永星村', '永星村委会', '永星村委会', 'ᠶᠦᠩ ᠰᠢᠩ ᠲᠣᠰᠬᠣᠨ'])
        self.assertTrue(village[11].startswith('http'))
        stats = self.new['packages']['150822']['rows']
        self.assertTrue(any(r[5] is None and r[6] == '机械生产队' for r in stats))
        self.assertTrue(all(r[0] == 'history' for r in self.new['packages']['152571']['rows']))

    def test_add_modify_remove_and_fill_are_distinct(self):
        dest = self.new['packages']['150821']
        start = copy.deepcopy(dest)
        start['meta']['version'] = '0.0.0'
        rows = start['rows']
        next(v for v in rows if v[1] == '150821402204')[8] = None
        del rows[next(i for i, v in enumerate(rows) if v[3] == '村级' and v[1] != '150821402204')]
        extra = list(rows[-1])
        extra[1] = '150821999999'
        rows.append(extra)
        patch = offline.changes(start, dest)
        self.assertEqual(patch['changes'], {'added': 1, 'modified': 1, 'removed': 1, 'mnFilled': 1})
        self.assertEqual(len(patch['put']), 2)
        self.assertEqual(offline.upgrade(start, patch), dest)
        patch['put'].pop()
        with self.assertRaises(ValueError):
            offline.upgrade(start, patch)

    def test_corruption_wrong_region_and_existing_destination(self):
        with tempfile.TemporaryDirectory() as folder:
            before = Path(folder) / 'old.sqlite'
            after = Path(folder) / 'new.sqlite'
            delta = self.folder / '150821.delta.json'
            broken = Path(folder) / 'bad.json'
            broken.write_bytes(delta.read_bytes()[:-1])
            offline.create_new(self.old['packages']['150821'], before)
            source = before.read_bytes()
            for file in (broken, self.folder / '150822.delta.json'):
                with self.assertRaises(ValueError):
                    offline.apply(before, file, after, self.index)
                self.assertFalse(after.exists())
            with self.assertRaises(ValueError):
                offline.apply(before, delta, before, self.index)
            self.assertEqual(source, before.read_bytes())
            with closing(sqlite3.connect(before)) as con, con:
                con.execute("UPDATE meta SET value='错误' WHERE key='county'")
            with self.assertRaises(ValueError):
                offline.apply(before, delta, after, self.index)
            self.assertFalse(after.exists())


if __name__ == '__main__':
    unittest.main()
