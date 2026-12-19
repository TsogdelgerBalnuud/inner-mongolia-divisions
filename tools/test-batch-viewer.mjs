// Usage: node tools/test-batch-viewer.mjs docs/batch.html [screenshot-directory]
// Playwright and Chrome. Open a local file offline and mock clipboard writes.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [input = 'docs/batch.html', output] = process.argv.slice(2);
const html = await readFile(input, 'utf8');
assert.doesNotMatch(html, /@@(?:FONT|OFL|DATA|MATCH|REPO|RAW)@@/);
const {version, records} = JSON.parse(html.match(/<script id="data" type="application\/json">(.*?)<\/script>/s)[1]);
if (output) await mkdir(output, {recursive:true});
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({headless:true, executablePath:existsSync(chrome) ? chrome : undefined});
try {
  const page = await browser.newPage({viewport:{width:1380,height:890}, acceptDownloads:true});
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push('Unexpected request: '+req.url()); });
  await page.context().setOffline(true);
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text => { window.copied = text; }}});
  });
  await page.goto(pathToFileURL(resolve(input)).href);
  const rows = page.locator('#body tr');
  const stats = async (...values) => assert.deepEqual((await page.locator('.stat b').allTextContents()).map(Number),values);
  const run = async text => {
    if (text != null) await page.fill('#input',text);
    await page.click('#run');
  };
  const file = buffer => page.setInputFiles('#file',{name:'名单.csv', mimeType:'text/csv', buffer});
  const filter = name => page.selectOption('#filter', {label:name});
  const selectedCols = () => page.locator('#cols :checked').evaluateAll(boxes => boxes.map(box=>+box.value));
  const download = async () => {
    const pending = page.waitForEvent('download');
    await page.click('#save');
    const csv = await pending;
    assert.ok(csv.suggestedFilename().endsWith(version+'.csv'));
    const bytes = await readFile(await csv.path());
    assert.deepEqual([...bytes.subarray(0,3)], [239,187,191]);
    // Verify the downloaded spreadsheet independently of the browser's parser.
    const [head, ...lines] = bytes.subarray(3).toString('utf8').trimEnd().split('\r\n').map(line => {
      assert.match(line,/^"(?:[^"]|"")*"(?:,"(?:[^"]|"")*")*$/u);
      return Array.from(line.matchAll(/(?:^|,)"((?:[^"]|"")*)"/gu), m => m[1].replaceAll('""','"'));
    });
    assert.equal(new Set(head).size,head.length,'Duplicate field names in downloaded CSV: '+head.join(','));
    return lines.map(line => {
      assert.equal(line.length,head.length);
      return Object.fromEntries(head.map((field,i) => [field,line[i]]));
    });
  };
  const shot = async name => {
    await page.evaluate(() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    if (output) await page.screenshot({path:join(output,'batch-'+name+'.png')});
  };
  await stats(0,0,0,0);
  assert.ok(await page.isDisabled('#save'));
  assert.ok(await page.isDisabled('#copy'));
  assert.equal(await page.textContent('#version'),'v'+version);
  for (const link of ['index','villages','review']) assert.ok(await page.locator('a[href="./'+link+'.html"]').count());
  await page.click('#demo');
  await stats(5,3,1,1);
  assert.equal(await rows.count(),5);
  const village = records.find(r => r.code==='152223106201');
  const committee = records.find(r => r.code==='150425104208');
  const city = records.find(r => r.code==='150100');
  const ambiguous = records.filter(r => r.placeName==='和平村');
  const choice = ambiguous.find(r => !r.mn) || ambiguous[0];
  assert.ok(ambiguous.length > 1);
  for (const [i,r] of [village,committee,city].entries()) {
    const row = rows.nth(i);
    assert.equal(await row.locator('b').textContent(),r.placeName);
    assert.equal(await row.locator('.mn[lang="mn-Mong"]').textContent(),r.mn);
    assert.ok((await row.textContent()).includes(r.asOf));
    assert.ok((await row.textContent()).includes(r.form));
    const links = await row.locator('a').evaluateAll(nodes => nodes.map(a=>a.getAttribute('href')));
    assert.ok(links.includes((r.level==='村级'?'./villages':'./index')+'.html#code='+r.code));
    for (const url of [r.url,r.evidenceUrl].filter(Boolean)) assert.ok(links.includes(url));
  }
  await rows.first().getByRole('button',{name:'复制蒙古文'}).click();
  assert.equal(await page.evaluate(()=>window.copied),village.mn);
  assert.equal(await rows.first().locator('.mn').evaluate(n=>getComputedStyle(n).writingMode),'vertical-lr');
  assert.ok(await page.evaluate(async()=>{ await document.fonts.ready; return document.fonts.check('23px DimingMongol'); }));
  const picker = page.locator('#body select').first();
  assert.equal(await picker.inputValue(),'');
  assert.equal(await picker.locator('option').count(),ambiguous.length+1);
  let out = await download();
  assert.deepEqual(out.map(r=>r['代码']),[village.code,committee.code,city.code,'','']);
  assert.equal(out[1]['地名'],committee.placeName);
  assert.equal(out[1]['底表机构原称'],committee.committee);
  assert.equal(out[1]['公开机构用例'],committee.organizations.join(' | '));
  assert.equal(out[1]['中文用例网址'],committee.evidenceUrl);
  assert.equal(out[0]['蒙古文'],village.mn);
  assert.equal(out[0]['蒙古文网址'],village.url);
  assert.equal(out[0]['蒙古文来源日期'],village.published);
  assert.equal(+out[3]['候选数'],ambiguous.length);
  assert.equal(out[3]['蒙古文'],'');
  assert.equal(out[4]['地名'],'');
  await filter('重名待选');
  assert.equal(await rows.count(),1);
  await picker.selectOption(choice.code);
  await stats(5,4,0,1);
  assert.equal(await rows.count(),0);
  assert.ok(await page.isDisabled('#save'));
  await filter('全部结果');
  assert.equal(await picker.inputValue(),choice.code);
  assert.equal((await download())[3]['匹配结果'],'手动选择');
  await filter(choice.mn ? '有蒙古文' : '待补蒙古文');
  assert.ok((await download()).some(r=>r['代码']===choice.code));
  await filter('未匹配');
  out = await download();
  assert.deepEqual(out.map(r=>r['序号']),['5']);
  await filter('全部结果');
  await picker.selectOption('');
  await stats(5,3,1,1);
  for (const [width,height] of [[1380,890],[980,800],[851,800],[720,720],[390,800],[320,680]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(() => {
      window.scrollTo(0,0);
      document.querySelector('#table').scrollTop = 0;
    });
    await shot(width);
    const overflow = await page.evaluate(()=>[...document.querySelectorAll('html,body,header,nav,main,aside,section,.stats,.line,.tabs,.tools,#setup,#cols,.table,td,footer')]
      .filter(n=>n.clientWidth && n.scrollWidth > n.clientWidth+1)
      .map(n=>[n.id||n.className||n.tagName,n.clientWidth,n.scrollWidth]));
    assert.deepEqual(overflow,[],'Horizontal overflow at '+width+': '+JSON.stringify(overflow));
    if (width <= 390) {
      await rows.first().evaluate(el=>el.scrollIntoView({block:'start'}));
      await shot('results-'+width);
      await picker.selectOption(choice.code);
      assert.equal(await picker.inputValue(),choice.code);
      await picker.selectOption('');
    }
  }
  await page.setViewportSize({width:1380,height:890});
  await page.click('#clear');
  await stats(0,0,0,0);
  await file(Buffer.from('\ufeff备注,旗县,乡镇,嘎查村,代码\r\n"北,""甲""",扎赉特旗,图牧吉镇,乌雅嘎查,150100\r\n缺末列,扎赉特旗,图牧吉镇,,150100\r\n=1+2,扎赉特旗,图牧吉镇,不存在嘎查,150100'));
  await page.waitForSelector('#cols input');
  assert.ok(await page.isChecked('#skip'));
  assert.deepEqual(await selectedCols(),[1,2,3]);
  await run();
  await stats(3,1,0,2);
  out = await download();
  assert.equal(out[0]['备注'],'北,"甲"');
  assert.equal(out[2]['备注'],"'=1+2");
  assert.equal(Object.values(out[0])[4],city.code);
  assert.equal(out[0]['代码'],village.code);
  assert.deepEqual(out.map(r=>r['地名']),[village.placeName,'','']);
  for (const [i,box] of (await page.locator('#cols input').all()).entries()) await box.setChecked(i===4);
  assert.deepEqual(await selectedCols(),[4]);
  await stats(0,0,0,0);
  assert.ok(await page.isDisabled('#save'));
  await run();
  await stats(3,3,0,0);
  assert.deepEqual((await download()).map(r=>r['地名']),Array(3).fill(city.placeName));
  await page.click('#copy');
  const copied = (await page.evaluate(()=>window.copied)).split('\r\n');
  assert.equal(copied.length,4);
  assert.ok(copied[3].startsWith("'=1+2\t"));
  await page.uncheck('#cols input:checked');
  await run();
  await stats(0,0,0,0);
  assert.match(await page.textContent('#notice'),/选择/);
  await run('地名\n'+[village.mn,committee.organizations[0],city.code,'<b>未知</b>',village.code].join('\n'));
  await stats(5,4,0,1);
  assert.equal(await rows.nth(3).locator('b').count(),0);
  assert.deepEqual((await download()).map(r=>r['代码']),[village.code,committee.code,city.code,'',village.code]);
  await run('旗县\t乡镇\t嘎查村\n扎赉特旗\t图牧吉镇\t乌雅嘎查\n扎赉特旗\t图牧吉镇\t');
  await stats(2,1,0,1);
  await run('150100\n扎赉特旗,图牧吉镇,乌雅嘎查');
  // A wider second row must be resolved to the village or rejected explicitly.
  if (await rows.count()) {
    assert.equal(await rows.nth(1).locator('b').textContent(),village.placeName);
  } else {
    assert.match(await page.textContent('#notice'),/列/);
  }
  const reference = records.find(r=>r.level==='村级' && r.mn && r.form==='专名参考');
  assert.ok(reference);
  await run([reference.code,'不存在的地名',reference.code].join('\n'));
  await stats(3,2,0,1);
  out = await download();
  assert.deepEqual(out.map(r=>r['蒙古文']),[reference.mn,'',reference.mn]);
  assert.equal(out[0]['写法类型'],'专名参考');
  assert.equal(out[1]['蒙古文网址'],'');
  await run(Array(101).fill('村名').join(','));
  await stats(0,0,0,0);
  assert.match(await page.textContent('#notice'),/100/);
  await run('"引号没有结束');
  await stats(0,0,0,0);
  assert.match(await page.textContent('#notice'),/引号/);
  await page.click('#example');
  await stats(5,3,1,1);
  await file(Buffer.from([0xff,0xfe,0x41,0x00]));
  await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('UTF-8'));
  await stats(0,0,0,0);
  assert.ok(await page.isDisabled('#save'));
  await run(Array(26).fill(city.code).join('\n'));
  await stats(26,26,0,0);
  assert.equal(await rows.count(),25);
  await page.click('#next');
  assert.equal(await rows.count(),1);
  assert.equal((await download()).length,26);
  await page.click('#prev');
  assert.equal(await rows.count(),25);
  assert.deepEqual(errors,[]);
  console.log('OK batch viewer',version,records.length,'records,',ambiguous.length,'和平村 candidates');
} finally {
  await browser.close();
}
