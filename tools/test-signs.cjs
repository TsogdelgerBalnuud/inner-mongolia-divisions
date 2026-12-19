// node tools/test-signs.cjs [docs/signs.html] ‒ no dependencies or network.
'use strict'
const fs = require('node:fs')
const assert = require('node:assert/strict')
const api = require('./sign-vectors.js')
const html = fs.readFileSync(process.argv[2]||'docs/signs.html','utf8')
function read(id) {
  const marker='<script id="'+id+'" type="application/json">'
  assert.ok(html.includes(marker))
  const pos=html.indexOf(marker)+marker.length
  return JSON.parse(html.slice(pos,html.indexOf('</script>',pos)))
}
const names=read('names')
const data=read('paths')
const available=names.filter(r=>!r.reason)
assert.ok(available.length>1600)
const blocked=names.find(r=>r.form==='专名参考')
assert.throws(()=>api.design(data,blocked,'standard','pine',true))
for (const item of available) {
  for (const size of Object.keys(api.sizes)) {
    const scene=api.design(data,item,size,'pine',true)
    const [mn,zh]=scene.paths.slice(-2).map(p=>api.bounds(p.points))
    for (const b of [mn,zh]) {
      assert.ok(b.t>scene.h*.1 && b.b<scene.h*.9,item.code)
      assert.ok(b.l>scene.w*.1 && b.r<scene.w*.9,item.code)
    }
    assert.ok(mn.r<scene.w*.47&&zh.l>scene.w*.53,item.code)
  }
}
for(const code of ['150100','150000','150821402204','150722']) {
  const item=available.find(r=>r.code===code)
  const scene=api.design(data,item,'a4','ivory',false)
  const svg=api.svg(scene,'test')
  const pdf=api.pdf(scene,'test')
  assert.ok(svg.startsWith('<svg'))
  assert.ok(svg.includes('width="210mm" height="297mm"'))
  assert.ok(svg.includes(item.mn))
  assert.ok(!/NaN|Infinity|<text|<image|<script|<foreignObject|<font/.test(svg))
  assert.match(pdf,/^%PDF-1\.4\n/)
  assert.ok(!/NaN|Infinity|\/Font|\/Image/.test(pdf))
  assert.equal(pdf.length,Buffer.byteLength(pdf))
  const ptr=Number(pdf.match(/startxref\n(\d+)\n%%EOF/)[1])
  const refs=pdf.slice(ptr).split('\n')
  assert.equal(refs[0],'xref')
  for(let i=1;i<=5;i++) {
    const off=Number(refs[i+2].slice(0,10))
    assert.ok(pdf.slice(off).startsWith(i+' 0 obj\n'))
  }
  const stream=pdf.match(/\/Length (\d+) >>\nstream\n([\s\S]+?)endstream/)
  assert.equal(stream[2].length,Number(stream[1]))
}
console.log('Verified vector bounds for '+available.length+' signs at all sizes, plus SVG & PDF structure')
