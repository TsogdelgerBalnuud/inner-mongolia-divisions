'use strict';
const byId = id => document.getElementById(id);
const {tables, notices, edits} = JSON.parse(byId('data').textContent);
const normal = raw => raw.length === 9 && raw.endsWith('000') ? raw.slice(0,6) : raw;
function indexTable(table) {
  const rows = new Map(table.rows.map(([raw,name]) => [normal(raw), {raw, name}]));
  for (const [code,r] of rows) {
    const parts = [];
    if (code.length === 9 || !code.endsWith('00')) parts.push(rows.get(code.slice(0,4)+'00').name);
    if (code.length === 9) parts.push(rows.get(code.slice(0,6)).name);
    r.area = parts.join(' · ');
  }
  return rows;
}
const indices = tables.map(indexTable);
const a = byId('before'), b = byId('after'), q = byId('q'), kind = byId('kind');
const el = (tag,text,cls) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.textContent = text;
  return n;
};
function link(item, label) {
  const n = el('a',label);
  n.href = item.url;
  n.rel = 'noopener noreferrer';
  n.target = '_blank';
  return n;
}
const dateInfo = t => '发布 '+t.published+' · 查阅 '+t.checkedOn;
tables.forEach((t,i) => {
  for (const sel of [a,b]) sel.add(new Option(t.asOf, String(i)));
  const li = el('li','');
  li.append(link(t,t.title),' · 截至 '+t.asOf+' · '+t.count+' 行 · '+dateInfo(t));
  byId('sources').querySelector('ol').append(li);
});
byId('intro').textContent = '内蒙古自治区民政厅 · '+tables[0].asOf+' 至 '+tables.at(-1).asOf+' 的 '+tables.length+' 期乡级以上名录及 '+notices.length+' 份公告。';
let mode = 'compare', page = 0, result = [], csvColumns, screenColumns;
const size = 30;
function defaults() {
  a.value = String(Math.max(0,tables.length-4));
  b.value = String(tables.length-1);
  kind.selectedIndex = 0;
  q.value = '';
}
function options() {
  for (const opt of a.options) opt.disabled = +opt.value >= +b.value;
  for (const opt of b.options) opt.disabled = +opt.value <= +a.value;
}
function compare() {
  const first = tables[a.value], last = tables[b.value];
  const old = indices[a.value], current = indices[b.value];
  byId('basis').replaceChildren(link(first, '前表 '+first.count+' 行 ↗'), ' · '+dateInfo(first)+'　',
                               link(last, '后表 '+last.count+' 行 ↗'), ' · '+dateInfo(last));
  screenColumns = ['对照结果','所属地区',first.asOf,last.asOf];
  csvColumns = ['结果','比较代码','前表时点','前表原码','前表名称','前表地区','后表时点','后表原码','后表名称','后表地区','前表网址','后表网址'];
  const list = [];
  for (const code of [...new Set([...old.keys(),...current.keys()])].sort()) {
    const x = old.get(code), y = current.get(code);
    const state = code === '150000' && (!x || !y) ? '表格范围'
      : !x ? '仅后表' : !y ? '仅前表' : x.name !== y.name ? '同码异名' : '未变';
    if (kind.value === '只看差异' ? state === '未变' : kind.value !== '全部' && kind.value !== state) continue;
    const place = [...new Set([x?.area,y?.area].filter(Boolean))].join(' → ') || '内蒙古自治区';
    const values = r => [r?.raw||'',r?.name||'',r?.area||''];
    const col = r => r ? [el('b',r.name),el('code',r.raw)] : [el('small','表中无此码')];
    list.push({
      csv:[state,code,first.asOf,...values(x),last.asOf,...values(y),first.url,last.url],
      search:[code,x?.name,y?.name,x?.raw,y?.raw,place],
      show:()=>[[el('span',state,state==='同码异名'?'tag changed':'tag'),el('small','比较码 '+code)],[place],col(x),col(y)]
    });
  }
  byId('note').textContent = '按统一位数的代码比较，名称下方保留原码。仅见一侧、同码异名均需查公告确认。';
  return list;
}
function officialEvents() {
  byId('basis').textContent = '显示所收公告的全部时段。按批复日期排序，原文只到月份的保留月份。';
  screenColumns = ['批复时间','地区','事项摘要','公告原文'];
  csvColumns = ['批复时间','地区','事项摘要','公告','发布时间','查阅日','原文'];
  byId('note').textContent = '以下为自治区民政厅公告摘要。一次公告可涉及多地，事项按地区分组。范围调整可能不改变名称或代码。';
  return notices.flatMap(n=>n.events.map(e=>({
    csv:[e.approved,e.area,e.note,n.title,n.published,n.checkedOn,n.url],
    search:[e.approved,e.area,e.note,n.title],
    show:()=>[[e.approved],[e.area],[e.note],[link(n,n.title+' ↗'),el('small',dateInfo(n))]]
  }))).sort((x,y)=>y.csv[0].localeCompare(x.csv[0]));
}
function projectEdits() {
  byId('basis').textContent = '项目 v'+edits.base+' → v'+edits.version+' · 基准提交 '+edits.baseCommit.slice(0,10);
  byId('note').textContent = '此处只显示项目收录写法、判断或出处数量的校订。行政区划调整请查变更公告。';
  screenColumns = ['名称及代码','校订项','v'+edits.base,'v'+edits.version];
  csvColumns = ['代码','名称','校订项','v'+edits.base,'v'+edits.version];
  const labels = {mn:'蒙古文',basis:'依据',sourceCount:'出处数量',status:'状态'};
  return edits.records.flatMap(r=>Object.entries(r.fields).map(([key,f])=>{
    const label = labels[key] || key;
    const item = value => el('span',value,key==='mn'?'mn':'');
    return {csv:[r.code,r.name,label,f.before,f.after],search:[r.code,r.name,label,f.before,f.after],
      show:()=>[[el('b',r.name),el('code',r.code)],[label],[item(f.before)],[item(f.after)]]};
  }));
}
function display() {
  const start = size * page;
  const fragment = document.createDocumentFragment();
  for (const row of result.slice(start,start+size)) {
    const tr = el('tr','');
    row.show().forEach((values,i)=>{
      const td = el('td',''), box = el('div','');
      box.append(...values);
      td.dataset.label = screenColumns[i];
      td.append(box);
      tr.append(td);
    });
    fragment.append(tr);
  }
  byId('results').replaceChildren(fragment);
  byId('pages').hidden = result.length<=size;
  byId('prev').disabled = !page;
  byId('next').disabled = start+size>=result.length;
  byId('page').textContent = (page+1)+' / '+Math.ceil(result.length/size);
}
function refresh() {
  options();
  const rows = mode==='compare' ? compare() : mode==='notices' ? officialEvents() : projectEdits();
  const words = q.value.trim().split(/\s+/);
  result = rows.filter(row=>words.every(w=>row.search.join(' ').includes(w)));
  page = 0;
  byId('count').textContent = result.length + (mode==='compare'?' 条记录':mode==='notices'?' 组事项':' 项校订');
  byId('columns').replaceChildren(...screenColumns.map(label=>el('th',label)));
  byId('empty').hidden = !!result.length;
  byId('empty').textContent = !rows.length && mode==='compare' && kind.selectedIndex===0
    ? '两表的名称和比较代码完全一致。选择“全部”可查看原始代码。'
    : '没有符合条件的记录。可调整筛选范围或重置。';
  byId('export').disabled = !result.length;
  display();
}
function example(label,fn) {
  const btn = el('button',label);
  btn.onclick = ()=>{defaults();fn();refresh()};
  byId('examples').append(btn);
}
function init() {
  const key = location.hash.slice(1);
  mode = ['notices','edits'].includes(key) ? key : 'compare';
  for (const tab of document.querySelectorAll('.tabs a')) {
    if (tab.hash==='#'+mode) tab.setAttribute('aria-current','page');
    else tab.removeAttribute('aria-current');
  }
  for (const id of ['a','b','type']) byId(id).hidden = mode!=='compare';
  q.placeholder = mode==='compare' ? '地名、上级或代码' : mode==='notices' ? '地区、事项或年份' : '名称、代码或校订项';
  byId('examples').replaceChildren('试一试');
  if (mode==='compare') {
    example('最近两期',()=>{a.value=String(tables.length-2)});
    example('呼和浩特市 2023 → 2024',()=>{a.value='5';b.value='6';q.value='呼和浩特市'});
    example('清真街道更名',()=>{a.value='0';b.value='1';q.value='清真街道'});
  } else {
    for (const text of (mode==='notices'?['乌达区','科尔沁区','撤销']:['蒙古文','美丽河镇','出处数量'])) {
      example(text,()=>{q.value=text});
    }
  }
  defaults();
  refresh();
}
for (const field of [a,b,kind]) field.onchange = refresh;
q.oninput = refresh;
byId('reset').onclick = ()=>{defaults();refresh()};
for (const id of ['prev','next']) byId(id).onclick = ()=>{
  page += id==='prev' ? -1 : 1;
  display();
  byId('count').scrollIntoView({block:'start'});
};
byId('export').onclick = ()=>{
  const quote = value => '"'+String(value??'').replace(/"/g,'""')+'"';
  const csv = [csvColumns,...result.map(r=>r.csv)].map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';
  const url = URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  const n = el('a','');
  n.href = url;
  n.download = mode==='compare' ? '区划对照-'+tables[a.value].asOf+'-'+tables[b.value].asOf+'.csv'
    : (mode==='notices'?'变更公告':'项目校订')+'.csv';
  n.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
};
window.addEventListener('hashchange',init);
if(location.protocol==='file:') byId('offline').hidden = true;
init();
