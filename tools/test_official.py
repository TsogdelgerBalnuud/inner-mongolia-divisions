"""离线测试，运行 python3 -B tools/test_official.py。"""
import unittest

if __package__:
    from . import check_official as official
else:
    import check_official as official


def table(*rows):
    text = ''.join(f'<tr><td>{name}</td><td>{code}</td></tr>' for name, code in rows)
    return f'<table>{text}</table>'.encode()


class OfficialTests(unittest.TestCase):
    def test_duplicate_tables_and_statistics(self):
        page = table(('呼和浩特市（39街道，29镇，16乡）', '150100'),
                     ('<b>新城区</b>&nbsp;(11街道,1镇)', '150102'),
                     ('海拉尔东路街道', '150102001'))
        self.assertEqual(official.extract(page + page), {
            '150100': '呼和浩特市', '150102': '新城区', '150102001': '海拉尔东路街道'})

    def test_reject_invalid_input(self):
        row = table(('新城区', '150102'))
        for page in (b'', b'<html>unavailable</html>', row + table(('另一名称', '150102')),
                     table(('县级行政区划2个', '')) + row):
            with self.subTest(page=page), self.assertRaises(ValueError):
                official.extract(page)
        with self.assertRaises(ValueError):
            official.check_complete({'150000': '内蒙古自治区'},
                                    {'省级': 1, '地级': 12, '县级': 103, '乡级': 1033})
        for url in ('http://mzt.nmg.gov.cn/', 'https://mzt.nmg.gov.cn.example.org/',
                    'https://mzt.nmg.gov.cn@example.org/', 'file:///tmp/data.html'):
            with self.subTest(url=url), self.assertRaises(ValueError):
                official.check_url(url)

    def test_changes_by_code(self):
        old = {'150102101': '甲镇', '150102102': '乙镇'}
        new = {'150102101': '丙镇', '150102103': '乙镇'}
        self.assertEqual(list(official.differences(old, old)), [])
        self.assertEqual(list(official.differences(old, new)), [
            '新增 150102103 乙镇', '撤销候选 150102102 乙镇', '改名 150102101 甲镇 → 丙镇'])


if __name__ == '__main__':
    unittest.main()
