// Run node tools/test-offline-viewer.mjs docs/offline.html [screenshot-directory].
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'node:http';
import { chromium } from 'playwright';

const [input = 'docs/offline.html', screenshots] = process.argv.slice(2);
if (screenshots) await mkdir(screenshots, {recursive:true});
const file = pathToFileURL(resolve(input));
const idx = JSON.parse(await readFile(new URL('offline/index.json', file), 'utf8'));
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || undefined});
const server = createServer(async (req,res)=>{
  const filename=req.url.slice(1);
  if(!/^(offline[.]html|offline[/]\d{6}[.](delta[.]json|sqlite))$/.test(filename)){
    res.writeHead(404);res.end();return;
  }
  const type = filename.endsWith('.html') ? 'text/html;charset=utf-8' :
    filename.endsWith('.json') ? 'application/json' : 'application/octet-stream';
  res.writeHead(200, {'Content-Type':type});
  res.end(await readFile(new URL(filename,file)));
});
try {
  // file: pages can only open same-folder JSON in some browsers. Test the actual
  // downloads with an loopback same-origin HTTP site backed by these local files.
  const local = await browser.newPage();
  await local.goto(file.href + '#150821');
  assert.ok(await local.isVisible('#local'));
  assert.equal(await local.locator('#title').innerText(),'五原县');
  await local.close();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const site = 'http://127.0.0.1:'+server.address().port+'/';
  for (const width of [1180, 375]) {
    const page = await browser.newPage({viewport:{width,height:900},acceptDownloads:true});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r=>{if (!r.url().startsWith(site)) errors.push(r.url())});
    await page.goto(site+'offline.html#150821');
    assert.equal(await page.locator('#title').innerText(), '五原县');
    assert.equal(await page.locator('#area option').count(), 107);
    if (screenshots) await page.screenshot({path:join(screenshots, 'offline-'+width+'.png'), fullPage:true});
    await page.selectOption('#city',{label:'兴安盟'});
    await page.fill('#search','乌拉盖');
    assert.ok(await page.isVisible('#nothing'));
    assert.ok(!await page.isVisible('#result'));
    await page.click('#reset');
    await page.fill('#search','乌拉盖');
    assert.equal(await page.locator('#code').innerText(),'152571');
    assert.equal(await page.locator('#area-kind').innerText(),'仅历史统计');
    assert.equal(await page.locator('#towns').innerText(),'—');
    await page.click('[data-code="152524"]');
    assert.equal(await page.locator('#title').innerText(),'苏尼特右旗');
    await page.click('summary');
    assert.ok((await page.locator('#command').innerText()).includes('152524.delta.json'));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    for (const [name, suffix, digest] of [['db','sqlite','sha256'],['delta','delta.json','deltaSha256']]) {
      const pending = page.waitForEvent('download', {timeout:5000});
      await page.click('#'+name);
      const item = await pending;
      assert.equal(item.suggestedFilename(), '152524.'+suffix);
      const sum = createHash('sha256').update(await readFile(await item.path())).digest('hex');
      assert.equal(sum,idx.packages['152524'][digest]);
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('offline viewer passed',width);
  }
} finally {
  await browser.close();
  server.close();
}
