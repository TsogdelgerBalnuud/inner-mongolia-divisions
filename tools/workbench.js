'use strict'
const $ = id => document.getElementById(id)
const project = $('project').href
const key = row => row.scope + ':' + row.code
const trail = row => Diming.path(row.code, row.scope).map(r => r.name)
const describe = row => row.asOf.slice(0,4) + ' · ' + trail(row).slice(row.depth ? 1 : 0).join(' / ') + ' · ' + row.code
const currentDate = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
$('version').textContent = 'v' + Diming.version + ' · 地址留在本机 · 投稿先预览'
$('offline').href = project + '/releases/download/v' + Diming.version + '/workbench.html'
function add(parent, tag, text, className) {
  const node = document.createElement(tag)
  node.textContent = text
  if (className) node.className = className
  parent.appendChild(node)
  return node
}
function save(name, body, type) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([body], {type:type + ';charset=utf-8'}))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
let timer
function notice(text) {
  clearTimeout(timer)
  $('notice').textContent = text
  timer = setTimeout(() => { $('notice').textContent = '' }, 2400)
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text) }
  catch {
    const tmp = add(document.body, 'textarea', text)
    tmp.style.position = 'fixed'
    tmp.style.left = '-10000px'
    tmp.select()
    let ok = false
    try { ok = document.execCommand('copy') } catch {}
    tmp.remove()
    if (!ok) return notice('无法写入剪贴板，请使用文件下载')
  }
  notice('已复制')
}

// Address imports have no shared fields with the public contribution form.
let results = [], headers = [], page = 0, revision = 0
const size = 25
const labels = {matched:'唯一匹配', manual:'手动选择', ambiguous:'重名待选', conflict:'归属冲突', unmatched:'未识别'}
function resetOutput() {
  revision++
  results = []
  headers = []
  $('rows').replaceChildren()
  $('results').hidden = true
  $('error').textContent = ''
}
function tableOptions() {
  resetOutput()
  const table = $('format').value === 'table'
  $('tableOptions').hidden = !table
  if (!table) return
  const col = $('column')
  col.replaceChildren()
  try {
    if (new Blob([$('lines').value]).size > 2000000) throw Error('内容超过 2 MB，请拆分')
    const first = parseTable($('lines').value, true)[0] || []
    if (first.length > 128) throw Error('请保留最多 128 列')
    first.forEach((s,i) => {
      const name = $('hasHeader').checked ? s : ''
      col.add(new Option((i+1) + ' · ' + (name || '第 ' + (i+1) + ' 列'), String(i)))
      if (/地址|住址/.test(name)) col.value = String(i)
    })
  } catch (e) { $('error').textContent = e.message }
}
function detect() {
  if ($('lines').value.includes('\t')) $('format').value = 'table'
  tableOptions()
}
$('lines').oninput = () => { $('file').value = ''; detect() }
$('format').onchange = $('hasHeader').onchange = tableOptions
$('column').onchange = $('edition').onchange = resetOutput
$('file').onchange = async () => {
  const f = $('file').files[0]
  resetOutput()
  if (!f) return
  const id = revision
  $('lines').value = ''
  try {
    if (f.size > 2000000) throw Error('文件超过 2 MB，请拆分')
    const raw = new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())
    if (id !== revision) return
    $('lines').value = raw
    $('format').value = /\.(csv|tsv)$/i.test(f.name) ? 'table' : 'lines'
    detect()
  } catch (e) {
    if (id === revision) $('error').textContent = e.message.includes('2 MB') ? e.message : '无法读取，请另存为 UTF-8 CSV'
  }
}
$('clear').onclick = () => {
  resetOutput()
  $('lines').value = $('file').value = ''
  $('format').value = 'lines'
  $('edition').value = 'auto'
  $('column').replaceChildren()
  $('tableOptions').hidden = true
}
function run() {
  resetOutput()
  const text = $('lines').value.replace(/^\ufeff/,'')
  try {
    if (!text.trim()) throw Error('请先粘贴或导入地址')
    if (new Blob([text]).size > 2000000) throw Error('内容超过 2 MB，请拆分')
    const table = $('format').value === 'table'
    const col = table ? Number($('column').value) : 0
    const rows = table ? parseTable(text, true) : text.replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n').map(s => [s])
    const first = table && $('hasHeader').checked ? rows.shift() : null
    if (!rows.length || rows.length > 5000) throw Error('每批请提供 1 至 5,000 条数据，请检查表头选项')
    const width = Math.max(first?.length || 0, ...rows.map(r => r.length))
    if (width > 128) throw Error('请保留最多 128 列')
    headers = Array.from({length:width}, (_,i) => first?.[i] || (table ? '输入列' + (i+1) : '原地址'))
    const inputs = rows.map(row => row[col] || '')
    if (inputs.some(s => s.length > 1200)) throw Error('单条地址最多 1,200 字符，请检查列和引号')
    const parsed = Diming.parseAddresses(inputs, $('edition').value)
    results = rows.map((row,i) => ({row, i, parsed:parsed[i], picked:null}))
    $('results').hidden = false
    $('filter').value = 'all'
    page = 0
    render()
    $('results').scrollIntoView({block:'start'})
  } catch (e) { $('error').textContent = e.message }
}
$('run').onclick = run
$('example').onclick = () => {
  $('clear').click()
  $('lines').value = '编号\t地址\nA01\t内蒙古兴安盟扎赉特旗图牧吉镇乌雅嘎查12号\nA02\t呼市新城区海拉尔东路街道7号\nA03\t和平村3组\nA04\t包头市扎赉特旗\nA05\t不详'
  $('hasHeader').checked = true
  detect()
  run()
}
function recordState(r) { return r.picked ? 'manual' : r.parsed.status }
function match(r) { return r.picked || r.parsed.match }
function render() {
  const filter = $('filter').value
  const found = results.filter(r => filter === 'all' || (filter === 'pending' ? !match(r) : filter === recordState(r)))
  const n = Math.max(1,Math.ceil(found.length/size))
  page = Math.max(0, Math.min(page, n-1))
  const count = results.filter(match).length
  $('stats').textContent = '共 ' + results.length + ' 条 · 已匹配 ' + count + ' · 待处理 ' + (results.length-count)
  $('page').textContent = '筛出 ' + found.length + ' 条 · 第 ' + (page+1) + ' / ' + n + ' 页'
  $('prev').disabled = !page
  $('next').disabled = page >= n-1
  $('rows').replaceChildren()
  for (const r of found.slice(page*size, (page+1)*size)) {
    const a = add($('rows'),'article','')
    add(a,'span',r.i+1,'ordinal')
    const src = add(a,'div','')
    add(src,'div',r.parsed.input || '（空地址）')
    add(src,'small',labels[recordState(r)],match(r) ? '' : 'warning')
    const body = add(a,'div','')
    const hit = match(r)
    if (hit) {
      add(body,'strong',describe(hit))
      if (hit.mn) add(body,'div',hit.form + ' · ' + hit.mn, 'muted')
      add(body,'div','详情 · ' + (r.parsed.detail || '无'))
    }
    if (r.parsed.status === 'ambiguous') {
      const menu = add(body,'select','')
      menu.setAttribute('aria-label','第' + (r.i+1) + '条选择归属')
      menu.add(new Option('请选择归属（' + r.parsed.candidates.length + '）',''))
      r.parsed.candidates.forEach(c => menu.add(new Option(describe(c),key(c))))
      menu.value = r.picked ? key(r.picked) : ''
      menu.onchange = () => {
        r.picked = r.parsed.candidates.find(c => key(c) === menu.value) || null
        render()
      }
    } else if (!hit) add(body,'span',recordState(r) === 'conflict' ? '上下级不一致，需核对原地址' : '请检查起始地名','muted')
  }
}
$('filter').onchange = () => { page=0; render() }
$('prev').onclick = () => { --page; render() }
$('next').onclick = () => { ++page; render() }
function exportRows(separator) {
  const all = [[...headers,'数据序号','状态','名录','截至','代码','自治区','盟市','旗县区','乡镇街道','嘎查村居','蒙古文参考','通名情况','已识别前缀','未核实详情','候选数','版本']]
  for (const r of results) {
    const row = match(r), path = row ? trail(row) : []
    all.push([...headers.map((_,i) => r.row[i]), r.i+1,labels[recordState(r)],row?.scope,row?.asOf,row?.code,
      ...[0,1,2,3,4].map(i => path[i]),row?.mn,row?.form,r.parsed.recognized,r.parsed.detail,
      r.parsed.candidates.length,Diming.version])
  }
  return formatRows(all, separator)
}
$('copy').onclick = () => copy(exportRows('\t'))
$('download').onclick = () => save('内蒙古地址解析.csv','\ufeff' + exportRows(','),'text/csv')

// Only the selected public record and explicitly typed evidence go into a draft.
let choices = [], selected = null, body = '', title = ''
const fields = ['proposal','agency','published','url','reason']
function renderScript(id, value) {
  $(id).textContent = value || '待补'
  const isMn = /[ᠠ-ᡂ]/u.test(value || '')
  $(id).className = isMn ? 'mn' : ''
  $(id).lang = isMn ? 'mn-Mong' : 'zh-CN'
}
function draft() {
  $('consent').checked = false
  $('open').disabled = true
  $('problem').textContent = ''
  const proposed = $('proposal').value.trim()
  renderScript('before',selected?.mn)
  renderScript('after',proposed)
  const count = sym => [...proposed].filter(c => c === sym).length
  $('sourceNote').textContent = '建议稿间隔 · 空格 ' + count(' ') + '，U+180E ' + count('\u180e') +
    '，U+202F ' + count('\u202f') + '。保留输入写法，请核对变体和断词。'
  if (!selected) {
    body = title = ''
    $('draft').textContent = '请先选中地名。未收录的地名可选其上级，注明准确归属。'
    return
  }
  const topic = $('category').value
  title = '[地名] ' + selected.name + ' · ' + selected.code + ' · ' + topic
  body = [topic, trail(selected).join(' / '), '代码 ' + selected.code + ' · ' + selected.scope +
    ' · 底表 ' + selected.asOf + ' · v' + Diming.version, '库内 ' + (selected.mn || '待补') +
    ' ' + (selected.form || ''), '建议 ' + proposed, '来源 ' + $('agency').value.trim(),
    '网址 ' + ($('url').value.trim() || '线下材料'), '发布日期 ' + ($('published').value || '未标明'),
    '记录日 ' + currentDate(), '依据 ' + $('reason').value.trim()].join('\n\n')
  $('draft').textContent = body
}
function choose() {
  selected = choices.find(c => key(c) === $('target').value) || null
  $('chosen').textContent = selected ? describe(selected) : !choices.length
    ? '使用地名、拼音或统计代码查找记录。'
    : '已列出 ' + choices.length + ' 项，请核对年份和上级地区后选择。'
  if (selected) $('category').value = selected.mn ? '更正蒙古文' : '补充蒙古文'
  draft()
}
function findTargets(initial) {
  const q = $('query').value.trim()
  const list = Diming.lookup(q,100)
  choices = list.map(item => item.row)
  if (initial) choices = [initial]
  else if (q) {
    const exact = Diming.parseAddress(q)
    if (!exact.detail) choices = [...new Map([...exact.candidates,...choices].map(c => [key(c),c])).values()]
  }
  const select = $('target')
  select.replaceChildren(new Option(!q ? '请先输入地名' : choices.length ? '选择匹配记录' : '未找到，请换用全名或代码',''))
  for (const c of choices) select.add(new Option(describe(c),key(c)))
  if (choices.length === 1 || initial) select.value = key(choices[0])
  choose()
}
function check(complete) {
  let problem = ''
  const url = $('url').value.trim(), proposal = $('proposal').value.trim()
  if (!selected) problem = '请先确定一条库内记录'
  else if (!proposal) problem = '请输入建议写法'
  else if ($('category').value !== '地名或归属线索' && !/[ᠠ-ᡂ]/u.test(proposal)) problem = '请提供可复制的传统蒙古文，或改选地名或归属线索'
  else if (proposal === selected.mn && $('category').value !== '地名或归属线索') problem = '建议稿和库内写法完全相同'
  else if (complete && (!$('agency').value.trim() || !$('reason').value.trim())) problem = '请补充材料名称和原文位置、判断依据'
  else if ($('published').value > currentDate()) problem = '发布日期不能晚于今天'
  if (url && !problem) {
    try {
      const link = new URL(url)
      if (!/^https?:$/.test(link.protocol) || link.username || link.password) throw Error()
    } catch { problem = '请填写可公开的 http 或 https 链接' }
  }
  $('problem').textContent = problem
  if (problem) $('problem').scrollIntoView({block:'nearest'})
  return !problem
}
$('published').max = currentDate()
$('query').oninput = () => findTargets()
$('target').onchange = choose
$('category').onchange = draft
for (const name of fields) $(name).oninput = draft
$('copyDraft').onclick = () => { if (check(false)) copy(body) }
$('saveDraft').onclick = () => { if (check(false)) save('地名投稿-' + selected.code + '.txt',title + '\n\n' + body,'text/plain') }
$('resetDraft').onclick = () => {
  for (const name of fields) $(name).value = ''
  $('query').value = ''
  findTargets()
  location.hash = 'contribute'
}
$('consent').onchange = () => { $('open').disabled = !$('consent').checked }
$('open').onclick = () => {
  if (!$('consent').checked || !check(true)) return
  const target = new URL(project + '/issues/new')
  target.searchParams.set('title',title)
  // Indent untrusted evidence to keep its Markdown literal in the public preview.
  target.searchParams.set('body',body.split('\n').map(line => '    ' + line).join('\n'))
  if (target.href.length > 6800) {
    $('problem').textContent = '稿件过长，请复制后在项目议题页粘贴'
    return
  }
  window.open(target.href,'_blank','noopener,noreferrer')
}
function route() {
  const hash = location.hash.slice(1).split('?')
  const edit = hash[0] === 'contribute'
  $('addresses').hidden = edit
  $('contribute').hidden = !edit
  for (const [id,active] of [['addressTab',!edit],['editTab',edit]]) {
    if (active) $(id).setAttribute('aria-current','page')
    else $(id).removeAttribute('aria-current')
  }
  if (edit && hash[1]) {
    const p = new URLSearchParams(hash[1]), code = p.get('code'), scope = p.get('scope')
    const path = ['admin','history'].includes(scope) && /^\d+$/.test(code) ? Diming.path(code,scope) : []
    if (path.length) {
      $('query').value = code
      findTargets(path[path.length-1])
    }
  }
}
findTargets()
window.addEventListener('hashchange',route)
route()
