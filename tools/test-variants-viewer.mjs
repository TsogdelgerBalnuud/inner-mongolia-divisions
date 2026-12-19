import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const path=process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser=await chromium.launch({executablePath:existsSync(path)?path:undefined})
try {
 for(const width of [390,1200]){
  const p=await browser.newPage({viewport:{width,height:860},offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(process.argv[2]||'docs/variants.html').href)
  const count=()=>p.locator('article').count()
  assert.equal(await count(),2)
  await p.uncheck('#wide')
  assert.equal(await count(),1)
  await p.check('#wide')
  await p.fill('#q','巴彦杭盖')
  assert.equal(await count(),6)
  await p.selectOption('#county','152524')
  assert.equal(await count(),1)
  await p.click('#clear')
  await p.fill('#q','阿拉腾宝拉格')
  assert.match(await p.locator('.extra a').getAttribute('href'),/pdf#page=14$/)
  await p.fill('#q','独贵塔拉镇隆茂营村')
  assert.match(await p.locator('.extra a').innerText(),/牌匾整改/)
  await p.fill('#q','万通路街道塔利村')
  assert.match(await p.locator('article').innerText(),/东河街道[\s\S]+万通路街道/)
  await p.fill('#q','ᠪᠠᠶᠠᠨ ᠬᠠᠩᠭᠠᠢ')
  assert.ok(await count()>=4)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await p.fill('#q','巴彦')
  await p.click('#more')
  assert.equal(await count(),40)
  assert.deepEqual(errors,[])
  await p.close()
 }
 console.log('variant search passed')
} finally {await browser.close()}
