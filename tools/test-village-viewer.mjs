// Usage: node tools/test-village-viewer.mjs docs/villages.html [screenshot-directory]
// Playwright and Chrome. Works offline and leaves the system clipboard untouched.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [input = 'docs/villages.html', output] = process.argv.slice(2);
const target = pathToFileURL(resolve(input)).href;
const html = await readFile(input, 'utf8');
assert.doesNotMatch(html, /@@(?:PARENTS|VILLAGES|FONT|OFL|REPO|RAW)@@/);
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
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text => { window.copied = text; }}});
  });
  const count = async n => assert.equal(await page.locator('#count').textContent(), n.toLocaleString('en-US')+' 条');
  const reset = async () => page.click('#reset');
  const shot = async name => {
    if (output) await page.screenshot({path:join(output, name+'.png')});
  };
  const detail = async r => assert.ok((await page.locator('#identity').textContent()).includes(r.code),r.code);
  const copy = async selector => { await page.click(selector); return page.evaluate(() => window.copied); };
  const open = code => page.goto(target+'#code='+code);
  await page.goto(target);
  const rows = JSON.parse(await page.locator('#data').textContent());
  const parents = JSON.parse(await page.locator('#parents').textContent());
  const regular = rows.filter(r => ['嘎查','居委会','村委会'].includes(r.kind));
  const withRef = regular.filter(r => r.mnReference);
  const traced = regular.filter(r => r.trace28);
  const resolved = traced.filter(r => r.mnReference);
  const unresolved = traced.filter(r => !r.mnReference);
  const government = withRef.find(r => r.mnReference.kind === '内蒙古自治区民政厅');
  const adjusted = withRef.find(r => r.mnReference.original);
  assert.equal(rows.length,14592);
  assert.equal(regular.length,13905);
  assert.equal(traced.length,112);
  assert.equal(await page.locator('#downloads a[download]').count(),4);
  assert.equal(await page.locator('#downloads a[download="trace-112.csv"]').getAttribute('href'),
               await page.locator('#downloads').getAttribute('data-root') + '/data/trace-112.csv');
  assert.match(await page.locator('#notice pre').textContent(),/SIL OPEN FONT LICENSE/);
  await count(regular.length);
  assert.equal(await page.locator('.row').count(),50);
  await detail(regular[0]);
  await shot('villages');
  await page.click('#forward');
  await detail(regular[50]);
  await page.click('#prev');
  await detail(regular[49]);
  await page.click('#next');
  await detail(regular[50]);
  await page.click('#back');
  await detail(regular[0]);
  await page.fill('#page','279');
  await page.press('#page','Enter');
  await detail(regular[13900]);
  assert.equal(await page.locator('.row').count(),5);
  assert.ok(await page.isDisabled('#forward'));
  await page.locator('.row').last().click();
  assert.ok(await page.isDisabled('#next'));
  await page.selectOption('#scope','other');
  await count(687);
  await page.selectOption('#scope','all');
  await count(rows.length);
  for (const kind of new Set(rows.map(r => r.kind))) {
    await page.selectOption('#kind',kind);
    await count(rows.filter(r => r.kind === kind).length);
  }
  const virtual = rows.find(r => r.kind === '虚拟社区');
  await open(virtual.code);
  await count(1);
  assert.equal(await page.locator('#scope').inputValue(),'other');
  assert.match(await page.locator('#reason').textContent(),/统计占位/);
  await reset();
  await page.selectOption('#area','赤峰市');
  await count(regular.filter(r => r.prefecture === '赤峰市').length);
  await page.selectOption('#county','150424');
  await count(regular.filter(r => r.code.startsWith('150424')).length);
  await reset();
  await page.fill('#q','内蒙古自治区 呼和浩特市 › 新城区 › 海拉尔东路街道 › 公主府社区居委会');
  await count(1);
  await detail(regular[0]);
  await page.click('#with-mn');
  await count(withRef.length);
  await page.selectOption('#mn','none');
  await count(regular.length - withRef.length);
  await page.selectOption('#mn','gov');
  await count(withRef.filter(r=>!['OpenStreetMap','Wikidata'].includes(r.mnReference.kind)).length);
  for (const [key, group] of [['trace',traced],['resolved',resolved],['unresolved',unresolved]]) {
    await page.click('#stats a[href="#'+key+'"]');
    await page.waitForFunction(k => document.querySelector('#mn').value === k, key);
    assert.equal(page.url(),target+'#'+key);
    await count(group.length);
    if (group.length) {
      const r = group[0];
      await detail(r);
      assert.ok((await page.textContent('.trace')).includes(r.trace28.note));
      assert.match(await page.textContent('.trace h3'),r.mnReference ? /已补/ : /待补/);
      await page.click('.trace > details summary');
      assert.deepEqual(await page.locator('.trace li').allTextContents(), r.trace28.queries);
      await page.fill('#q',r.code);
      await count(1);
      assert.equal(page.url(),target);
    }
    await reset();
    await page.selectOption('#mn',key);
    await count(group.length);
  }
  await shot('villages-trace');
  const mapCandidate = traced.find(r => r.trace28.mapMn);
  if (mapCandidate) {
    await open(mapCandidate.code);
    await page.click('.trace .map summary');
    assert.equal(await page.textContent('.trace .map .mong'),mapCandidate.trace28.mapMn);
  }
  // Check all sources, including those in later pages, without following any links.
  assert.deepEqual(await page.evaluate(() => {
    const failed = [];
    for (const r of records.filter(r => r.trace28)) {
      const box = document.createElement('div');
      traceEvidence(box, r);
      const t = r.trace28;
      const sources = [...box.querySelectorAll('.links a')];
      const map = box.querySelector('.map');
      if (!box.textContent.includes(t.checkedOn) || sources.length !== t.urls.length ||
          sources.some((a, i) => a.href !== new URL(t.urls[i]).href) ||
          [...box.querySelectorAll('a')].some(a => a.target !== '_blank' || a.rel !== 'noopener noreferrer') ||
          !map.textContent.includes(t.mapQuery) || !map.textContent.includes(t.mapNote) ||
          map.querySelector('a').hostname !== 'map.onon.cn' ||
          (map.querySelector('.mong')?.textContent || '') !== (t.mapMn || '')) failed.push(r.code);
    }
    return failed;
  }),[]);
  await reset();
  await page.fill('#q','No-Results');
  await count(0);
  assert.ok(await page.isDisabled('#page'));
  assert.ok(await page.isDisabled('#next'));
  assert.equal(await page.locator('#extras button').count(),0);
  await open(government.code);
  await count(1);
  await detail(government);
  assert.equal(await page.locator('.brief a[href^="./index.html"]').getAttribute('href'),
               './index.html#code=' + government.townCandidateCode);
  assert.ok((await copy('#extras button:nth-child(4)')).endsWith('/villages.html#code='+government.code));
  assert.equal(await page.locator('#extras a').first().getAttribute('href'),
               './workbench.html#contribute?scope=history&code=' + government.code);
  assert.equal(await page.locator('#sources .mong').textContent(),government.mnReference.mn);
  const mnPath = ['150000',government.code.slice(0,4)+'00',government.code.slice(0,6),government.townCandidateCode]
                 .map(key=>parents[key]).join('') + government.mnReference.mn;
  await page.fill('#q',mnPath.replaceAll('\u180e','\u202f'));
  await count(1);
  await detail(government);
  await shot('government');
  await page.goto(target+'#onon');
  await page.waitForFunction(() => document.querySelector('#mn').value === 'onon');
  await count(regular.filter(r => r.mapReview).length);
  await open('150207202201');
  assert.match(await page.textContent('.brief'), /首条为药企/);
  await open('150425104208');
  assert.match(await page.textContent('.brief'), /关东车村村民委员会/);
  assert.match(await page.textContent('.brief'), /关东车村委会/);
  await open('150303104240');
  assert.equal(await page.locator('.brief a[href*="record="]').getAttribute('href'),
               './review.html#code=150303&record=150303104240');
  await open(adjusted.code);
  assert.equal(await copy('#sources .caption button'), adjusted.mnReference.mn);
  await page.click('article summary');
  assert.equal(await copy('article details button'), adjusted.mnReference.original);
  await page.evaluate(()=>document.fonts.ready);
  assert.ok(await page.evaluate(()=>[...document.fonts].some(f=>f.family==='DimingMongol' && f.status==='loaded')));
  const longest = withRef.reduce((a,b)=>a.mnReference.mn.length>b.mnReference.mn.length ? a : b);
  await open(longest.code);
  for (const [width,height] of [[1380,890],[810,700],[390,800],[320,680]]) {
    await page.setViewportSize({width,height});
    await shot('villages-'+width);
    if (output && width <= 800) {
      await page.locator('#sources .mong').first().scrollIntoViewIfNeeded();
      await shot('villages-mn-'+width);
      await page.evaluate(() => window.scrollTo(0,0));
    }
    const result = await page.evaluate(() => {
      const box = document.querySelector('#sources .mong');
      const original = box.textContent;
      const overflow = [], split = [];
      const range = document.createRange();
      const line = parseFloat(getComputedStyle(box).lineHeight);
      for (const r of JSON.parse(document.getElementById('data').textContent)) {
        if (!r.mnReference && !r.mapReview && !r.trace28?.mapMn) continue;
        for (const text of [r.mnReference?.mn,r.mnReference?.original,r.mnReference?.attested,r.mapReview?.mn,r.trace28?.mapMn].filter(Boolean)) {
          box.textContent = text;
          if (box.scrollHeight>box.clientHeight+1 || box.scrollWidth>box.clientWidth+1) overflow.push(r.code);
          for (const m of text.matchAll(/[^ ]+/gu)) {
            range.setStart(box.firstChild,m.index);
            range.setEnd(box.firstChild,m.index+m[0].length);
            const xs=Array.from(range.getClientRects(),rect=>rect.left+rect.width/2);
            if (Math.max(...xs)-Math.min(...xs)>line/2) split.push(r.code);
          }
        }
      }
      box.textContent = original;
      return {width:document.body.scrollWidth, overflow, split};
    });
    console.log(width, result);
    assert.ok(result.width<=width);
    assert.deepEqual(result.overflow,[]);
    assert.deepEqual(result.split,[]);
  }
  // Source text is inert, and only the project and known HTTPS source hosts can be linked.
  assert.equal(await page.evaluate(() => {
    const box = document.createElement('div');
    for (const u of ['javascript:alert(1)','https://mzt.nmg.gov.cn.example.com','https://user@www.wikidata.org',
                     'http://xzqh.org', 'https://xzqh.org.example.com', 'https://user@xzqh.org', 'https://xzqh.org:8080']) {
      link(box,'bad',u);
      link(box,'bad',u,true);
    }
    add(box,'p','<img onerror="bad">');
    return box.querySelectorAll('img,a').length;
  }),0);
  assert.deepEqual(errors,[]);
  console.log('OK',rows.length,'records',withRef.length,'regular rows with Mongolian references',
              traced.length,'traced',resolved.length,'resolved',unresolved.length,'unresolved');
} finally {
  await browser.close();
}
