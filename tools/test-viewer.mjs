// Usage: node test-viewer.mjs docs/index.html [screenshot-directory]
// Playwright is the only dependency. CHROME_PATH may override the browser executable.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [input = 'docs/index.html', output] = process.argv.slice(2);
const target = pathToFileURL(resolve(input)).href;
const html = await readFile(input, 'utf8');
assert.doesNotMatch(html, /@@(?:DATA|FONT|OFL|REPO|RAW)@@/);
if (output) await mkdir(output, {recursive: true});

const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({headless:true, executablePath:existsSync(chrome) ? chrome : undefined});
try {
  const page = await browser.newPage({viewport:{width:1380, height:890}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push('Unexpected request: '+req.url()); });
  page.setDefaultTimeout(5000);
  await page.context().setOffline(true);
  // Capture the copied string without touching the system clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text => { window.copied = text; }}});
  });
  const count = async n => assert.equal(await page.locator('.row').count(),n);
  const reset = async () => page.click('#reset');
  const shot = async name => {
    if (output) await page.screenshot({path:join(output, name+'.png'),fullPage:true});
  };

  await page.goto(target);
  const {source,records} = JSON.parse(await page.locator('#data').textContent());
  const confirmed = records.filter(r => r.status === '人工确认');
  const adjusted = source.spacing?.adjustedCodes ?? [];
  await page.evaluate(()=>document.fonts.ready);
  assert.ok(await page.evaluate(() => [...document.fonts].some(f=>f.family==='DimingMongol' && f.status==='loaded')));
  assert.match(await page.locator('#notice pre').textContent(),/SIL OPEN FONT LICENSE/);
  assert.equal(await page.locator('#downloads a[download]').count(),3);
  const links=await page.locator('#downloads a[download]').evaluateAll(links=>links.map(a=>a.href));
  for (const name of ['names.json','names.csv','full.json']) {
    assert.ok(links.some(link=>link.endsWith('/data/'+name)), name);
  }
  assert.match(await page.locator('#downloads a').first().getAttribute('href'), /^https:\/\/github\.com\//);
  if (source.version) assert.ok((await page.locator('#metadata').innerText()).includes(String(source.version)));
  await count(records.length);
  assert.equal(await page.locator('#sources .mong').count(),1);
  await shot('all');

  await page.goto(target+'#code=150421105');
  await count(1);
  assert.match(await page.locator('#path').innerText(), /150421105/);
  assert.equal(await page.locator('#extras a[href*=workbench]').getAttribute('href'),
               './workbench.html#contribute?scope=admin&code=150421105');
  await page.click('#extras button');
  assert.ok((await page.evaluate(()=>window.copied)).endsWith('#code=150421105'));
  await reset();
  await page.fill('#q','归绥市');
  await count(1);
  assert.match(await page.locator('#reason').innerText(), /1954/);
  await page.goto(target+'#review');
  await count(records.filter(r=>r.reviewFlags.length).length);
  await reset();
  await page.selectOption('#area','赤峰市');
  await page.selectOption('#county','150424');
  await count(records.filter(r=>r.parentCode==='150424'||r.code==='150424').length);
  await reset();
  await page.fill('#q','林西县新林镇');
  await count(1);
  assert.match(await page.locator('#path').innerText(), /150424102/);
  await page.fill('#q','新林镇');
  await count(2);
  assert.match(await page.locator('#reason').innerText(), /中文同名/);
  await page.check('#variants');
  await page.fill('#q',records.find(r => r.code === '150102009').sources.find(s => s.excluded).mn);
  await count(0);
  for (const field of ['mnCyrillic','mn']) {
    const r=records.find(r=>r[field]);
    if (!r) continue;
    const query=field==='mn' ? r[field].replaceAll('\u180e','\u202f') : r[field];
    await page.fill('#q',query);
    assert.equal(await page.locator('.row').filter({hasText:r.code}).count(),1);
  }
  await page.fill('#q','ZZZ-unknown');
  await count(0);
  assert.ok(await page.locator('#others').isHidden());
  assert.ok(await page.locator('#next').isDisabled());
  await reset();

  for (const [control,field] of [['level','level'],['status','status'],['type','basis']]) {
    for (const value of new Set(records.map(r=>r[field]).filter(Boolean))) {
      await page.selectOption('#'+control,value);
      await count(records.filter(r=>r[field]===value).length);
    }
    await reset();
  }
  const area=records.find(r=>r.prefecture)?.prefecture;
  if (area) {
    await page.selectOption('#area',area);
    await count(records.filter(r=>r.prefecture===area || (r.name===area && r.level==='地级')).length);
    await reset();
  }

  async function checkRecord(r) {
    await page.locator('#list .row').filter({hasText:r.code}).first().click();
    assert.equal(await page.locator('#sources .mong').textContent(),r.mn);
    await page.click('#sources button');
    assert.equal(await page.evaluate(()=>window.copied),r.mn);
    assert.equal(await page.locator('#others').evaluate(e=>e.open),false);
    await page.click('#others summary');
    assert.deepEqual(await page.locator('#others .mong').allTextContents(),r.sources.map(s=>s.mn));
    assert.equal(await page.locator('#others .diff').count(),r.sources.length);
    await page.click('#others button >> nth=0');
    assert.equal(await page.evaluate(()=>window.copied),r.sources[0].mn);
  }
  if (confirmed.length) {
    await page.click('#confirmed');
    await count(confirmed.length);
    await shot('confirmed');
    if (confirmed.length>1) { await page.click('#next'); await page.click('#prev'); }
    for (const r of confirmed) await checkRecord(r);
    await reset();
    await page.goto(target+'#confirmed');
    await count(confirmed.length);
  } else {
    assert.ok(await page.locator('#confirmed').isHidden());
  }
  if (adjusted.length) {
    await page.goto(target+'#spacing');
    await count(adjusted.length);
    for (const code of adjusted) await checkRecord(records.find(r=>r.code===code));
    await shot('sources');
  }
  await reset();
  const longest=records.slice().sort((a,b)=>b.mn.length-a.mn.length)[0];
  await page.fill('#q',longest.code);
  for (const [width,height] of [[1380,890],[810,700],[390,800],[320,680]]) {
    await page.setViewportSize({width,height});
    await shot('long-'+width);
    const dims=await page.evaluate(()=>{
      const box=document.querySelector('#sources .mong');
      const {records}=JSON.parse(document.getElementById('data').textContent);
      const original=box.textContent;
      const g=document.createRange();
      const result={split:[],overflow:[],bodyWidth:document.body.scrollWidth};
      const line=parseFloat(getComputedStyle(box).lineHeight);
      for (const r of records) {
        box.textContent=r.mn;
        if (box.scrollHeight>box.clientHeight+1 || box.scrollWidth>box.clientWidth+1) result.overflow.push(r.code);
        for (const m of r.mn.matchAll(/[^ ]+/gu)) {
          g.setStart(box.firstChild,m.index);
          g.setEnd(box.firstChild,m.index+m[0].length);
          const xs=Array.from(g.getClientRects(),rect=>rect.left+rect.width/2);
          if (Math.max(...xs)-Math.min(...xs)>line/2) result.split.push(r.code);
        }
      }
      box.textContent=original;
      return result;
    });
    console.log(width,dims);
    assert.ok(dims.bodyWidth<=width);
    assert.deepEqual(dims.split,[]);
    assert.deepEqual(dims.overflow,[]);
  }
  assert.deepEqual(errors,[]);
  console.log('OK',records.length,'records',confirmed.length,'confirmed',adjusted.length,'spacing adjustments');
} finally {
  await browser.close();
}
