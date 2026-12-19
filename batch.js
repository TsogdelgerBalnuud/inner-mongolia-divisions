'use strict'

// Exact keys only. Normalization affects lookup, never the value returned for copying.
function indexNames(records) {
  const index = new Map()
  const clean = value => String(value ?? '').replace(/[\s\u180b-\u180f\u200b-\u200d]/gu, '')
  function put(key, r) {
    const k = clean(key)
    if (!k) return
    if (!index.has(k)) index.set(k, [])
    const matches = index.get(k)
    if (!matches.includes(r)) matches.push(r)
  }
  for (const r of records) {
    put(r.code, r)
    put(r.mn, r)
    const parents = [r.prefecture, r.county, r.town].filter(Boolean)
    const paths = ['']
    for (const name of parents) paths.push(...paths.map(path => path + name))
    const labels = new Set([r.name, r.placeName, ...(r.organizations || [])])
    for (const label of labels) {
      if (!label) continue
      for (const path of paths) put(path + label, r)
      if (parents.length) put('内蒙古自治区' + parents.join('') + label, r)
    }
  }
  return function resolve(text) {
    const k = clean(text)
    const hits = index.get(k) || []
    return {input: String(text), status: hits.length > 1 ? '重名待选' : hits.length ? '唯一匹配' : '未匹配',
      match: hits.length === 1 ? hits[0] : null, candidates: hits.slice()}
  }
}

// A pasted range can use one or several columns ordered from parent to leaf.
function parseTable(text, keepEmpty = false) {
  const input = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n')
  const separator = input.split('\n', 1)[0].includes('\t') ? '\t' : ','
  const result = []
  let row = [], field = '', quoted = false, closed = false
  for (let i = 0; i <= input.length; ++i) {
    const c = i === input.length ? '\n' : input[i]
    if (quoted) {
      if (c !== '"') field += c
      else if (input[i+1] === '"') { field += '"'; ++i }
      else { quoted = false; closed = true }
    } else if (c === separator || c === '\n') {
      row.push(field)
      field = ''
      closed = false
      if (c === '\n') {
        if (row.some(v => v.trim()) || (keepEmpty && (i < input.length || !input.endsWith('\n')))) result.push(row)
        row = []
      }
    } else if (c === '"' && !field && !closed) quoted = true
    else if (closed || c === '"') throw new Error('引号格式有误，请检查第 ' + (result.length + 1) + ' 条。')
    else field += c
  }
  if (quoted) throw new Error('引号没有闭合，请检查导入文件。')
  return result
}

function formatRows(rows, separator = ',') {
  const safe = value => {
    let text = String(value ?? '').replace(/[\r\n\t]/g, ' ')
    if (/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u.test(text)) text = "'" + text
    if (separator === '\t') return text
    return '"' + text.replaceAll('"', '""') + '"'
  }
  return rows.map(row => row.map(safe).join(separator)).join('\r\n')
}

if (typeof module !== 'undefined') module.exports = {indexNames, parseTable, formatRows}
