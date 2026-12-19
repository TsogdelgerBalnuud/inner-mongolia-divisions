// Usage: node tools/test-local-viewer.mjs docs/local.html [screenshot-directory]
// Playwright, Chrome and Python 3. All test inputs and downloads stay local.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [input = 'docs/local.html', output] = process.argv.slice(2);
const html = await readFile(input, 'utf8');
assert.doesNotMatch(html, /@@[A-Z_]+@@/);
const data = JSON.parse(html.match(/<script id="data" type="application\/json">(.*?)<\/script>/s)[1]);
const town = '150821402';
const selected = data.history.filter(([code]) => code.startsWith(town));
const review = data.history.filter(([code,,kind]) => data.scopeCodes.includes(code.slice(0,9)) && kind !== '居委会');
assert.equal(selected.length, 6);
assert.equal(new Set(data.scopeCodes).size, 24);
assert.equal(review.length, 207);
if (output) await mkdir(output, {recursive:true});

// Inspect downloaded workbooks independently of the app. The editor changes
// cells by heading in the actual template and preserves all other sheets.
const workbook = (buffer, edits) => {
  const script = String.raw`
import datetime, io, json, sys, zipfile
from xml.etree import ElementTree as ET
changes = json.loads(sys.argv[1])
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as archive:
    content = {name: archive.read(name) for name in archive.namelist()}
def xml(name):
    return ET.fromstring(content[name])
ns = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
tabs = xml('xl/workbook.xml').find(ns+'sheets')
tables = {}
for index, tab in enumerate(tabs, 1):
    name = tab.get('name')
    path = f'xl/worksheets/sheet{index}.xml'
    sheet = xml(path)
    rows = list(sheet.find(ns+'sheetData'))
    def read(row):
        result = {}
        for cell in row:
            key = cell.get('r').rstrip('0123456789')
            value = ''.join(t.text or '' for t in cell.iter(ns+'t'))
            n = cell.findtext(ns+'v')
            if n is not None:
                value = (datetime.date(1899,12,30)+datetime.timedelta(days=int(n))).isoformat()
            result[key] = value
        return result
    header = read(rows[0])
    assert len(header) == len(set(header.values()))
    if changes is not None and name == '纠错回填':
        for row in rows[1:]:
            fields = changes.get(row.get('r'), {})
            for cell in row:
                label = header[cell.get('r').rstrip('0123456789')]
                if label in fields:
                    value = fields.pop(label)
                    cell[:] = []
                    if isinstance(value, int):
                        cell.set('t','n')
                        ET.SubElement(cell,ns+'v').text = str(value)
                    else:
                        cell.set('t','inlineStr')
                        ET.SubElement(ET.SubElement(cell,ns+'is'),ns+'t').text = value
            assert not fields, fields
        content[path] = ET.tostring(sheet, encoding='utf-8', xml_declaration=True)
        break
    links = sheet.find(ns+'hyperlinks')
    if links is not None:
        rels = xml(f'xl/worksheets/_rels/sheet{index}.xml.rels')
        refs = {r.get('Id'):r.get('Target') for r in rels if r.get('TargetMode') == 'External'}
        for link in links:
            rid = link.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
            assert refs[rid].startswith(('https://','http://'))
            tables.setdefault('_links',{})[name+'!'+link.get('ref')] = refs[rid]
    tables[name] = [list(header.values())]
    for row in rows[1:]:
        values = read(row)
        tables[name].append([values.get(k, '') for k in header])
if changes is None:
    print(json.dumps(tables, ensure_ascii=False))
else:
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as archive:
        for name, body in content.items():
            archive.writestr(name,body)
    sys.stdout.buffer.write(out.getvalue())
`;
  const out = execFileSync('python3', ['-c', script, JSON.stringify(edits ?? null)],
    {input:buffer, maxBuffer:16 * 1024 * 1024});
  return edits ? out : JSON.parse(out.toString('utf8'));
};
function checkList(book, expected) {
  const [header, ...rows] = book['地名名录'];
  const byCode = new Map(expected.map(r => [r[0],r]));
  assert.deepEqual(rows.map(r => r[0]).sort(), [...byCode.keys()].sort());
  for (const row of rows) {
    const [code, place, kind, area, county, name, committee, raw, ref] = byCode.get(row[0]);
    assert.deepEqual(row,[code,place || '',ref?.mn || '',committee || '',ref?.form || '',
      area,county,name,kind,'村居统计',data.dates.history,data.version,raw]);
  }
  assert.equal(header[0],'代码');
  assert.equal(book['蒙古文依据'].length, rows.length+1);
  assert.ok(book['使用说明'].flat().some(s => s.includes(data.version)));
  for (const [i,row] of book['蒙古文依据'].slice(1).entries()) {
    const [code,place,,,,,,raw,ref,onon] = byCode.get(row[0]);
    assert.deepEqual(row,[code,place || raw,'查看详情',ref?.provider,ref?.published,ref?.checked,
      ref?.note,onon?.status,onon?.mn,onon?.checkedOn,onon?.note].map(v => v ?? ''));
    assert.ok(book._links['蒙古文依据!C'+(i+2)].endsWith('villages.html#code='+code));
    if (ref?.url) assert.equal(book._links['蒙古文依据!D'+(i+2)],ref.url);
  }
  for (const [i,row] of book['逐乡复查'].slice(1).entries()) {
    const [code,name] = row;
    assert.ok(rows.some(r => r[0].startsWith(code)));
    const [title,url,published,checked,note] = data.town[code];
    assert.deepEqual(row,[code,name,title,published || '',checked,note]);
    assert.equal(book._links['逐乡复查!C'+(i+2)],url);
  }
  for (const [i,row] of (book['地方列名'] || []).slice(1).entries()) {
    const key = row.at(-1);
    const [title,url,asOf,published,checked] = data.evidence[key];
    assert.ok(byCode.has(row[0]));
    assert.deepEqual(row.slice(5,9),[title,asOf || '',published || '',checked]);
    assert.equal(book._links['地方列名!F'+(i+2)],url);
  }
}

const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({headless:true, executablePath:existsSync(chrome) ? chrome : undefined});
try {
  const page = await browser.newPage({viewport:{width:1360, height:900}, acceptDownloads:true});
  const errors = [];
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('websocket', ws => errors.push('Unexpected socket: '+ws.url()));
  page.context().on('request', req => {
    if (/^https?:/.test(req.url())) errors.push('Unexpected request: '+req.url());
  });
  await page.context().setOffline(true);
  await page.addInitScript(() => {
    window.opened = [];
    window.open = url => { window.opened.push(url); return null; };
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async value => { window.copied = value; }}});
  });
  const go = hash => page.goto(pathToFileURL(resolve(input)).href+'#'+hash);
  const totals = async records => {
    const count = records.filter(row => row[8]?.mn).length;
    await page.waitForFunction(n => Number(document.querySelector('#total').textContent.replaceAll(',','')) === n, records.length);
    assert.equal(Number((await page.textContent('#withMn')).replaceAll(',','')),count);
    assert.equal(Number((await page.textContent('#missingMn')).replaceAll(',','')),records.length-count);
  };
  const download = async (button, ext = '.xlsx') => {
    const pending = page.waitForEvent('download',{timeout:30000});
    await page.click(button);
    const d = await pending;
    assert.ok(d.suggestedFilename().endsWith('v'+data.version+ext));
    return readFile(await d.path());
  };
  const layout = async (name, anchor) => {
    for (const [width,height] of [[320,680],[390,800],[1360,900]]) {
      await page.setViewportSize({width,height});
      const overflow = await page.evaluate(async selector => {
        await document.fonts.ready;
        if (selector) document.querySelector(selector).scrollIntoView({block:'center'});
        else window.scrollTo(0,0);
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        return [...document.querySelectorAll('html,body,header,nav,main,section,article,footer,aside')]
          .filter(n => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
          .map(n => [n.id || n.className || n.tagName, n.clientWidth, n.scrollWidth]);
      }, anchor);
      assert.deepEqual(overflow,[],name+' overflow at '+width+': '+JSON.stringify(overflow));
      if (output) await page.screenshot({path:join(output,'local-'+name+'-'+width+'.png')});
    }
  };
  const upload = buffer => page.setInputFiles('#file', {
    name:'离线模拟回填.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer
  });
  const canShare = async () => await page.isVisible('#json') && await page.isEnabled('#json');
  const summary = async (rows, edits, bad) => {
    await page.waitForFunction(() => !document.querySelector('#summary').textContent.includes('正在'),null,{timeout:30000});
    const text = (await page.textContent('#summary')).replace(/\s/g,'');
    assert.ok(text.startsWith('读入'+rows+'行·修改'+edits+'行·待改'+bad+'行'),text);
    assert.equal(await canShare(), !!edits && !bad);
  };
  const contains = async text => page.waitForFunction(
    value => document.body.innerText.includes(value), text);

  await go('town='+town);
  await totals(selected);
  await contains('荣丰办事处');
  await layout('town');
  const normal = await download('#download');
  const book = workbook(normal);
  checkList(book,selected);
  assert.ok(!book['纠错回填']);
  assert.deepEqual(book['逐乡复查'].slice(1).map(r => r[0]),[town]);
  const office=book['地方列名'].slice(1).filter(row=>row[3]==='荣丰办事处' && row[6]==='2022');
  assert.equal(new Set(office.map(row=>row[0])).size,6);
  for(const row of office) {
    assert.ok(row[2].includes('候选'));
    assert.equal(row[7],'2026-07-23');
    assert.equal(row[10],'原附件');
    const i=book['地方列名'].indexOf(row)+1;
    assert.ok(book._links['地方列名!K'+i].endsWith('.xlsx'));
  }
  const blank = await download('#template');
  const form = workbook(blank);
  checkList(form,selected);
  const [headers,first,second,...rest] = form['纠错回填'];
  assert.equal(rest.length,4);
  assert.deepEqual([first[1],second[1]],['荣丰村','先锋村']);
  assert.deepEqual(first.slice(3,12), Array(9).fill(''));

  await go('review');
  await totals(review);
  assert.ok(await page.isChecked('#review'));
  const group = workbook(await download('#template'));
  checkList(group,review);
  assert.equal(group['纠错回填'].length,208);
  assert.equal(group['逐乡复查'].length,25);
  await layout('review');
  await page.check('#missing');
  const missing = review.filter(row => !row[8]?.mn);
  await totals(missing);
  checkList(workbook(await download('#download')),missing);
  await page.uncheck('#missing');
  await totals(review);

  // Contemporary civil divisions and the older statistical records use
  // separate scopes even when the county labels match.
  await page.selectOption('#scope','admin');
  await page.selectOption('#area','1508');
  await page.selectOption('#county','150821');
  assert.ok(await page.isHidden('#reviewFilter'));
  assert.ok(await page.isHidden('#missingFilter'));
  const county = data.admin.filter(([code]) => code.startsWith('150821'));
  const admin = workbook(await download('#download'));
  const civilRows = admin['地名名录'].slice(1);
  assert.deepEqual(civilRows.map(r => r[0]).sort(),county.map(r => r[0]).sort());
  assert.ok(civilRows.every(r => r[9]==='民政区划' && r[10]===data.dates.admin));
  assert.ok(!admin['地方列名'] && !admin['逐乡复查']);
  await page.selectOption('#town','150821100');
  assert.equal(await page.textContent('#total'),'1');
  const one = workbook(await download('#template'))['纠错回填'];
  assert.equal(one.length,2);
  assert.deepEqual(one[1].slice(0,2),['150821100','隆兴昌镇']);
  assert.equal(one[1][2],county.find(r => r[0]==='150821100')[6].mn);
  assert.match(one[1][2],/[ᠠ-ᡂ]/u);

  // The largest available template must fit the importer's size and row limits.
  await go('all');
  await totals(data.history);
  const all = await download('#template');
  await go('check');
  await upload(all);
  await summary(data.history.length,0,0);
  await upload(blank);
  await summary(6,0,0);
  await contains('未填写建议');
  assert.ok(!await canShare());
  const change = {
    committee:'荣丰村村民委员会',source:'回填模拟材料',url:'https://example.org/demo',
    date:'2024-02-29',note:'仅用于离线测试 <b id="demo-row">第 2 行</b> & 示例',type:'公告文件'
  };
  const fields = {'建议机构名':change.committee,'材料名称':change.source,'公开网址':change.url,
    '材料日期':change.date,'原文位置与说明':change.note,'材料类型':change.type};
  // A spreadsheet editor normally saves date cells as Excel day numbers.
  const filled = {...fields, '材料日期':Date.parse(change.date)/86400000+25569};
  await upload(workbook(blank, {2:filled}));
  await summary(6,1,0);
  const expected = [{
    version:data.version, scope:'history', asOf:data.dates.history, code:first[0],
    original:{place:first[1],raw:first.at(-1),committee:first[12],mn:first[2]||null,
      prefecture:first[14],county:first[15],town:first[16]}, change
  }];
  const json = async () => JSON.parse((await download('#json','.json')).toString('utf8'));
  assert.deepEqual(await json(),expected);
  assert.equal(await page.evaluate(() => window.copied),undefined);
  await page.click('#copy');
  assert.deepEqual(JSON.parse(await page.evaluate(() => window.copied)),expected);
  assert.ok(await page.isDisabled('#issue'));
  await page.click('#deliver summary');
  await page.check('#consent');
  assert.ok(await page.isEnabled('#issue'));
  await layout('check','#summary');
  await upload(workbook(blank, {2:{...filled,'地名':second[1]}}));
  await summary(6,1,1);
  await contains('原记录有改动');
  assert.ok(!await page.isChecked('#consent'));
  const duplicate = Object.fromEntries(headers.flatMap((h,i) => first[i]===second[i] ? [] : [[h,first[i]]]));
  await upload(workbook(blank, {2:filled,3:duplicate}));
  await summary(6,1,2);
  await contains('重复');
  await upload(normal);
  await contains('没有“纠错回填”工作表');
  assert.ok(!await canShare());

  const paste = async values => {
    const body = headers.map((label,i) => values[label] ?? first[i]);
    const quote = s => /["\n\t]/.test(s) ? '"'+s.replaceAll('"','""')+'"' : s;
    await page.fill('#paste',[headers,body].map(row => row.map(quote).join('\t')).join('\n'));
    await page.click('#inspect');
  };
  await paste({...fields,'建议蒙古文':'ᠮᠣᠩᠭᠣᠯ  ᠲᠠᠯ᠎ᠠ'});
  await summary(1,1,1);
  await contains('连续间隔');
  await paste({...fields,'建议机构名':'','建议归属':first.slice(14,17).filter(Boolean).join(' / ')});
  await summary(1,1,1);
  await contains('建议与原记录相同');
  for (const bad of [{'材料名称':''},{'材料日期':'2025-02-29'},{'版本':'0.0.1'},
    {'建议蒙古文':'Yongxing'},{'公开网址':'file:///private'},{'建议地名':'=1+2'}]) {
    await paste({...fields,...bad});
    await summary(1,1,1);
  }
  await paste({...fields,'建议蒙古文':'ᠮᠣᠩᠭᠣᠯ ᠲᠠᠯ᠎ᠠ'});
  await summary(1,1,0);
  assert.equal((await json())[0].change.mn,'ᠮᠣᠩᠭᠣᠯ ᠲᠠᠯ᠎ᠠ');
  await paste(fields);
  await summary(1,1,0);
  assert.deepEqual(await json(),expected);
  assert.ok(await page.isDisabled('#issue'));
  assert.deepEqual(await page.evaluate(() => window.opened),[]);
  assert.equal(await page.locator('#demo-row').count(),0);
  assert.ok(!page.url().includes(encodeURIComponent(change.source)));
  assert.deepEqual(await page.evaluate(() => [localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(await page.context().cookies(),[]);
  await page.click('#clear');
  assert.equal(await page.inputValue('#paste'),'');
  assert.ok(!await canShare());
  await paste(fields);
  await summary(1,1,0);
  await page.reload();
  assert.equal(await page.inputValue('#paste'),'');
  assert.ok(!await canShare());
  assert.deepEqual(errors,[]);
  console.log('OK local viewer',data.version,selected.length,'villages,',review.length,'review records');
} finally {
  await browser.close();
}
