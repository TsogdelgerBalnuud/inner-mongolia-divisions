"""历史数据的规模、编码分段、跨年份候选关联，均可离线测试。"""
import unittest
from collections import Counter

if __package__:
    from . import villages
else:
    import villages


class VillageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base = villages.records([])

    def test_snapshot(self):
        rows = self.base
        self.assertEqual(len(rows), 14592)
        self.assertEqual([len({r['code'][:n] for r in rows}) for n in [4, 6, 9, 12]], [12, 108, 1225, 14592])
        self.assertEqual(sum(map(villages.is_standard, rows)), 13905)
        self.assertEqual(Counter(r['kind'] for r in rows), {
            '居委会': 2793, '村委会': 8042, '嘎查': 3070, '类似居委会': 106,
            '类似村委会': 490, '虚拟社区': 67, '虚拟生活区': 24,
        })
        for r in rows:
            self.assertRegex(r['code'], r'^15[0-9]{10}$')
            self.assertTrue(all(r[k] and r[k][0] not in '=+-@' for k in villages.FIELDS))
            self.assertEqual(r['kind'].startswith('虚拟'), '虚拟' in r['name'])
            self.assertIsNone(r['townCandidateCode'])

    def test_do_not_guess_from_code(self):
        def town(code, name, county='科尔沁区'):
            return dict(level='乡级', prefecture='通辽市', county=county, parentCode='150502', code=code, name=name)

        items = [town('150502108', '清河镇'), town('150502114', '敖力布皋镇')]
        rows = {r['code']: r for r in villages.records(items)}
        old = rows['150502108200']
        self.assertEqual((old['town'], old['townCandidateCode'], old['townMatch']),
                         ('敖力布皋镇', '150502114', '同名异码'))
        self.assertEqual(rows['150502105200']['townCandidateCode'], '150502108')
        ambiguous = [town('150502108', '清河镇'), town('150502105', '清河镇'),
                     town('150502114', '敖力布皋镇', '其他县')]
        rows = {r['code']: r for r in villages.records(ambiguous)}
        for code in ('150502108200', '150502105200'):
            self.assertIsNone(rows[code]['townCandidateCode'])
            self.assertEqual(rows[code]['townMatch'], '未匹配')


if __name__ == '__main__':
    unittest.main()
