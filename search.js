'use strict'

// Search normalization is deliberately lossy. Never return a normalized name for display.
function lookupKey(value) {
  return String(value ?? '').replace(/[\s\u180b-\u180f\u200b-\u200d]/g, '').toLowerCase()
}

function placeIndex(records) {
  const byCode = new Map(records.map(r => [r.code, r]))
  const rows = records.map(record => {
    const path = [record]
    while (path[0].parentCode) path.unshift(byCode.get(path[0].parentCode))
    const names = path.map(r => r.name)
    return {
      record,
      address: names.join(''),
      shortAddress: [record.prefecture, record.name].join(''),
      mn: lookupKey(record.mn),
      mnPath: lookupKey(path.map(r => r.mn).join('')),
      other: [record.mnCyrillic, ...(record.sources || []).filter(s => !s.excluded).map(s => s.mn)]
        .filter(Boolean).map(lookupKey)
    }
  })
  return function (query, includeReferences = false) {
    const q = lookupKey(query)
    if (!q) return []
    const results = []
    for (const {record, address, shortAddress, mn, mnPath, other} of rows) {
      let match
      if (record.code === q || record.name === q || mn === q) match = '全称或代码'
      else if (record.code.startsWith(q) || record.name.includes(q) || mn.includes(q)) match = '名称或代码'
      else if (address.endsWith(q) || shortAddress.endsWith(q) || mnPath.endsWith(q)) match = '所属区划'
      else if (includeReferences && other.some(text => text.includes(q))) match = '来源异写'
      if (match) results.push({record, match})
    }
    return results
  }
}

if (typeof module !== 'undefined') module.exports = { lookupKey, placeIndex }
