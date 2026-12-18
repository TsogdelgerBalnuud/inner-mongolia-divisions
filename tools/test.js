'use strict'

const assert = require('node:assert/strict')
const api = require('..')
const {source, records} = require('../data/full.json')
const manifest = require('../data/manifest.json')

assert.equal(api.version, require('../package.json').version)
assert.equal(api.asOf, source.asOf)
assert.equal(api.version, source.version)
assert.equal(api.records.length, records.length)
assert.equal(api.records.length, manifest.count)
assert.equal(api.get('000000'), undefined)
assert.deepEqual(api.path('000000'), [])
assert.deepEqual(api.search(' '), [])
assert.equal(api.children('150000').length, source.levels['地级'])
assert.equal(api.get(150000).mn, 'ᠥᠪᠥᠷ ᠮᠣᠩᠭᠣᠯ᠎ᠤᠨ ᠥᠪᠡᠷᠲᠡᠭᠡᠨ ᠵᠠᠰᠠᠬᠤ ᠣᠷᠣᠨ')
assert.equal(api.get('150421105').mn, 'ᠱᠤᠤ ᠪᠠᠯᠭᠠᠰᠤ')
assert.equal(api.get('150923101').mn, 'ᠠᠷᠪᠠᠨ ᠨᠠᠢ᠍ᠮᠠᠨ ᠴᠢᠩ ᠪᠠᠯᠭᠠᠰᠤ')
assert.deepEqual(api.path(150421105).map(r=>r.code), ['150000','150400','150421','150421105'])
assert.equal(api.search('新林镇').length, 2)
assert.equal(api.search('新林镇', 150424)[0].code, '150424102')
assert.equal(api.search('ᠮᠣᠩᠭᠣᠯ ᠤᠨ ᠥᠪᠡᠷᠲᠡᠭᠡᠨ')[0].code, '150000')
for (const r of records) {
  const compact = api.get(r.code)
  for (const field of Object.keys(compact)) assert.equal(compact[field], r[field])
  assert.equal(api.path(r.code)[0].code, '150000')
}
console.log('OK:', api.version, api.records.length)
