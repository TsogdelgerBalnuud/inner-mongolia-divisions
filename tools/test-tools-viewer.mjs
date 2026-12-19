import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const path=process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser=await chromium.launch({executablePath:existsSync(path)?path:undefined})
try {
  for(const width of [320,390,1280]){
    const page=await browser.newPage({offline:true,viewport:{width,height:820}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(process.argv[2]||'docs/tools.html').href)
    const cards=page.locator('nav a:visible')
    assert.equal(await cards.count(),15)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    for(const [q,href] of [['标牌','signs'],['sqlite','offline'],['Excel','local'],['校对','proof']]){
      await page.fill('#filter',q)
      assert.equal(await cards.count(),1)
      assert.equal(await cards.getAttribute('href'),'./'+href+'.html')
    }
    await page.fill('#filter','找不到的工具')
    assert.equal(await cards.count(),0)
    assert.ok(await page.isVisible('#none'))
    await page.fill('#filter','')
    assert.equal(await cards.count(),15)
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('OK 15 tools, offline filter, 320/390/1280')
} finally { await browser.close() }
