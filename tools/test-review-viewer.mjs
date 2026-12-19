// Usage: node tools/test-review-viewer.mjs docs/review.html [screenshot-directory]
// Requires Playwright and Chrome. Loads a local page with networking disabled.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [input = 'docs/review.html', output] = process.argv.slice(2);
assert.doesNotMatch(await readFile(input, 'utf8'), /@@[A-Z_]+@@/);
if (output) await mkdir(output, {recursive:true});
const target = pathToFileURL(resolve(input)).href;
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({headless:true, executablePath:existsSync(chrome) ? chrome : undefined});
try {
  const page = await browser.newPage({viewport:{width:1380,height:890}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push('Unexpected request: '+req.url()); });
  page.setDefaultTimeout(5000);
  await page.context().setOffline(true);
  await page.goto(target);
  const rows = JSON.parse(await page.textContent('#data'));
  const count = async n => assert.equal(await page.locator('#list .row').count(), n);
  const reset = () => page.click('#reset');
  const selected = async row => {
    assert.equal(await page.textContent('#name'), row.county);
    assert.equal(await page.textContent('#badge'), row.scope);
    assert.equal(await page.getAttribute('.row[aria-current=true]', 'data-code'), row.code);
    for (const [id, n] of [['base',row.baseCount], ['matches',row.matchedCount], ['total',row.docs.length]]) {
      assert.equal(await page.textContent('#'+id), n.toLocaleString('en-US'));
    }
  };
  const allNames = row => row.docs.flatMap(doc => doc.names);
  const sample = rows.find(row => row.code === '150403');
  assert.ok(sample);
  await count(rows.length);
  await selected(rows[0]);
  assert.ok((await page.textContent('#audit')).includes(rows[0].audit.note));
  for (const type of new Set(rows.map(row => row.listType).filter(Boolean))) {
    await page.selectOption('#scope',type);
    await count(rows.filter(row => row.listType === type).length);
    assert.ok((await page.textContent('#audit')).includes(type));
  }
  await reset();
  assert.ok(await page.locator('a[href="./index.html"]').count());
  assert.ok(await page.locator('a[href="./villages.html"]').count());
  for (const scope of new Set(rows.map(row => row.scope))) {
    await page.selectOption('#scope',scope);
    await count(rows.filter(row => row.scope === scope).length);
  }
  await reset();
  await page.selectOption('#area', sample.prefecture);
  await count(rows.filter(row => row.prefecture === sample.prefecture).length);
  await page.selectOption('#scope',sample.scope);
  await count(rows.filter(row => row.prefecture === sample.prefecture && row.scope === sample.scope).length);
  await page.click('.row[data-code="150403"]');
  await selected(sample);
  assert.equal(new URL(page.url()).hash, '#code=150403');
  await reset();
  await page.fill('#q', '150429203');
  const town = page.locator('#audit details[open] details[open]');
  assert.equal(await town.count(),1);
  assert.match(await town.innerText(), /存金沟乡/);
  assert.match(await town.innerText(), /程家营子、陶家营子/);
  assert.ok((await town.locator('a').first().getAttribute('href')).startsWith('https://www.ningchengxian.gov.cn/'));
  await reset();
  await page.fill('#q','No-results-000');
  await count(0);
  assert.equal(await page.locator('article').count(),0);
  assert.equal(await page.isVisible('#metrics'), false);
  await page.goto(target+'#code=150403');
  await page.waitForSelector('.row[data-code="150403"][aria-current=true]');
  await selected(sample);
  assert.equal(await page.locator('article').count(),sample.docs.length);
  for (const [i, doc] of sample.docs.entries()) {
    const article = page.locator('article').nth(i);
    const meta = await article.locator('.meta').textContent();
    for (const date of [doc.published,doc.asOf,doc.checkedOn]) assert.ok(meta.includes(date || '未标注'));
    assert.equal(await article.locator('.tag').first().textContent(),doc.scope);
    if (doc.note) assert.equal(await article.locator('.note').textContent(),doc.note);
    if (doc.url?.startsWith('https://')) assert.equal(await article.locator('.line a').getAttribute('href'),new URL(doc.url).href);
    if (!doc.names.length) continue;
    const details = article.locator('details');
    if (await details.getAttribute('open') === null) await details.locator('summary').click();
    await details.locator('tbody').waitFor();
    assert.equal(await details.locator('tbody tr').count(),doc.names.length);
    await details.locator('summary').click();
    assert.equal(await details.locator('table').isVisible(),false);
  }
  const hit = allNames(sample).find(n => n.matchedCode && n.town);
  assert.ok(hit);
  await page.fill('#q', [sample.county,hit.town,hit.name].join(' '));
  await selected(sample);
  const villageLink = code => page.locator('a[href="./villages.html#code='+code+'"]');
  assert.ok(await villageLink(hit.matchedCode).count());
  await page.fill('#q',hit.matchedCode);
  await count(1);
  assert.ok(await villageLink(hit.matchedCode).count());
  await reset();
  await page.check('#unmatched');
  const pending = rows.filter(row => allNames(row).some(n => !n.matchedCode));
  await count(pending.length);
  const withCandidate = pending.find(row => allNames(row).some(n => !n.matchedCode && n.candidateCode));
  if (withCandidate) {
    const candidate = allNames(withCandidate).find(n => !n.matchedCode && n.candidateCode);
    await page.fill('#q',candidate.candidateCode);
    assert.ok((await villageLink(candidate.candidateCode).first().textContent()).includes('候选'));
  }
  await page.goto(target+'#code=150303&record=150303104240');
  await page.waitForFunction(() => document.querySelector('#q').value === '150303104240');
  assert.ok((await page.textContent('#sources')).includes('拉僧庙镇'));
  await page.goto(target+'#committee');
  await page.waitForFunction(() => document.querySelector('#committee').checked);
  await count(rows.filter(r => allNames(r).some(n => n.committeeName)).length);
  await reset();
  await page.check('#unmatched');
  const longest = pending.reduce((a,b) => allNames(a).length > allNames(b).length ? a : b);
  await page.fill('#q', longest.code);
  await selected(longest);
  assert.equal(await page.locator('tbody tr').count(),allNames(longest).filter(n => !n.matchedCode).length);
  assert.equal(await page.locator('td .good').count(),0);
  await reset();
  await page.click('.row[data-code="150403"]');
  await page.locator('details').first().evaluate(d => { if (!d.open) d.querySelector('summary').click(); });
  await page.locator('details[open] table').first().waitFor();
  for (const [width,height] of [[1380,890],[980,800],[810,750],[720,720],[390,800],[320,680]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(() => {
      window.scrollTo(0,0);
      document.querySelector('section').scrollTop = 0;
    });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    if (output) {
      await page.screenshot({path:join(output,'review-'+width+'.png')});
      if (width <= 390) {
        await page.locator('tbody tr').first().scrollIntoViewIfNeeded();
        await page.screenshot({path:join(output,'review-table-'+width+'.png')});
      }
    }
    const overflow = await page.evaluate(() => [...document.querySelectorAll('html,body,nav,main,aside,section,article,details,.table,tbody tr,td')]
      .filter(node => node.clientWidth && node.scrollWidth > node.clientWidth+1)
      .map(node => [node.tagName,node.clientWidth,node.scrollWidth]).slice(0,5));
    assert.deepEqual(overflow, [], 'Horizontal overflow at '+width+': '+JSON.stringify(overflow));
  }
  assert.equal(await page.evaluate(() => {
    const box = document.createElement('div');
    for (const url of ['javascript:alert(1)','https://user@www.gov.cn','file:///tmp','data:text/plain,hello']) sourceLink(box,url);
    add(box, 'p', '<img onerror="bad">');
    return box.querySelectorAll('img,a').length;
  }),0);
  assert.deepEqual(errors,[]);
  console.log('OK',rows.length,'counties,',rows.flatMap(row => row.docs).length,'source entries');
} finally {
  await browser.close();
}
