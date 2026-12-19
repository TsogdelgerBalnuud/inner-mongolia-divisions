// node tools/test-signs-viewer.mjs [docs/signs.html] [outdir] • optional Playwright.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {mkdir,readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'

const [input='docs/signs.html',outdir] = process.argv.slice(2)
const chrome=process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser=await chromium.launch({headless:true,executablePath:existsSync(chrome)?chrome:undefined})
try {
  if(outdir) await mkdir(outdir,{recursive:true})
  const page=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:1280,height:930}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('request',req=>{ if (/^https?:/.test(req.url())) errors.push(req.url()) })
  const $=id=>page.locator('#'+id)
  const query=word=>$('q').fill(word)
  const text=id=>$(id).textContent()
  const save=async id=>{
    const [file]=await Promise.all([page.waitForEvent('download'),$(id).click()])
    assert.equal(await file.failure(),null)
    assert.ok(file.suggestedFilename().endsWith('.'+id))
    if(outdir) await file.saveAs(join(outdir,file.suggestedFilename()))
    return readFile(await file.path(),'utf8')
  }
  const ready=async code=>{
    assert.equal(await text('code'),code)
    assert.equal(await page.locator('#preview svg').count(),1)
    assert.ok(await $('pdf').isEnabled()&&await $('svg').isEnabled())
  }
  const disabled=async ()=>{
    assert.equal(await page.locator('#preview svg').count(),0)
    assert.ok(await $('pdf').isDisabled()&&await $('svg').isDisabled())
  }
  const snap=async (width,title)=>{
    await page.setViewportSize({width,height:930})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
    if (outdir) await page.screenshot({path:join(outdir,title+'.png'),fullPage:true})
  }
  const url=pathToFileURL(resolve(input)).href
  await page.goto(url)
  await page.evaluate(()=>document.fonts.ready)
  await ready('150100')
  assert.match(await $('source').getAttribute('href'),/^https?:/)
  await snap(1280,'signs')
  await $('clear').click()
  await disabled()
  await query('永星村')
  if(await $('result').isVisible()) await page.locator('#hits button').filter({hasText:'150821402204'}).click()
  await ready('150821402204')
  await $('detail').locator('summary').click()
  assert.match(await text('old'),/永星村委会/)
  await page.locator('[data-value=ivory]').click()
  await page.locator('[data-value=a4]').click()
  await $('frame').uncheck()
  const svg=await save('svg')
  assert.ok(svg.includes('width="210mm"')&&svg.includes('#fffaf0')&&!svg.includes('plate-rim'))
  assert.ok(svg.includes('永星村') && svg.includes(await text('mn')))
  assert.ok((await save('pdf')).startsWith('%PDF-1.4'))
  await query('152524100206')
  if(await $('reason').isVisible()) {
    await disabled()
    assert.match(await text('reason'),/专名/)
  }
  await query('和平村')
  await disabled()
  assert.ok(await page.locator('#hits button').count()>1)
  await query('一个并不存在的地名')
  await disabled()
  await $('clear').click()
  await $('q').pressSequentially('150821402204')
  await ready('150821402204')
  await query('ᠬᠥᠬᠡᠬᠣᠲᠠ')
  if(await $('result').isVisible()) await page.locator('#hits button').filter({hasText:'150100'}).click()
  await ready('150100')
  await page.goto(url+'#code=150722')
  await ready('150722')
  await page.locator('[data-value=tall]').click()
  await page.locator('[data-value=blue]').click()
  await $('frame').check()
  await snap(390,'signs-mobile')
  await snap(320,'signs-narrow')
  await snap(760,'signs-tablet')
  await page.locator('a[href="#about"]').click()
  await ready('150722')
  await save('svg')
  await save('pdf')
  await page.goto(url+'#code=invalid')
  await disabled()
  assert.deepEqual(errors,[])
  console.log('Verified offline sign search, evidence, ambiguous names, guardrails and downloads')
} finally {
  await browser.close()
}
