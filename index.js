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

const find = require('./search').placeIndex(records, require('./data/aliases.json'))

function search(query, parentCode) {
  return find(query).map(hit => hit.record).filter(r =>
    parentCode == null || r.parentCode === String(parentCode))
}

module.exports = { records, get, children, path, search, version: manifest.version, asOf: manifest.asOf }
