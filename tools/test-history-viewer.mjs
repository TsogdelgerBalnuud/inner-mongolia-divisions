// Run with Playwright and Chrome. No server or network required.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdir,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
const [input='docs/history.html',output] = process.argv.slice(2);
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({headless:true,executablePath:existsSync(chrome)?chrome:undefined});
try {
  if (output) await mkdir(output,{recursive:true});
  const page = await browser.newPage({acceptDownloads:true});
  const errors = [];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',r=>{if (/^https?:/.test(r.url())) errors.push(r.url())});
  const rows = page.locator('#results tr');
  const check = async name=>{
    for (const width of [1360,810,760,390,320]) {
      await page.setViewportSize({width,height:880});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+width);
      if (output && [1360,390].includes(width)) {
        await page.screenshot({path:join(output,'history-'+name+width+'.png')});
      }
    }
  };
  const example = name=>page.locator('#examples button',{hasText:name}).click();
  await page.goto(pathToFileURL(resolve(input)).href);
  await page.waitForSelector('#results tr',{timeout:5000});
  assert.equal(await page.locator('#sources li').count(),9);
  await check('compare');
  await example('最近两期');
  assert.equal(await rows.count(),0);
  assert.ok(await page.locator('#export').isDisabled());
  assert.match(await page.innerText('#empty'),/完全一致/);
  await page.selectOption('#kind',{label:'全部'});
  assert.equal(await rows.count(),30);
  await page.click('#next');
  assert.match(await page.innerText('#page'),/^2 /);
  await page.selectOption('#before','6');
  await page.fill('#q','150102000');
  assert.equal(await rows.count(),1);
  assert.match(await rows.first().innerText(),/未变/);
  await example('呼和浩特市');
  assert.equal(await rows.count(),15);
  assert.match(await page.innerText('#results'),/中山东路/);
  await example('清真街道');
  assert.equal(await rows.count(),1);
  assert.match(await page.innerText('#results'),/团结街道/);
  const download = page.waitForEvent('download');
  await page.click('#export');
  const file = await download;
  const csv = await readFile(await file.path(),'utf8');
  assert.match(csv,/^\ufeff/);
  assert.match(csv,/"同码异名","150502006","2018-12-31","150502006","清真街道"/);
  assert.equal(csv.trimEnd().split('\r\n').length,2);
  await page.click('a[href="#notices"]');
  await page.waitForSelector('#before',{state:'hidden'});
  await example('乌达区');
  assert.match(await page.innerText('#results'),/2021-12-30/);
  await check('notices');
  await page.click('a[href="#edits"]');
  await example('美丽河镇');
  await page.waitForSelector('.mn');
  assert.equal(await page.locator('.mn').count(),2);
  await check('edits');
  assert.deepEqual(errors,[]);
  console.log('历年名录对照通过 · 桌面和手机、跨期检索、原码、公告、校订、离线 CSV');
} finally {
  await browser.close();
}
