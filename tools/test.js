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

const {placeIndex} = require('../search')
const find = placeIndex(records)
assert.deepEqual(api.search('林西县新林镇').map(r => r.code), ['150424102'])
assert.deepEqual(api.search('通辽市科尔沁区清河镇').map(r => r.code), ['150502108'])
assert.deepEqual(api.search('ᠴᠢᠩ ᠾᠧ ᠪᠠᠯᠭᠠᠰᠤ').map(r => r.code), ['150502108','150502113'])
const wrong = records.find(r => r.code === '150102009').sources.find(s => s.excluded).mn
for (const include of [false,true]) assert.deepEqual(find(wrong,include), [])
assert.equal(find(records[0].mnCyrillic, true)[0].match, '来源异写')
assert.deepEqual(find(records[0].mnCyrillic), [])
assert.equal(find('᠎').length, 0)
const fixtures = require('./spacing.json')
for (const [code, mn] of Object.entries(fixtures)) assert.equal(api.get(code).mn, mn, code)
assert.deepEqual(Object.keys(fixtures).sort(), [...source.spacing.adjustedCodes].sort())
console.log('OK:', api.version, api.records.length)

for (const alias of require('../data/aliases.json')) {
  assert.ok(api.search(alias.name).some(r => r.code === alias.code))
}
assert.equal(api.search('达茂旗')[0].name, '达尔罕茂明安联合旗')
assert.equal(api.search('归绥市')[0].name, '呼和浩特市')

const villages = require('../villages')
assert.equal(villages.asOf, '2023-06-30')
assert.equal(villages.records.length, 13905)
const uya = villages.get('152223106201')
assert.equal(api.get(uya.code), undefined)
assert.equal(villages.get('152223106'), undefined)
assert.equal(uya.townCandidateCode, '152223107')
assert.equal(api.get(uya.townCandidateCode).name, uya.town)
assert.equal(uya.mnReference.form, '含通名')
for (const q of ['图牧吉镇乌雅嘎查', uya.code, uya.mnReference.mn.replaceAll('\u180e','\u202f')]) {
  assert.ok(villages.search(q).includes(uya))
}
assert.deepEqual(villages.search(' '), [])
assert.ok(Object.isFrozen(uya.mnReference))
assert.equal(villages.records.filter(r => r.mnReference).length, 1011)
const example = villages.get('150425104208')
assert.equal(example.placeName, '关东车村')
assert.equal(example.committeeName, '关东车村委会')
assert.equal(example.observedCommittees[0].name, '关东车村村民委员会')
assert.ok(villages.search('关东车村村民委员会').includes(example))
assert.ok(Object.isFrozen(example.observedCommittees[0]))
assert.ok(Object.isFrozen(example.zhEvidence))
assert.ok(Object.isFrozen(villages.get('150207202201').mapReview))
assert.ok(villages.get('150303104240').zhCandidates.length > 0)

const {indexNames, parseTable, formatRows} = require('../batch')
const resolve = indexNames([
  {code:'1', county:'甲旗', town:'北镇', name:'和平村委会', placeName:'和平村', mn:'ᠠᠪ᠎ᠠ'},
  {code:'2', county:'乙旗', town:'南镇', name:'和平村', placeName:'和平村'}
])
assert.equal(resolve('和平村').match, null)
assert.equal(resolve('和平村').candidates.length, 2)
assert.equal(resolve('甲旗和平村').match.name, '和平村委会')
assert.equal(resolve('南镇和平村').match.code, '2')
assert.equal(resolve('ᠠᠪ ᠠ').match.mn, 'ᠠᠪ᠎ᠠ')
assert.equal(resolve('和平').status, '未匹配')
assert.deepEqual(parseTable('\ufeff旗,村\r\n甲旗,"村,1"'), [['旗','村'],['甲旗','村,1']])
assert.throws(() => parseTable('"不闭合'))
assert.deepEqual(parseTable(formatRows([['=1','@x','一般村']])), [["'=1","'@x",'一般村']])

const regions = require('../regions')
const {parseAddress, children, lookup} = regions
assert.equal(regions.version, api.version)
const address = parseAddress('内蒙古 兴安盟，扎赉特旗/图牧吉镇 乌雅嘎查委会 12号楼 1-2')
assert.equal(address.match.code, uya.code)
assert.equal(address.detail, '12号楼 1-2')
assert.equal(address.path[3].code, '152223106')
assert.equal(address.match.scope, 'history')
assert.equal(parseAddress('呼市新城区海拉尔东路街道办事处12号').match.code, '150102001')
assert.equal(parseAddress('和平村').candidates.length, 20)
assert.equal(parseAddress('和平村').match, null)
assert.equal(parseAddress('呼市新城区和平村').status, 'conflict')
assert.equal(parseAddress('无此地名').status, 'unmatched')
assert.equal(parseAddress('152223107').status, 'ambiguous')
assert.equal(parseAddress('152223107', 'admin').match.name, '图牧吉镇')
assert.equal(parseAddress('152223107', 'history').match.name, '好力保镇')
assert.equal(parseAddress(uya.mnReference.mn.replace(/᠎/g, ' ')).match.code, uya.code)
assert.equal(lookup('wu ya ga cha')[0].row.code, uya.code)
assert(lookup('WYGC').some(x => x.row.code === uya.code))
assert.equal(lookup('kun du lun qu')[0].row.name, '昆都仑区')
assert.equal(lookup('huo lin guo le shi')[0].row.name, '霍林郭勒市')
assert.throws(() => children(null,'combined'), RangeError)
for (const scope of ['admin', 'history']) {
  const visited = new Set()
  function walk(parent) {
    for (const row of children(parent, scope)) {
      assert(!visited.has(row.code))
      visited.add(row.code)
      const chain = regions.path(row.code, scope)
      const test = parseAddress(chain.map(t => t.name).join('') + '12号', scope)
      assert(test.candidates.includes(row), row.code)
      assert.equal(test.detail, '12号')
      walk(row.code)
    }
  }
  walk(null)
  assert.equal(visited.size, scope === 'admin' ? 1149 : 15102)
}
