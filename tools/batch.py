"""Project both datasets into a compact, self-contained offline lookup table."""


def records(meta, rows, regular, counties, village_date):
    results = []
    for r in rows:
        source = r['sources'][r['sourceIndex']]
        results.append(dict(code=r['code'], level=r['level'], name=r['name'], placeName=r['name'],
                            prefecture=r['prefecture'], county=r['county'], town='', mn=r['mn'],
                            form='项目选用' if r['mn'] else '暂无写法', kind=source['kind'],
                            asOf=meta['asOf'], url=source.get('url'), published=source.get('published'),
                            warning=r['reviewReason']))
    # Choose one dated mention for convenience. Keep every mention on the review page.
    evidence = {}
    for county in counties:
        for doc in county['docs']:
            for item in doc['names']:
                code = item['matchedCode']
                if code and (code not in evidence or (doc['published'] or '') > (evidence[code]['published'] or '')):
                    evidence[code] = doc
    for r in regular:
        m = r['mnReference'] or {}
        doc = evidence.get(r['code'], {})
        results.append(dict(code=r['code'], level='村级', name=r['name'], placeName=r['placeName'],
                            prefecture=r['prefecture'], county=r['county'], town=r['town'],
                            committee=r['committeeName'], organizations=sorted({e['name'] for e in r['observedCommittees']}),
                            mn=m.get('mn'), form=m.get('form', '暂无写法'), kind=m.get('kind'),
                            asOf=village_date, url=m.get('url'), published=m.get('published') or m.get('modifiedAt'),
                            evidenceUrl=doc.get('url'), evidenceDate=doc.get('published'), evidenceAsOf=doc.get('asOf'),
                            warning=m.get('note') if m.get('encoding') == '蒙科立转写' else ''))
    return results
