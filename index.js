'use strict'

// No network access. Full provenance is opt-in via data/full.json.
const records = Object.freeze(require('./data/names.json').map(r => Object.freeze({ ...r })))
const manifest = require('./data/manifest.json')
const byCode = new Map(records.map(r => [r.code, r]))

function get(code) {
  return byCode.get(String(code))
}

function children(code) {
  return records.filter(r => r.parentCode === String(code))
}

function path(code) {
  const result = []
  for (let r = get(code); r; r = get(r.parentCode)) result.unshift(r)
  return result
}

// Loose matching is for search only. The original Mongolian spelling stays intact.
function key(value) {
  return String(value).replace(/[\s\u180b-\u180f\u200b-\u200d]/g, '')
}

function search(query, parentCode) {
  const q = key(query ?? '')
  if (!q) return []
  return records.filter(r =>
    (parentCode == null || r.parentCode === String(parentCode)) &&
    (r.code.startsWith(q) || r.name.includes(q) || key(r.mn).includes(q)))
}

module.exports = { records, get, children, path, search, version: manifest.version, asOf: manifest.asOf }
