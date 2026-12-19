"""Compact inputs for offline regional downloads and the correction checker."""
if __package__:
    from . import villages
    from .followup import followup
else:
    import villages
    from followup import followup


def payload(meta, rows, regular, documents, cohort):
    def reference(ref):
        if not ref:
            return None
        return dict(mn=ref['mn'], form=ref.get('form', '项目选用'), provider=ref['kind'],
                    url=ref.get('url'), published=ref.get('published') or ref.get('modifiedAt'),
                    checked=ref.get('retrieved') or meta['reviewDate'], note=ref.get('note'))

    admin = []
    for r in rows:
        src = r['sources'][r['sourceIndex']]
        admin.append([r['code'], r['name'], r['level'], r['type'], r['prefecture'], r['county'],
                      reference(dict(src, mn=r['mn']))])
    # Include reviewed short headings, even where several same-name villages share a county.
    relations = {}
    followup(cohort, regular, documents, relations)
    history = []
    used = set()
    for r in regular:
        candidates = list(dict.fromkeys([*r['zhCandidates'], *(k for k in relations.get(r['code'], {})
                                                            if k not in r['zhEvidence'])]))
        used.update(r['zhEvidence'])
        used.update(candidates)
        history.append([r['code'], r['placeName'], r['kind'], r['prefecture'], r['county'], r['town'],
                        r['committeeName'], r['name'], reference(r['mnReference']), r['mapReview'],
                        r['zhEvidence'], candidates])
    sources = {}
    for d in documents:
        for n, item in enumerate(d['names'], 1):
            if f"{d['id']}:{n}" in used:
                sources[f"{d['id']}:{n}"] = [d['title'], d['url'], d['asOf'], d['published'], d['checkedOn'],
                                              item['town'], item['name'], item['status'], item['locator'], d.get('attachment')]
    town = {r['code']: [r['title'], r['url'], r['published'], r['checkedOn'], r['note']] for r in cohort}
    return dict(version=meta['version'], reviewDate=meta['reviewDate'], admin=admin, history=history, relations=relations,
                dates=dict(admin=meta['asOf'], history=villages.AS_OF), evidence=sources, town=town,
                scopeCodes=[a['code'] for a in cohort if a.get('review26')],
                origins=dict(admin=meta['url'], history=villages.ORIGIN + '/villages.csv'))
