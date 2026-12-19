'use strict'
const assert = require('node:assert/strict')
const {searchVariants: search} = require('../villages')
const within = {county:'150522'}
const result = search('巴音套海嘎查', within)
assert.deepEqual(result.map(h=>[h.record.code, h.candidate]), [['150522108211', false],['150522109202', true]])
assert.equal(search('巴音套海嘎查',{...within,near:false}).length, 1)
assert.equal(search('巴彦杭盖').length, 6)
assert.equal(search('额很乌苏',{county:'152524'}).length, 2)
assert.equal(search('ᠪᠠᠶᠠᠨ ᠬᠠᠩᠭᠠᠢ',{county:'152524'}).some(h=>h.record.mnReference.mn.includes('\u180b')),true)
for(const text of ['',' ','\u180e','\u200d']) assert.deepEqual(search(text), [])
for(const row of Object.values(require('../data/variants.json').records)){
 const name = row.town+row.label
 const h=search(name).find(x=>x.record.code===row.code)
 assert.ok(h?.evidence.sources[0].url.startsWith('http'))
 assert.equal(h.record.name,row.historical)
 if(row.type==='variant')assert.equal(search(name,{near:false}).some(x=>x.record.code===row.code),false)
}
assert.equal(search('万通路街道塔利村')[0].record.town,'东河街道')
assert.equal(search('万通路街道塔利村',{mongolianOnly:true})[0].record.code,'150102403201')
assert.equal(search('独贵塔拉镇隆茂营村')[0].record.code,'150625103211')
