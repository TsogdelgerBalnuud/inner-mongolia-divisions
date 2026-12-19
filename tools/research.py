"""Join v2.8's frozen gaps to checked sources without treating search hits as name evidence."""
import hashlib
import json

def products(root, villages, encode, csv_data):
    report = json.loads((root / 'source/references/research-106.json').read_bytes())
    records = {r['code']: r for r in villages}
    ids = sorted(report['items'])
    if hashlib.sha256(''.join(ids).encode()).hexdigest() != 'c0095b0fd0453276fa023f045ce8e60b6f5df9b463b6b2f858f4c7c3e99fffce':
        raise ValueError('须保留 v2.8.0 的 106 个待查代码')
    lines = []
    for code in ids:
        item = report['items'][code]
        r = records[code]
        if not r.get('trace28') or item['search'] < 2 or not item['openPage'] or r['name'] not in item['query']:
            raise ValueError('逐名检索信息不全 '+code)
        m = r.get('mnReference') or {}
        item.update(name=r['name'], town=r['town'], county=r['county'], prefecture=r['prefecture'],
                    reference=r.get('mnReference'), traceUrls=r['trace28']['urls'])
        keys = list(dict.fromkeys(k for x in item['evidence'] for k in x['sources']))
        refs = [report['sources'][k] for k in keys]
        lines.append([code, r['prefecture'], r['county'], r['town'], r['name'], item['query'], report['checkedOn'],
                      item['search'], item['openPage'], item['find'], '已补当地参考' if m else '待补', m.get('mn'),
                      m.get('url'), m.get('published'), item['note'],
                      ' | '.join(x['label']+' · '+x['locator'] for x in item['evidence']),
                      ' | '.join(x['url'] for x in refs), ' | '.join(x['published'] or '未注明' for x in refs),
                      ' | '.join(item['traceUrls'])])
    fields = ['统计代码','盟市','旗县','统计乡名','历史原称','检索对象','本轮查阅日','搜索次数','打开页面次数',
              '页内查找次数','蒙古文进度','蒙古文参考','蒙古文原文网址','蒙古文网页日期','本轮取舍','对读用称与定位',
              '对读链接','对读网页日期','逐名核查链接']
    return {'data/research-106.json':encode(report), 'data/research-106.csv':csv_data(fields,lines)}
