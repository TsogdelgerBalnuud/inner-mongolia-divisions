// Usage: node tools/test-workbench-viewer.mjs docs/workbench.html [screenshot-directory]
// Runs the standalone file offline. Clipboard and GitHub handoff are intercepted.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [input = 'docs/workbench.html', output] = process.argv.slice(2);
const html = await readFile(input, 'utf8');
assert.doesNotMatch(html, /@@[A-Z_]+@@/);
if (output) await mkdir(output, {recursive:true});
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({headless:true, executablePath:existsSync(chrome) ? chrome : undefined});
try {
  const page = await browser.newPage();
  const errors = [];
  page.setDefaultTimeout(6000);
  page.on('pageerror', e => errors.push(e.message));
  page.context().on('request', req => {
    if (/^https?:/.test(req.url())) errors.push('Unexpected network request: ' + req.url());
  });
  await page.context().setOffline(true);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text => { window.copied = text; }}});
    window.opened = [];
    window.open = (...args) => { window.opened.push(args); return null; };
  });
  const file = pathToFileURL(resolve(input)).href;
  const rows = page.locator('#rows article');
  const code = '152223106201';
  const address = '兴安盟扎赉特旗图牧吉镇乌雅嘎查';
  const marker = '仅本地单元测试123';
  const copy = async button => {
    await page.evaluate(() => { window.copied = null; });
    await page.click(button);
    return page.evaluate(() => window.copied);
  };
  const download = async (button, filename) => {
    const pending = page.waitForEvent('download');
    await page.click(button);
    const d = await pending;
    assert.equal(d.suggestedFilename(), filename);
    return readFile(await d.path(), 'utf8');
  };
  const upload = async (name, buffer) => {
    await page.setInputFiles('#file', {name, mimeType:'text/plain', buffer:Buffer.from(buffer)});
    await page.waitForFunction(() => document.querySelector('#lines').value || document.querySelector('#error').textContent);
    assert.ok(await page.isHidden('#results'));
  };
  const layout = async (name, width, anchor) => {
    await page.evaluate(selector => {
      document.querySelector(selector).scrollIntoView({block:'start'});
      return document.fonts.ready.then(() => null);
    }, anchor);
    const overflowing = await page.evaluate(() => [...document.querySelectorAll(
      'html,body,header,footer,nav,main,section,article,label,.filters,.panel,.line,.duo,.pair,.pages'
    )].filter(n => n.clientWidth && n.scrollWidth > n.clientWidth+1)
      .map(n => [n.id || n.className || n.tagName, n.clientWidth, n.scrollWidth]));
    assert.deepEqual(overflowing, [], name + ' overflow at ' + width + ': ' + JSON.stringify(overflowing));
    if (output) {
      await page.waitForSelector('#notice', {state:'hidden'});
      await page.screenshot({path:join(output,'workbench-' + name + '-' + width + '.png'), scale:'css'});
    }
  };

  await page.goto(file);
  const version = await page.evaluate(() => Diming.version);
  assert.ok((await page.textContent('#version')).includes('v' + version));
  assert.ok((await page.getAttribute('#offline','href')).endsWith('/releases/download/v' + version + '/workbench.html'));
  assert.match(await page.getAttribute('meta[http-equiv="Content-Security-Policy"]','content'), /connect-src 'none'/);
  assert.equal(await page.getAttribute('meta[name=referrer]', 'content'), 'no-referrer');
  const proposed = 'ᠤᠶᠠ ᠭᠠᠴᠠᠭ\u180eᠠ\u202fᠶᠢᠨ';
  for (const width of [1360,390,320]) {
    await page.setViewportSize({width,height:width > 760 ? 840 : 780});
    await page.goto(file + '#addresses');
    await page.waitForSelector('#addressTab[aria-current=page]');
    await page.click('#example');
    assert.equal(await page.textContent('#error'), '');
    assert.equal(await page.textContent('#stats'), '共 5 条 · 已匹配 2 · 待处理 3');
    assert.deepEqual(await rows.locator('small').allTextContents(), ['唯一匹配','唯一匹配','重名待选','归属冲突','未识别']);
    assert.ok((await rows.first().textContent()).includes(code));
    await layout('addresses', width, 'header');
    await layout('results', width, '#results');
    await page.selectOption('#filter','ambiguous');
    assert.equal(await rows.count(), 1);
    const menu = rows.locator('select');
    assert.equal(await menu.inputValue(), '');
    assert.ok(await menu.locator('option').count() > 2);
    const pick = await menu.locator('option').nth(2).getAttribute('value');
    await menu.selectOption(pick);
    assert.equal(await rows.count(), 0);
    await page.selectOption('#filter','pending');
    assert.equal(await rows.count(), 2);
    const out = (await copy('#copy')).split('\r\n').map(line => line.split('\t'));
    assert.equal(out.length, 6);
    assert.deepEqual(out.slice(1).map(r => r[0]), ['A01','A02','A03','A04','A05']);
    assert.equal(out[3][out[0].indexOf('代码')], pick.split(':')[1]);
    assert.equal(out[3][out[0].indexOf('状态')], '手动选择');
    assert.equal(out[3][out[0].indexOf('未核实详情')], '3组');
    await page.selectOption('#filter','all');
    await menu.selectOption('');
    assert.equal(await page.textContent('#stats'), '共 5 条 · 已匹配 2 · 待处理 3');
    await page.click('#clear');
    await page.fill('#lines', address + marker + '\n\n和平村');
    await page.click('#run');
    assert.equal(await rows.count(), 3);
    assert.ok((await rows.first().textContent()).includes(marker));
    assert.equal(await rows.nth(1).locator('small').textContent(), '未识别');

    await page.click('#editTab');
    await page.waitForSelector('#editTab[aria-current=page]');
    assert.ok(await page.isHidden('#addresses'));
    await page.click('#resetDraft');
    await page.fill('#query', '和平村');
    assert.equal(await page.inputValue('#target'), '');
    assert.ok(await page.locator('#target option').count() > 2);
    await page.fill('#query', code);
    assert.equal(await page.inputValue('#target'), 'history:' + code);
    assert.equal(await page.inputValue('#category'), '更正蒙古文');
    await page.selectOption('#category','分词或间隔');
    await page.fill('#proposal', proposed);
    await page.fill('#agency','示例材料（离线测试）');
    await page.fill('#reason','第 2 段，测试空格与附加成分。');
    await page.fill('#url','https://example.org/public?x=1&y=2');
    await page.fill('#published','2024-01-16');
    assert.equal(await page.textContent('#after'), proposed);
    assert.match(await page.textContent('#sourceNote'), /空格 1，U\+180E 1，U\+202F 1/);
    for (const id of ['#before','#after']) {
      assert.equal(await page.getAttribute(id,'lang'), 'mn-Mong');
      assert.equal(await page.locator(id).evaluate(n => getComputedStyle(n).writingMode), 'vertical-lr');
    }
    const draft = await page.textContent('#draft');
    for (const text of [code,version,proposed,'2024-01-16','示例材料','x=1&y=2']) assert.ok(draft.includes(text));
    assert.ok(!draft.includes(marker));
    assert.ok(await page.isDisabled('#open'));
    await layout('preview',width,width > 760 ? 'header' : '.pair');
    assert.equal(await copy('#copyDraft'), draft);
    assert.equal(await download('#saveDraft','地名投稿-' + code + '.txt'),
      '[地名] 乌雅嘎查 · ' + code + ' · 分词或间隔\n\n' + draft);
    assert.deepEqual(await page.evaluate(() => window.opened), []);
    await page.check('#consent');
    await page.click('#open');
    const opened = await page.evaluate(() => window.opened.splice(0));
    assert.equal(opened.length, 1);
    const [href, target, features] = opened[0];
    assert.equal(target, '_blank');
    assert.equal(features, 'noopener,noreferrer');
    const url = new URL(href);
    assert.equal(url.origin + url.pathname,'https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/issues/new');
    assert.equal(url.searchParams.get('title'), '[地名] 乌雅嘎查 · ' + code + ' · 分词或间隔');
    assert.equal(url.searchParams.get('body'), draft.split('\n').map(line => '    ' + line).join('\n'));
    assert.ok(!decodeURIComponent(href).includes(marker));
    await page.fill('#reason', '');
    assert.ok(!(await page.isChecked('#consent')));
    assert.ok(await page.isDisabled('#open'));
    await page.check('#consent');
    await page.click('#open');
    assert.match(await page.textContent('#problem'), /材料名称/);
    assert.deepEqual(await page.evaluate(() => window.opened), []);
    await page.click('#resetDraft');
    assert.equal(await page.inputValue('#proposal'), '');
    assert.equal(await page.inputValue('#url'), '');
    assert.ok(await page.isDisabled('#open'));
    assert.deepEqual(errors, []);
  }

  // Read real file inputs. The desktop and mobile flows share the same offline bytes.
  await page.click('#addressTab');
  await page.click('#clear');
  await upload('导入.csv', '\ufeff备注,地址,编号\r\n"测试,""甲""",'+address+'7号,001\r\n=1+1,和平村,002\r\n"跨\n行",不详,003\r\n');
  assert.equal(await page.inputValue('#format'), 'table');
  assert.equal(await page.inputValue('#column'), '1');
  await page.click('#run');
  assert.equal(await rows.count(), 3);
  await page.selectOption('#filter', 'ambiguous');
  assert.equal(await rows.count(), 1);
  const csv = await download('#download','内蒙古地址解析.csv');
  assert.ok(csv.startsWith('\ufeff"备注","地址","编号",'));
  const [header,first,second,third] = csv.slice(1).split('\r\n');
  assert.match(header, /"未核实详情","候选数","版本"$/);
  assert.ok(first.startsWith('"测试,""甲""","' + address + '7号","001","1","唯一匹配","history"'));
  assert.ok(first.includes('"' + code + '"'));
  assert.ok(first.includes('"7号"'));
  assert.ok(second.startsWith('"\'=1+1","和平村","002","2","重名待选"'));
  assert.ok(third.startsWith('"跨 行","不详","003","3","未识别"'));
  await page.selectOption('#column','0');
  assert.ok(await page.isHidden('#results'));
  await upload('无表头.tsv','001\t'+address+'\n002\t和平村');
  await page.uncheck('#hasHeader');
  await page.selectOption('#column','1');
  await page.click('#run');
  assert.equal(await rows.count(),2);
  assert.ok((await rows.first().textContent()).includes(code));
  await upload('分行.txt',Array(26).fill(code).join('\n'));
  assert.equal(await page.inputValue('#format'), 'lines');
  await page.click('#run');
  assert.equal(await rows.count(),25);
  await page.click('#next');
  assert.equal(await rows.count(),1);
  assert.equal((await copy('#copy')).split('\r\n').length,27);
  await page.click('#prev');
  await page.selectOption('#edition','admin');
  assert.ok(await page.isHidden('#results'));
  await page.click('#run');
  assert.equal(await rows.first().locator('small').textContent(), '未识别');
  await page.selectOption('#edition','history');
  await page.click('#run');
  assert.equal(await rows.first().locator('small').textContent(), '唯一匹配');
  await upload('编码错误.csv',Buffer.from([0xff,0xfe,0x41,0]));
  assert.match(await page.textContent('#error'), /UTF-8/);
  await upload('超长.txt',Buffer.alloc(2000001,65));
  assert.match(await page.textContent('#error'), /2 MB/);
  await upload('引号.csv','"未闭合');
  await page.click('#run');
  assert.match(await page.textContent('#error'), /引号/);
  for (const [text,problem] of [[Array(5001).fill('简').join('\n'),/5,000/],['长'.repeat(1201),/1,200/]]) {
    await page.click('#clear');
    await upload('限额.txt',text);
    await page.click('#run');
    assert.match(await page.textContent('#error'),problem);
    assert.ok(await page.isHidden('#results'));
  }
  await page.click('#clear');
  assert.equal(await page.inputValue('#file'),'');
  assert.equal(await page.inputValue('#lines'),'');
  assert.equal(await page.inputValue('#edition'),'auto');

  await page.goto(file + '#contribute?scope=history&code=' + code);
  await page.waitForSelector('#editTab[aria-current=page]');
  assert.equal(await page.inputValue('#target'), 'history:' + code);
  await page.fill('#proposal', await page.textContent('#before'));
  assert.equal(await copy('#copyDraft'), null);
  assert.match(await page.textContent('#problem'), /完全相同/);
  await page.fill('#proposal','仅汉字');
  assert.equal(await copy('#copyDraft'), null);
  assert.match(await page.textContent('#problem'), /传统蒙古文/);
  await page.fill('#proposal',proposed);
  await page.fill('#url','file:///example.txt');
  assert.equal(await copy('#copyDraft'), null);
  assert.match(await page.textContent('#problem'), /http/);
  await page.fill('#url','');
  await page.fill('#published','2999-01-01');
  assert.equal(await copy('#copyDraft'), null);
  assert.match(await page.textContent('#problem'), /晚于今天/);
  await page.fill('#published','');
  assert.ok((await copy('#copyDraft')).includes('线下材料'));
  await page.goto(file + '#contribute?scope=admin&code=150102001');
  await page.waitForFunction(() => document.getElementById('target').value === 'admin:150102001');
  assert.match(await page.textContent('#chosen'), /海拉尔东路街道/);
  assert.deepEqual(await page.evaluate(() => window.opened), []);
  assert.deepEqual(await page.evaluate(() => [localStorage.length,sessionStorage.length]), [0,0]);
  assert.deepEqual(errors, []);
  console.log('OK workbench viewer', version, '1360/390/320, offline imports, exports and simulated GitHub draft');
} finally {
  await browser.close();
}
