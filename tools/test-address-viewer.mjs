import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import {pathToFileURL} from 'node:url'
import {readFile,existsSync} from 'node:fs'
import {promisify} from 'node:util'
const path=process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const b=await chromium.launch({executablePath:existsSync(path)?path:undefined})
try{
 for(const width of [375,1260]){
  const p=await b.newPage({offline:true,viewport:{width,height:850}})
  await p.goto(pathToFileURL(process.argv[2]||'docs/address.html').href)
  await p.click('#examples')
  assert.equal(await p.locator('article').count(),5)
  assert.match(await p.locator('#list').innerText(),/团结街道12号/)
  await p.check('#pending')
  assert.equal(await p.locator('article').count(),4)
  await p.uncheck('#pending')
  await p.check('#header')
  await p.fill('#column','2')
  await p.setInputFiles('#file',{name:'地址.csv',mimeType:'text/csv',buffer:Buffer.from('索引,地址\n=1,清真街道甲\n乙,和平村')})
  await p.getByText(/共 2 条/).waitFor()
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('#save')])
  const s=await promisify(readFile)(await d.path(),'utf8')
  assert.ok(s.includes("'=1") && s.includes('团结街道甲') && s.includes('和平村'))
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.fill('#input','已更改')
  assert.ok(await p.isDisabled('#save'))
  await p.close()
 }
 console.log('address conversion OK')
}finally{await b.close()}
