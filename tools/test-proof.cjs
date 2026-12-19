// node tools/test-proof.cjs — no third-party dependencies.
'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const proof = require('./proof.js')
const html = fs.readFileSync(path.join(__dirname,'../docs/proof.html'),'utf8')
const rows = JSON.parse(html.match(/<script id="records" type="application\/json">([\s\S]*?)<\/script>/)[1])
const {inspect} = proof.index(rows)
const hit = (s,opts) => {
  const result = inspect(s,opts)
  assert.equal(result.hits.length,1,s)
  return result.hits[0]
}
const city = 'ᠬᠥᠬᠡᠬᠣᠲᠠ', attested = 'ᠬᠥᠬᠡᠬᠤᠲᠠ', other = 'ᠬᠥᠬᠡᠬᠥᠲᠠ'
const yongxing = 'ᠶᠦᠩ ᠰᠢᠩ ᠲᠣᠰᠬᠣᠨ'
const village = hit(yongxing+'\u180eᠤ')
assert.equal(village.raw,yongxing)
assert.equal(village.candidates[0].row.code,'150821402204')
assert.equal(village.candidates[0].row.primary.mn,yongxing+'\u180eᠤ')
assert.equal(hit(city).kind,'原字相合')
const different = hit(attested)
assert.equal(different.kind,'有据异写')
assert.equal(different.candidates[0].row.mn,city)
assert.equal(different.candidates[0].via.mn,attested)
assert.ok(different.candidates[0].via.url)
assert.equal(hit(yongxing.replace(' ','  ')).kind,'间隔差异')
assert.equal(hit(yongxing.replace(' ','\u202f')).kind,'间隔差异')
assert.equal(hit(city.replace('ᠡ','ᠡ\u180b')).kind,'字符差异')
assert.equal(hit(city.replace('ᠡ','ᠡ\u200b')).kind,'字符差异')
assert.equal(hit(city.replace('ᠡ','ᠡ\u180e')).kind,'字符差异')
assert.equal(hit('ᠪᠠᠶᠠᠨᠬᠠᠩᠭ᠋ᠠᠢ').kind,'多地候选')
assert.deepEqual(inspect(other),{hits:[],review:0,ambiguous:0})
assert.equal(hit(other,{near:true}).kind,'一字之差')
for (const boundary of ['\t','\r','\n','\u2028','\u2029','。','᠃','X']) {
  assert.equal(inspect(city.replace('ᠡ','ᠡ'+boundary)).hits.length,0)
}
for (const s of ['ᠪ'+city,city+'ᠪ','123','🙂','呼和浩特市','', 'ᠮ'.repeat(50000)]) {
  assert.equal(inspect(s).hits.length,0)
}
const mixed = '🙂'+city+'\r\n文🦌'+attested+'。'+city+'\u2028'+yongxing
const report = inspect(mixed)
assert.equal(report.review,1)
assert.deepEqual(report.hits.map(h=>[h.line,h.column]),[[1,2],[2,3],[2,12],[3,1]])
for (const h of report.hits) assert.equal(mixed.slice(h.offset,h.end),h.raw)
assert.throws(()=>inspect(42),TypeError)
assert.throws(()=>inspect('A'.repeat(proof.LIMIT+1)),RangeError)
const csv = proof.csv(inspect('=PRIVATE+1\t'+attested+'\n@SECRET').hits)
assert.ok(csv.startsWith('\ufeff"行","列"'))
assert.match(csv,/150100/)
assert.ok(!csv.includes(attested))
assert.doesNotMatch(csv,/PRIVATE|SECRET/)
const attack = {...rows[0],name:'=1+2',path:'\t＠formula',note:'<script>BAD'}
assert.match(proof.csv(proof.index([attack]).inspect(attack.mn).hits),/"'=1\+2"/)
const privateOnly = {...rows[0],mn:city,primary:{url:''},variants:[]}
const limited = proof.index([privateOnly])
assert.equal(limited.inspect(city).hits[0].kind,'出处待核')
assert.equal(limited.inspect(other,{near:true}).hits.length,0)
for (const row of rows) {
  const m = hit(row.mn)
  assert.equal(m.raw,row.mn,row.code)
  assert.ok(m.candidates.some(c=>c.row.code===row.code),row.code)
  for (const src of row.variants) {
    const v = hit(src.mn)
    assert.ok(v.candidates.some(c=>c.row.code===row.code && c.via?.url===src.url),src.url)
  }
}
console.log('校对通过 · '+rows.length+' 条地名、公开异写、词边界、码位、歧义、导出和超长输入')
