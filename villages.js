'use strict'

// Keep the 2023 statistical snapshot separate from the civil-affairs hierarchy.
const {lookupKey} = require('./search')
const asOf = require('./data/manifest.json').villages.asOf
const records = Object.freeze(require('./data/villages.json').map(r => Object.freeze({
  ...r, zhEvidence: Object.freeze([...r.zhEvidence]), zhCandidates: Object.freeze([...r.zhCandidates]),
  observedCommittees: Object.freeze(r.observedCommittees.map(o => Object.freeze({...o}))),
  ...(r.trace28 && {trace28: Object.freeze({...r.trace28,
    queries: Object.freeze([...r.trace28.queries]), urls: Object.freeze([...r.trace28.urls])})}),
  ...(r.mapSearches && {mapSearches: Object.freeze(r.mapSearches.map(s => Object.freeze({...s})))}),
  mapReview: r.mapReview && Object.freeze({...r.mapReview}),
  mnReference: r.mnReference && Object.freeze({...r.mnReference})
})))
const byCode = new Map(records.map(r => [r.code, r]))
const index = records.map(r => ({
  r, path: '内蒙古自治区' + r.prefecture + r.county + r.town + r.name,
  mn: lookupKey(r.mnReference?.mn)
}))

function get(code) {
  return byCode.get(String(code))
}

function search(query) {
  const q = lookupKey(query)
  if (!q) return []
  return index.filter(({r, path, mn}) =>
    r.code.startsWith(q) || path.includes(q) || r.placeName?.includes(q) ||
    r.observedCommittees.some(o => o.name.includes(q)) || mn.includes(q)
  ).map(hit => hit.r)
}

module.exports = {asOf, records, get, search}
