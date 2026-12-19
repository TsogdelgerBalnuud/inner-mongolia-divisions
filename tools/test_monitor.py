"""监测器离线测试，网址、栏目和名录均使用测试数据。"""
import copy
import unittest
from datetime import datetime
from unittest.mock import patch

if __package__:
    from . import monitor as m
else:
    import monitor as m

INDEX = 'https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/'
ALERTS = 'https://mzt.nmg.gov.cn/zwgk/gsga/xzqhbggg/'
MN = 'https://mgl.nmg.gov.cn/sample.html'
OLD, NEW = INDEX + 'old.html', INDEX + 'new.html'


def item(link, title, day):
    return f'<li><a href="{link}">{title}</a><span>{day}</span></li>'.encode()


class MonitorTests(unittest.TestCase):
    def setUp(self):
        self.pages = {
            INDEX: item('./old.html', '乡级以上行政区划名称及代码', '2026-07-17'),
            OLD: ('<table><tr><td>内蒙古自治区</td><td>150000</td></tr>'
                  '<tr><td>呼和浩特市</td><td>150100</td></tr>'
                  '<tr><td>新城区</td><td>150102</td></tr>'
                  '<tr><td>样例街道</td><td>150102001</td></tr></table>').encode(),
            ALERTS: item('./a.html', '变更\n公告', '2025-01-15'),
            MN: ('<p>ᠥᠪᠥᠷ ' + 'ᠮᠣᠩᠭᠣᠯ ' * 100 + '</p>').encode(),
        }
        self.doc = {
            'source': dict(url=OLD, published='2026-07-17', asOf='2026-06-30', version='test',
                           mongolianSource=MN, levels=dict.fromkeys(m.official.LEVELS, 1),
                           referencePageSHA256=m.digest(self.pages[OLD])),
            'records': [dict(code='150000', name='内蒙古自治区',
                             sources=[dict(kind='自治区区划', url=MN, mn='ᠥᠪᠥᠷ')]),
                        dict(code='150100', name='呼和浩特市', sources=[]),
                        dict(code='150102', name='新城区', sources=[]),
                        dict(code='150102001', name='样例街道', sources=[])],
        }
        self.upstream = {'chineseRoster': dict(indexUrl=INDEX, announcementsUrl=ALERTS)}
        snapshots = patch.multiple(m, NOTICE_SHA256=m.directory_hash(m.directory(self.pages[ALERTS], ALERTS)),
                                   MONGOLIAN_SHA256=m.digest(m.mongolian_text(self.pages[MN]).encode()))
        snapshots.start()
        self.addCleanup(snapshots.stop)

    def verify(self, count=0):
        before = copy.deepcopy(self.doc)

        def fake(url, sample=False):
            if url not in self.pages:
                raise TimeoutError('测试超时')
            return self.pages[url]
        result = m.run(self.doc, self.upstream, count, get=fake, now=datetime(2026, 12, 1, tzinfo=m.BEIJING))
        self.assertEqual(self.doc, before)
        return result

    def test_current(self):
        result = self.verify()
        self.assertEqual(result['exitCode'], 0)
        self.assertEqual(len(result['checks']), 4)
        self.assertEqual(result['checks'][-1]['found'], 1)
        self.assertEqual(result['sampled'], 0)

    def test_changes(self):
        self.pages[INDEX] += item('new.html', '乡级以上行政区划名称及代码', '2027-01-08')
        self.pages[NEW] = self.pages[OLD].replace('内蒙古自治区'.encode(), '测试更名'.encode())
        self.pages[ALERTS] += item('next.html', '新区划变更公告', '2026-12-01')
        self.pages[MN] = self.pages[MN].replace('ᠥᠪᠥᠷ'.encode(), b'')
        result = self.verify()
        self.assertEqual(result['exitCode'], 1)
        self.assertEqual(result['unavailable'], [])
        self.assertEqual(result['changes'][0]['url'], NEW)
        self.assertIn('测试更名', result['changes'][1]['differences'][0])
        self.assertEqual(result['changes'][2]['items'][0]['title'], '新区划变更公告')
        self.assertEqual(result['changes'][3]['missingCodes'], ['150000'])

    def test_failure_does_not_suppress_other_changes(self):
        self.pages[INDEX] = item('new.html', '乡级以上行政区划名称及代码', '2027-01-08')
        self.pages[ALERTS] = b'<html>maintenance</html>'
        self.pages[MN] = b'<p>blocked</p>'
        self.pages[OLD] = b'<table></table>'
        result = self.verify()
        self.assertEqual(result['exitCode'], 2)
        self.assertEqual(result['changes'][0]['url'], NEW)
        self.assertEqual({x['url'] for x in result['unavailable']}, {ALERTS, OLD, MN, NEW})

    def test_sampling(self):
        refs = self.doc['records'][0]['sources']
        refs.extend(dict(kind='其他', url='https://www.wikidata.org/wiki/Q'+str(n)) for n in range(7))
        refs += [dict(kind='其他', url=None), dict(kind='其他', url='http://127.0.0.1/'),
                 dict(kind='其他', url='https://mgl.nmg.gov.cn/a', excluded=True)]
        a = m.samples(self.doc['records'], 2, 1, {MN})
        b = m.samples(self.doc['records'], 2, 2, {MN})
        self.assertNotEqual(a, b)
        self.assertEqual(self.verify(3)['exitCode'], 2)
        self.assertEqual(self.verify(12)['sampled'], 7)
        for url in ('http://127.0.0.1/', 'https://mzt.nmg.gov.cn:999/', 'https://a@mzt.nmg.gov.cn/',
                    'https://www.wikidata.org.example.org/', 'file:///tmp/x'):
            with self.assertRaises(ValueError):
                m.host(url)


if __name__ == '__main__':
    unittest.main()
