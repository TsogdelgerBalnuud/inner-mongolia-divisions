// Usage: node tools/test-spacing-viewer.mjs docs/spacing.html [screenshot-directory]
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {mkdir,readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const [input='docs/spacing.html',output] = process.argv.slice(2)
const html = await readFile(input,'utf8')
assert.doesNotMatch(html,/@@[A-Z_]+@@/)
assert.match(html,/data:font\/ttf;base64,/)
if (output) await mkdir(output,{recursive:true})
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await chromium.launch({headless:true, executablePath:existsSync(chrome) ? chrome : undefined})
try {
  for (const [name,width,height] of [['desktop',1280,960], ['mobile',375,812]]) {
    const page = await browser.newPage({viewport:{width,height},offline:true})
    const errors = []
    page.on('pageerror',error => errors.push(error.message))
    page.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()) })
    // Stub the OS clipboard to test both paths without replacing real user data.
    await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:{
      async writeText(value) {
        if (window.deny) throw new Error('denied')
        window.copied = value
      }
    }}))
    await page.goto(pathToFileURL(resolve(input)).href)
    await page.evaluate(() => document.fonts.ready)
    const $ = id => page.locator('#' + id)
    const text = id => $(id).textContent()
    const click = id => $(id).click()
    const download = async id => {
      const [file] = await Promise.all([page.waitForEvent('download'),click(id)])
      assert.equal(await file.failure(),null)
      return readFile(await file.path(),'utf8')
    }
    const fits = async () => assert.ok(await page.evaluate(() =>
      document.documentElement.scrollWidth <= innerWidth + 1), name+' horizontal layout overflow')
    assert.ok(await $('clear').isDisabled())
    assert.ok(await $('report').isDisabled())
    await click('example')
    assert.equal(await text('changes'),'1')
    assert.equal(await text('lines'),'5')
    assert.equal(await text('reviewCount'),'3')
    assert.equal(await text('verticalBefore'),'ᠬᠥᠬᠡ  ᠬᠣᠲᠠ')
    assert.equal(await text('verticalAfter'),'ᠬᠥᠬᠡ ᠬᠣᠲᠠ')
    assert.equal(await $('verticalBefore').evaluate(node => getComputedStyle(node).writingMode),'vertical-lr')
    assert.ok(await page.evaluate(() => document.fonts.check('24px DimingMongol','ᠬᠥᠬᠡ')))
    assert.match(await text('visible'),/空格×2/)
    assert.match(await text('rows'),/U\+180E/)
    await fits()
    if (name === 'mobile') assert.ok(await page.locator('.scroll').evaluate(node => node.scrollWidth <= node.clientWidth+1))
    if (output) await page.screenshot({path:join(output,'spacing-'+name+'.png'),fullPage:true})
    await click('nextLine')
    assert.match(await text('visible'),/NNBSP/)
    assert.equal(await text('currentLine'),'2 / 5')
    await click('prevLine')
    assert.equal(await text('currentLine'),'1 / 5')
    const example = await $('input').inputValue()
    await $('legacy').check()
    await $('nbsp').check()
    assert.equal(await text('changes'),'3')
    assert.equal(await text('reviewCount'),'1')
    assert.equal(await $('input').inputValue(),example)
    const suggestion = await $('suggestion').inputValue()
    assert.equal(suggestion,example.replace('  ',' ').replace('\u202f','\u180e').replace('\u00a0',' '))
    await click('copy')
    assert.equal(await page.evaluate(() => window.copied),suggestion)
    await page.evaluate(() => {window.deny = true})
    await click('copy')
    assert.match(await text('message'),/手动复制/)
    assert.equal(await $('suggestion').evaluate(e => e.selectionEnd-e.selectionStart),suggestion.length)
    assert.equal(await download('download'),suggestion)
    await $('filter').selectOption({label:'待核'})
    assert.equal(await page.locator('#rows tr').count(),1)
    await page.locator('#rows button').first().click()
    assert.equal(await text('currentLine'),'5 / 5')
    assert.equal(await $('input').evaluate(e => e.value.slice(e.selectionStart,e.selectionEnd)),'\u200b')
    await click('clear')
    assert.equal(await $('input').inputValue(),'')
    assert.equal(await $('suggestion').inputValue(),'')
    assert.equal(await text('lines'),'0')
    assert.ok(!await $('legacy').isChecked())
    assert.ok(await $('copy').isDisabled())
    const sample = '=1+2\t<img src="x" onerror="window.bad=true">\n🙂ᠠ  ᠡ\u200d\u180f\ufeff\u2060\u202e\ue234\nᠬᠠᠨ\u180eᠠ'
    await $('input').fill(sample)
    assert.equal(await $('input').inputValue(),sample)
    assert.equal(await $('suggestion').inputValue(),sample.replace('  ',' '))
    assert.equal(await page.locator('img').count(),0)
    assert.equal(await page.evaluate(() => window.bad),undefined)
    await $('filter').selectOption({label:'建议'})
    await page.locator('#rows button').first().click()
    assert.equal(await text('currentLine'),'2 / 3')
    assert.match(await text('visible'),/ZWJ.*FVS4.*BOM.*WJ.*RLO.*PUA/)
    assert.equal(await $('input').evaluate(e => e.value.slice(e.selectionStart,e.selectionEnd)),'  ')
    const csv = await download('report')
    assert.match(csv,/^\ufeff"行","列"/)
    assert.match(csv,/"2","3","\d+","2","U\+0020"/)
    assert.match(csv,/U\+180E/)
    assert.doesNotMatch(csv,/img|1\+2|onerror|\u202e/)
    assert.equal(csv.trim().split('\r\n').length,14)
    await $('input').fill(Array(200).fill('ᠠ  ᠡ').join('\n'))
    assert.equal(await text('changes'),'200')
    assert.equal(await page.locator('#rows tr').count(),40)
    await click('next')
    assert.match(await text('results'),/41–80/)
    await click('previous')
    assert.match(await text('results'),/1–40/)
    await $('input').fill('ᠠ'.repeat(400) + '\u200b'.repeat(330))
    assert.match(await text('visible'),/300/)
    await fits()
    await click('clear')
    assert.equal(await text('rows'),'')
    assert.deepEqual(errors,[])
    await page.close()
    console.log('间隔检查网页通过 · ' + name)
  }
} finally {
  await browser.close()
}
