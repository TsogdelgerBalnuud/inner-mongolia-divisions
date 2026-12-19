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
assert.equal(villages.asOf, manifest.villages.asOf)
assert.equal(villages.records.length, manifest.villages.count)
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
assert.equal(villages.records.filter(r => r.mnReference).length, manifest.villages.withReference)
const example = villages.get('150425104208')
assert.equal(example.placeName, '关东车村')
assert.equal(example.committeeName, '关东车村委会')
assert.equal(example.observedCommittees[0].name, '关东车村村民委员会')
assert.ok(villages.search('关东车村村民委员会').includes(example))
assert.ok(Object.isFrozen(example.observedCommittees[0]))
assert.ok(Object.isFrozen(example.zhEvidence))
assert.ok(Object.isFrozen(villages.get('150207202201').mapReview))
const farm = villages.get('150822404200')
assert.ok(Object.isFrozen(farm.trace28) && Object.isFrozen(farm.trace28.urls))
assert.ok(farm.trace28.mapMn && !farm.mnReference)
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
const {parseAddress, parseAddresses, children, lookup} = regions
assert.equal(regions.version, api.version)
const address = parseAddress('内蒙古 兴安盟，扎赉特旗/图牧吉镇 乌雅嘎查委会 12号楼 1-2')
assert.equal(address.match.code, uya.code)
assert.equal(address.detail, '12号楼 1-2')
assert.equal(address.path[3].code, '152223106')
assert.equal(address.match.scope, 'history')
assert.equal(parseAddress('呼市新城区海拉尔东路街道办事处12号').match.code, '150102001')
const homonyms = villages.records.filter(r => r.placeName === '和平村').map(r => r.code)
assert.ok(homonyms.length > 1)
assert.deepEqual(parseAddress('和平村').candidates.map(r => r.code).sort(), homonyms.slice().sort())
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

// A row's position in a batch identifies the source row, including blanks and duplicates.
assert.equal(typeof parseAddresses, 'function')
for (const bad of [null, undefined, '和平村', 150000, {length:1}]) {
  assert.throws(() => parseAddresses(bad), TypeError)
}
assert.throws(() => parseAddresses([], 'combined'), RangeError)
assert.throws(() => parseAddresses([uya.code], 'combined'), RangeError)
assert.deepEqual(parseAddresses([]), [])
const inputs = Object.freeze([' 呼市新城区海拉尔东路街道7号 ', '', '和平村3组', '包头市扎赉特旗',
  '图牧吉镇乌雅嘎查12号', '152223107', '不详', '\t  ', '和平村3组', uya.code])
const batch = parseAddresses(inputs)
assert.ok(Array.isArray(batch))
assert.deepEqual(batch.map(r => r.input), inputs.map(s => s.trim()))
assert.deepEqual(batch.map(r => r.status), ['matched','unmatched','ambiguous','conflict','matched',
  'ambiguous','unmatched','unmatched','ambiguous','matched'])
assert.equal(batch[0].match.scope, 'admin')
assert.equal(batch[0].detail, '7号')
assert.equal(batch[2].detail, '3组')
assert.equal(batch[2].candidates.length, homonyms.length)
assert.equal(batch[3].recognized, '包头市')
assert.equal(batch[3].detail, '扎赉特旗')
assert.deepEqual(batch[3].candidates, [])
assert.equal(batch[4].match.code, uya.code)
assert.equal(batch[4].match.scope, 'history')
assert.equal(batch[4].detail, '12号')
assert.deepEqual(batch[5].candidates.map(r => r.scope), ['admin','history'])
for (const r of batch.filter(r => r.status !== 'matched')) {
  assert.equal(r.match, null)
  assert.deepEqual(r.path, [])
}
for (const scope of ['auto','admin','history']) {
  assert.deepEqual(parseAddresses(inputs,scope), inputs.map(value => parseAddress(value,scope)))
}
assert.equal(parseAddresses([uya.code], 'admin')[0].status, 'unmatched')
assert.equal(parseAddresses(['152223107'], 'admin')[0].match.name, '图牧吉镇')
assert.equal(parseAddresses(['152223107'], 'history')[0].match.name, '好力保镇')
assert.deepEqual(parseTable('甲\t乙\n\n丙\t丁\n', true), [['甲','乙'],[''],['丙','丁']])

// The compact native picker and the public JS API must expose the same tree.
const model = require('../miniprogram/components/diming-picker/model')
const dataset = require('../miniprogram/components/diming-picker/dataset')
assert.throws(() => model.selection('auto', ''))
assert.throws(() => model.selection('admin', uya.code))
assert.throws(() => model.selection('history', '000000'))
const adminCodes = new Set(records.map(r => r.code))
const historyCodes = new Set()
for (const v of villages.records) {
  for (const width of [2,4,6,9,12]) historyCodes.add(v.code.slice(0,width))
}
for (const scope of ['admin', 'history']) {
  const expected = scope === 'admin' ? adminCodes : historyCodes
  const asOf = scope === 'admin' ? manifest.asOf : manifest.villages.asOf
  const depth = scope === 'admin' ? 3 : 4
  const root = children(null, scope)
  assert.equal(root.length, 1)
  assert.deepEqual(model.selection(scope, '').match, root[0])
  assert.equal(dataset[scope].rows.length, expected.size)
  const visited = new Set()
  function walk(parent) {
    for (const row of children(parent, scope)) {
      assert(!visited.has(row.code))
      assert.ok(expected.has(row.code), scope + ' ' + row.code)
      visited.add(row.code)
      const chain = regions.path(row.code, scope)
      if (scope === 'admin') {
        const official = api.get(row.code)
        assert.equal(row.name, official.name)
        assert.equal(row.mn, official.mn)
        assert.equal(row.parentCode, official.parentCode)
      } else if (row.depth === depth) {
        const original = villages.get(row.code)
        assert.deepEqual(chain.slice(1).map(t => t.name), [original.prefecture, original.county,
          original.town, original.placeName || original.name])
        assert.equal(row.mn, original.mnReference?.mn || null)
        assert.equal(row.form, original.mnReference?.form || null)
      }
      const fullName = chain.map(t => t.name).join('')
      const test = parseAddress(fullName + '12号', scope)
      assert(test.candidates.includes(row), row.code)
      assert.equal(test.detail, '12号')
      const selected = model.selection(scope, row.code)
      assert.deepEqual(selected, {scope, asOf, version:regions.version, code:row.code,
        match:row, path:chain, fullName, complete:row.depth === depth}, scope + ' ' + row.code)
      const menus = model.columns(selected)
      assert.equal(menus.length, depth)
      for (const [i,menu] of menus.entries()) {
        const ancestor = chain[i]
        const current = chain[i+1]
        const list = ancestor ? children(ancestor.code,scope) : []
        // The first option clears this level but keeps its parent.
        assert.equal(menu.codes[0], ancestor?.code || '')
        assert.deepEqual(menu.codes.slice(1), list.map(t => t.code))
        assert.deepEqual(menu.labels.slice(1), list.map(t => t.name))
        assert.equal(menu.empty, list.length === 0)
        assert.equal(menu.index, current ? list.findIndex(t => t.code === current.code) + 1 : 0)
        assert.equal(menu.label, current?.name || menu.labels[0])
        if (current) assert.equal(menu.codes[menu.index], current.code)
      }
      walk(row.code)
    }
  }
  walk(null)
  assert.equal(visited.size, expected.size)
  console.log('OK picker:', scope, visited.size)
}

// Exercise the actual offline export data and correction contract without a browser.
{
  const fs = require('node:fs')
  const vm = require('node:vm')
  const read = f => fs.readFileSync(require.resolve('../'+f),'utf8')
  const local = JSON.parse(read('docs/local.html').match(/<script id="data" type="application\/json">(.*?)<\/script>/s)[1])
  const forms = vm.runInNewContext(read('tools/region-forms.js')+'\nRegionForms',{URL})
  const list = [...forms.records(local,'history'), ...forms.records(local,'admin')]
  const all = new Map(list.map(r=>[r.code,r]))
  assert.equal(all.size,manifest.count+manifest.villages.count)
  assert.equal(local.version,api.version)
  const table = forms.generate(local,list.filter(r=>r.code.startsWith('150821402')),true,
    'https://example.org/','https://example.org/repository','荣丰')[0]
  const rows = [table.columns.map(c=>c[0]),...table.rows].map((cells,i)=>({index:i+1,cells}))
  const validate = () => forms.validate(local,all,rows,local.reviewDate)
  assert.equal(forms.submission(validate(),local).length,0)
  const cell = (label,value) => { rows[1].cells[rows[0].cells.indexOf(label)] = value }
  cell('建议蒙古文','ᠮᠣᠩᠭᠣᠯ  ᠲᠠᠯ᠎ᠠ')
  cell('材料名称','测试材料')
  cell('原文位置与说明','测试第 1 页')
  assert.throws(()=>forms.submission(validate(),local))
  cell('建议蒙古文','ᠮᠣᠩᠭᠣᠯ ᠲᠠᠯ᠎ᠠ')
  assert.equal(forms.submission(validate(),local).length,1)
  cell('版本','0.0.0')
  assert.throws(()=>forms.submission(validate(),local))
}

require('./test-spacing.cjs')

require('./test-variants.cjs')
require('./test-address.cjs')
require('./test-proof.cjs')
require('./test-signs.cjs')
