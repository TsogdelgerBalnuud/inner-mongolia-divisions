// Usage: node tools/test-toolkit-viewer.mjs docs/toolkit.html [screenshot-directory]
// Exercise a standalone local file with all networking disabled.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [input = 'docs/toolkit.html', output] = process.argv.slice(2);
const html = await readFile(input, 'utf8');
assert.doesNotMatch(html, /@@(?:FONT|OFL|KIT|PAYLOAD|REPO|RAW)@@/);
if (output) await mkdir(output, {recursive:true});
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({headless:true, executablePath:existsSync(chrome) ? chrome : undefined});
try {
  const page = await browser.newPage({viewport:{width:1360,height:860}});
  const errors = [];
  page.setDefaultTimeout(6000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => {
    if (/^https?:/.test(req.url())) errors.push('Unexpected network request: ' + req.url());
  });
  await page.context().setOffline(true);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text => { window.copied = text; }}});
  });

  const file = pathToFileURL(resolve(input)).href;
  const selectTab = async name => {
    await page.click('.tabs a[href="#' + name + '"]');
    await page.waitForSelector('#' + name + '-panel:visible');
    assert.equal(await page.locator('main section:visible').count(), 1);
    assert.equal(await page.locator('.tabs [aria-current]').getAttribute('href'), '#' + name);
  };
  const copy = async (locator, name) => {
    await page.evaluate(() => { window.copied = null; });
    await locator.getByRole('button', {name, exact:true}).click();
    return page.evaluate(() => window.copied);
  };
  const layout = async (name, widths = [1360,850,760,390,320]) => {
    if (output) await page.waitForSelector('#notice', {state:'hidden'});
    for (const width of widths) {
      await page.setViewportSize({width,height:width > 760 ? 860 : 780});
      await page.evaluate(() => {
        window.scrollTo(0,0);
        return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
      });
      const overflowing = await page.evaluate(() => [...document.querySelectorAll(
        'html,body,main,header,nav,section,aside,article,footer,.line,.actions,.record,.links,.choices,.results,.diming-picker'
      )].filter(n => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
        .map(n => [n.id || n.className || n.tagName, n.clientWidth, n.scrollWidth]));
      assert.deepEqual(overflowing, [], name + ' horizontal overflow at ' + width + ': ' + JSON.stringify(overflowing));
      if (output) await page.screenshot({path:join(output, 'toolkit-' + name + '-' + width + '.png'), fullPage:true});
    }
    await page.setViewportSize({width:1360,height:860});
  };

  await page.goto(file + '#address');
  const parsed = page.locator('#parsed');
  const picker = page.locator('#picked');
  const menus = page.locator('#menus select');
  const examples = page.locator('#examples button');
  const villageCode = '152223106201';
  const getPath = (code, scope) => page.evaluate(([code,scope]) => Diming.path(code, scope), [code,scope]);
  const village = await getPath(villageCode, 'history');
  const full = path => path.map(r => r.name).join('');
  const entry = village.at(-1);
  assert.equal(entry.name, '乌雅嘎查');
  assert.equal(village.length, 5);
  assert.equal(await page.textContent('#version'), 'v' + await page.evaluate(() => Diming.version));
  assert.equal(await page.inputValue('#input'), '内蒙古兴安盟扎赉特旗图牧吉镇乌雅嘎查12号');
  assert.equal(await parsed.locator('.name').textContent(), entry.name);
  assert.equal(await parsed.locator('code').textContent(), villageCode);
  assert.ok((await parsed.locator('.history').textContent()).includes(entry.asOf));
  assert.equal(await parsed.locator('.detail').textContent(), '12号');
  assert.equal(await parsed.locator('.recognized').textContent(), '内蒙古兴安盟扎赉特旗图牧吉镇乌雅嘎查');
  assert.equal(await parsed.locator('a').first().getAttribute('href'), './villages.html#code=' + villageCode);
  assert.equal(await parsed.locator('.mn[lang="mn-Mong"]').textContent(), entry.mn);
  assert.equal(await parsed.locator('.mn').evaluate(n => getComputedStyle(n).writingMode), 'vertical-lr');
  assert.ok(await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('26px DimingMongol'); }));
  assert.equal(await copy(parsed, '复制蒙古文'), entry.mn);
  assert.equal(await copy(parsed, '复制完整地址'), full(village) + '12号');
  assert.equal(await copy(parsed, '复制代码'), villageCode);
  assert.equal(await copy(parsed, '复制详情'), '12号');
  const address = JSON.parse(await copy(parsed, '复制 JSON'));
  assert.deepEqual(address.path, village);
  assert.equal(address.detail, '12号');
  assert.equal(address.manual, false);
  assert.equal(page.url(), file + '#address');
  await layout('address');

  await parsed.locator('a[href="#picker"]').click();
  await page.waitForSelector('#picker-panel:visible');
  assert.equal(await page.inputValue('#scope'), 'history');
  assert.deepEqual(await menus.evaluateAll(items => items.map(n => n.value)), village.slice(1).map(r => r.code));
  assert.equal(await copy(picker, '复制完整名称'), full(village));
  assert.equal(await copy(picker, '复制代码'), villageCode);
  const selected = JSON.parse(await copy(picker, '复制 JSON'));
  assert.deepEqual(selected.path, village);
  assert.equal(selected.complete, true);
  assert.equal(await picker.locator('a').getAttribute('href'), './villages.html#code=' + villageCode);
  await layout('picker');

  await page.click('#reset');
  assert.equal(await menus.nth(0).inputValue(), '');
  assert.ok(await menus.nth(1).isDisabled());
  for (const [i,row] of village.slice(1).entries()) await menus.nth(i).selectOption(row.code);
  assert.equal(await copy(picker, '复制代码'), villageCode);
  await menus.nth(1).selectOption('');
  assert.equal(await menus.nth(2).inputValue(), '');
  assert.ok(await menus.nth(3).isDisabled());
  assert.equal(JSON.parse(await copy(picker, '复制 JSON')).complete, false);
  await page.selectOption('#scope', 'admin');
  assert.equal(await menus.count(), 3);
  assert.equal(await menus.nth(0).inputValue(), '');
  const street = await getPath('150102001', 'admin');
  assert.equal(street.at(-1).name, '海拉尔东路街道');
  for (const [i,row] of street.slice(1).entries()) await menus.nth(i).selectOption(row.code);
  assert.equal(await copy(picker, '复制完整名称'), full(street));
  assert.equal(await picker.locator('a').getAttribute('href'), './index.html#code=150102001');
  assert.equal(JSON.parse(await copy(picker, '复制 JSON')).scope, 'admin');

  await selectTab('address');
  await examples.nth(1).click();
  assert.equal(await parsed.locator('code').textContent(), street.at(-1).code);
  assert.equal(await parsed.locator('.name').textContent(), street.at(-1).name);
  assert.equal(await copy(parsed, '复制完整地址'), full(street));
  await examples.nth(2).click();
  const choices = parsed.locator('.choices button');
  const count = await choices.count();
  assert.ok(count > 1);
  assert.equal(await parsed.locator('.actions button').count(), 0);
  await layout('candidates', [1360,320]);
  await page.fill('#input', '和平村3号楼');
  assert.equal(await choices.count(), 0);
  await page.press('#input', 'Enter');
  assert.equal(await choices.count(), count);
  const choice = await choices.nth(1).textContent();
  await choices.nth(1).click();
  const manual = JSON.parse(await copy(parsed, '复制 JSON'));
  assert.equal(manual.manual, true);
  assert.equal(manual.detail, '3号楼');
  assert.ok(choice.includes(manual.match.code));
  assert.equal(await copy(parsed, '复制完整地址'), full(manual.path) + '3号楼');
  await parsed.getByRole('button', {name:'重新选择'}).click();
  assert.equal(await choices.count(), count);
  await page.fill('#input', '呼和浩特市包头市');
  await page.click('#run');
  assert.match(await parsed.textContent(), /归属不一致/);
  assert.equal(await parsed.locator('button').count(), 0);
  await page.fill('#input', '<b>未知地址</b>');
  await page.click('#run');
  assert.match(await parsed.textContent(), /未识别/);
  assert.equal(await parsed.locator('b').count(), 0);
  await page.fill('#input', villageCode);
  await page.click('#run');
  assert.equal(await copy(parsed, '复制代码'), villageCode);
  await page.click('#clear');
  assert.equal(await page.inputValue('#input'), '');
  assert.equal(await parsed.locator('code').count(), 0);
  await page.setViewportSize({width:320,height:630});
  await examples.first().click();
  assert.equal(await parsed.locator('.detail').textContent(), '12号');
  assert.ok(await parsed.locator('.detail').evaluate(n => n.getBoundingClientRect().bottom <= innerHeight));
  await page.setViewportSize({width:1360,height:860});

  await selectTab('ime');
  const words = page.locator('#word-list article');
  const sample = await page.evaluate(code => Diming.lookup(code)[0], villageCode);
  assert.ok(sample.row.mn && sample.pinyin && sample.initials);
  for (const query of [entry.name, sample.pinyin, sample.initials.toUpperCase(), entry.mn, villageCode]) {
    await page.fill('#query', query);
    const match = words.filter({hasText:villageCode});
    assert.equal(await match.count(), 1, 'Missing IME term for ' + query);
    assert.equal(await match.locator('h3').textContent(), entry.name);
    assert.equal(await match.locator('.mn').textContent(), entry.mn);
    assert.equal(await copy(match, '复制中文'), entry.name);
    assert.equal(await copy(match, '复制蒙古文'), entry.mn);
  }
  await page.locator('#suggestions button').first().click();
  assert.equal(await page.inputValue('#query'), sample.pinyin);
  await layout('ime');
  const reference = await page.evaluate(() => Diming.lookup('15', 100000).find(x => x.row.form === '专名参考')?.row);
  assert.ok(reference);
  await page.fill('#query', reference.code);
  assert.equal(await words.count(), 1);
  assert.equal(await words.locator('.mn').count(), 0);
  await page.fill('#query', '15');
  assert.equal(await words.count(), 12);
  await page.click('#more');
  assert.equal(await words.count(), 24);
  await page.fill('#query', '不存在的地名');
  assert.equal(await words.count(), 0);
  assert.match(await page.textContent('#count'), /未找到/);
  assert.ok(await page.isHidden('#more'));
  for (const [id, suffix] of [['rime','/diming-rime.zip'], ['csv','/ime.csv'], ['offline','/toolkit.html']]) {
    const href = await page.getAttribute('#' + id, 'href');
    assert.ok(href.startsWith('https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v') && href.endsWith(suffix), href);
  }
  assert.equal(await page.locator('a[href="./diming.js"][download]').count(), 1);
  await page.reload();
  assert.ok(await page.isVisible('#ime-panel'));
  await selectTab('picker');
  assert.equal(await page.inputValue('#scope'), 'admin');
  assert.equal(await menus.count(), 3);
  assert.deepEqual(errors, []);
  console.log('OK toolkit viewer', await page.textContent('#version'), count, '和平村 candidates');
} finally {
  await browser.close();
}
