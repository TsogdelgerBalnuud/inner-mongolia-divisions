// Run with node tools/test-spacing.cjs. No third-party dependencies.
'use strict'
const assert = require('node:assert/strict')
const {inspect, csv} = require('./spacing.js')

assert.deepEqual(inspect(''), {text:'', suggestion:'', events:[], changes:0, review:0, lines:0, length:0})
assert.throws(() => inspect(null), TypeError)
const pair = gap => 'ᠬᠥᠬᠡ' + gap + 'ᠬᠣᠲᠠ'
const options = {legacy:true, nbsp:true}
const normal = pair(' ')
for (const text of [normal, pair('\u202f'), pair('\u00a0'), pair('\u180e'), pair('\t')])
  assert.equal(inspect(text).suggestion,text)
const merged = inspect(pair('   '))
assert.equal(merged.text, pair('   '))
assert.equal(merged.suggestion,normal)
assert.equal(merged.changes,1)
assert.equal(merged.review,0)
assert.equal(merged.events[0].count,3)
assert.equal(merged.events[0].code,'U+0020')
assert.equal(merged.events[0].position,5)
assert.equal(merged.events[0].column,5)
assert.equal(merged.events[0].line,1)
assert.equal(merged.text.slice(merged.events[0].offset,merged.events[0].end),'   ')
assert.equal(inspect(pair('\u202f'), {legacy:true}).suggestion,pair('\u180e'))
assert.equal(inspect(pair('\u00a0'), {legacy:true}).suggestion,pair('\u00a0'))
assert.equal(inspect(pair('\u00a0'), {nbsp:true}).suggestion,normal)
assert.equal(inspect(pair('\u202f'), {nbsp:true}).suggestion,pair('\u202f'))
assert.equal(inspect(pair('\u202f')).review,1)
assert.equal(inspect(pair('\u180e')).review,0)
assert.equal(inspect(pair('\u180e\u180e')).review,2)
assert.equal(inspect(pair('\u180e ')).review,1)
const end = 'ᠬᠠᠨ\u180eᠠ'
assert.equal(inspect(end,options).suggestion,end)
const both = ['ᠬᠣᠲᠠ\u202fᠶᠢᠨ',pair('\u00a0'),pair('   '),end].join('\r\n')
const converted = inspect(both, options)
assert.equal(converted.suggestion,['ᠬᠣᠲᠠ\u180eᠶᠢᠨ',normal,normal,end].join('\r\n'))
assert.equal(converted.lines,4)
assert.equal(converted.changes,3)
assert.equal(inspect(converted.suggestion,options).changes,0)
for (const text of [
  '   ' + normal + '  ', 'ᠨ   汉  字\u00a0ᠠ','中文\u202fAB  CD\u00a0EF',
  'ᠨ \t ᠠ\n ᠠ  ', 'ᠠ  \u180bᠠ','ᠠ\u180f  ᠠ',pair(' \u00a0'),
  pair('\u202f '), pair('\u200c\u202f'),pair('\u200b  '),pair(' \u180e '),
  '\u1810  ᠠ', '\u1843  ᠠ','\u1800  ᠠ', 'ᠠ  \u1885', 'a\r\nb\rc\n','ᠠ\u202f0'
]) assert.equal(inspect(text,options).suggestion,text)

const controls = '\u180b\u180c\u180d\u180f\u200d\u200c\u180e\ufe0f\u{e0100}'
const preserved = inspect(controls,options)
assert.equal(preserved.review,0)
assert.equal(preserved.suggestion,controls)
assert.deepEqual(preserved.events.map(e => e.label), ['FVS1','FVS2','FVS3','FVS4','ZWJ','ZWNJ','MVS','VS','VS'])
const suspicious = '\u200b\ufeff\u2060\u061c\u200e\u200f\u202e\u202c\u2066\u2069\u00ad\u2009\u3000\u0000\ue123\u{f0001}\u{10ffff}'
const flagged = inspect(suspicious,options)
assert.equal(flagged.suggestion,suspicious)
// U+10FFFF is a noncharacter, not a private-use character.
assert.equal(flagged.review,Array.from(suspicious).length-1)
assert.equal(flagged.events.filter(e => e.label === 'PUA').length,2)
const mixed = inspect('🙂\r\nᠠ\u200bᠠ\r\u200dᠠ\nᠠ\t\u0085\u2028\u2029\u{f0001}')
assert.equal(mixed.lines,7)
assert.equal(mixed.length,Array.from(mixed.text).length)
const z = mixed.events.find(e => e.label === 'ZWSP')
assert.deepEqual([z.line,z.column,z.position,z.offset,z.end],[2,2,5,5,6])
assert.equal(mixed.events.at(-1).line,7)
assert.equal(mixed.events.at(-1).code,'U+F0001')
assert.equal(mixed.events.at(-1).column,1)

const hostile = '=2+3,\u200b\n@SUM(1,2)\t"\r\n-42\u202e\n+2\n<script>'
const report = csv(inspect(hostile))
assert.ok(report.startsWith('\ufeff"行","列"'))
assert.match(report,/U\+200B/)
assert.doesNotMatch(report,/SUM|<script>|\+3|42|\u202e/)
assert.equal(report.trimEnd().split('\r\n').length,inspect(hostile).events.length+1)
assert.doesNotMatch(report,/(?:^|,)"[\s]*[=+@-]/m)
const many = inspect(Array(20000).fill(pair('  ')).join('\t'))
assert.equal(many.changes,20000)
assert.equal(many.suggestion,Array(20000).fill(normal).join('\t'))
assert.equal(inspect(pair(' '.repeat(100000))).suggestion,normal)
console.log('蒙古文间隔检查通过 · 保留原文、可选转换、码位定位、批量与 CSV')
