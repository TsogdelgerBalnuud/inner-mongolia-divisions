'use strict'
const $ = id => document.getElementById(id)
const data = JSON.parse($('data').textContent)
const repo=$('repo').href.replace(/\/$/,'')
const site='https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/'
const groups = Object.fromEntries(['history','admin'].map(k=>[k,RegionForms.records(data,k)]))
const all = new Map(Object.values(groups).flat().map(r=>[r.code,r]))
const revisit = new Set(data.scopeCodes)
const fmt = n=>n.toLocaleString('zh-CN')
const text = (id,s)=>$(id).textContent=s
const label = id=>$(id).value ? $(id).selectedOptions[0].text : ''
const levels = [['area',4,'盟市'],['county',6,'旗县区'],['town',9,'苏木乡镇街道']]
let selection=[], busy=false
text('version','v'+data.version)
$('offline').href=repo+'/releases/download/v'+data.version+'/local.html'
function add(parent,tag,value,cls) {
  const elem=document.createElement(tag)
  elem.textContent=value
  if(cls) elem.className=cls
  parent.append(elem)
  return elem
}
function save(blob,name) {
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function update(reset=3,target='') {
  const scope=$('scope').value, admin=scope==='admin'
  $('scope').options[0].text='村居统计 · '+data.dates.history
  $('scope').options[1].text='乡级以上民政区划 · '+data.dates.admin
  for(const id of ['rural','missing','review']) $(id+'Filter').hidden=admin
  const reviewing=!admin && $('review').checked
  if(reviewing) $('rural').checked=true
  $('rural').disabled=reviewing
  const rural=!admin && $('rural').checked
  let list=groups[scope]
  let prefix=''
  levels.forEach(([id,len,title],i)=>{
    const control=$(id),wanted=target ? target.slice(0,len) : reset>i ? control.value : ''
    const options=new Map(list.filter(r=>r[id] && r.code.length>=len).map(r=>[r.code.slice(0,len),r[id]]))
    control.replaceChildren(new Option('全部'+title,''))
    for(const [k,s] of options) control.add(new Option(s,k))
    if (wanted && options.has(wanted)) control.value=wanted
    control.disabled=!options.size
    if(control.value) {
      prefix=control.value
      list=list.filter(r=>r[id] && r.code.startsWith(prefix))
    }
  })
  if (reviewing) list=list.filter(r=>revisit.has(r.code.slice(0,9)))
  if (rural) list=list.filter(r=>r.kind!=='居委会')
  const missing=!admin && $('missing').checked
  selection=missing ? list.filter(r=>!r.ref) : list
  const count=selection.length,withMn=selection.filter(r=>r.ref).length
  const range=levels.map(([id])=>label(id)).filter(Boolean)
  if(!range.length) range.push(reviewing?'本轮复查 24 个单位':'内蒙古自治区')
  if(reviewing && prefix) range.push('复查范围')
  if(rural && !reviewing) range.push('农村条目')
  if(missing) range.push('待补蒙古文')
  text('range',range.join(' / '))
  text('total',fmt(count))
  text('withMn',fmt(withMn))
  text('missingMn',fmt(count-withMn))
  $('detail').href=prefix.length>=6 ? (admin ? './index.html#code='+prefix : './review.html#code='+prefix.slice(0,6)+(prefix.length===9 ? '&record='+prefix : '')) : (admin?data.origins.admin:repo+'/blob/v'+data.version+'/VILLAGES.md')
  for(const id of ['download','template']) $(id).disabled=!count || busy
  if(!busy) text('status',count?'含来源链接和说明。'+(count>3000?'全量文件较大，手机建议先选旗县。':''):'该范围没有符合条件的记录，请调整筛选。')
  text('notice',admin?'民政区划截至 '+data.dates.admin+'。蒙古文为项目选用稿。':
    '村居底表截至 '+data.dates.history+'，不能证明现行隶属。蒙古文含专名参考，地图候选另列。')
  text('previewTitle','名录预览'+(count>6?' · 前 6 条':''))
  text('context',admin?'层级与类别':'机构原称')
  $('sample').replaceChildren()
  for(const r of selection.slice(0,6)) {
    const row=add($('sample'),'tr','')
    const name=add(row,'td',r.place||'地名未拆分')
    add(name,'small',r.code)
    add(row,'td',admin ? r.level+' · '+r.kind : r.committee||'—')
    const cell=add(row,'td','')
    if (r.ref) {
      add(cell,'span',r.ref.mn).lang='mn-Mong'
      add(cell,'small',r.ref.form)
    } else add(cell,'small','待补')
  }
}
function route() {
  const h=location.hash.slice(1), checking=h==='check'
  $('checkPane').hidden=!checking
  $('downloadPane').hidden=checking
  $('selectTab').toggleAttribute('aria-current',!checking)
  $('checkTab').toggleAttribute('aria-current',checking)
  $(checking?'checkTab':'selectTab').setAttribute('aria-current','page')
  if(checking || h==='download') return
  const target=new URLSearchParams(h).get('town')||''
  $('scope').value='history'
  $('review').checked=h==='review'
  $('rural').checked=$('missing').checked=false
  update(0,/^\d{9}$/.test(target)?target:'')
  if(target && $('town').value!==target) {
    update(0)
    text('status','未找到对应乡级统计单位，已显示全区名录。')
  }
}
window.addEventListener('hashchange',route)
for(const [id,reset] of [['scope',0],['area',1],['county',2],['town',3],['rural',3],['missing',3],['review',3]]) {
  $(id).onchange=()=>{
    if (location.hash) history.replaceState(null,'',location.href.split('#')[0]+'#download')
    update(reset)
  }
}
async function download(correction) {
  if (!selection.length || busy) return
  const range=$('range').textContent,list=selection
  busy=true
  $('download').disabled=$('template').disabled=true
  text('status','正在本机生成 '+fmt(list.length)+' 条记录…')
  await new Promise(resolve=>setTimeout(resolve,35))
  try {
    const defs=RegionForms.generate(data,list,correction,site,repo,range)
    const blob=await RegionXlsx.create(defs)
    const name=[range.replace(/ \/ /g,'-'),RegionForms.labels[list[0].scope],correction?'纠错回填':'地名名录','v'+data.version].join('_')+'.xlsx'
    save(blob,name)
    text('status','已生成 '+name)
  } catch(e) { text('status','未能生成文件，请缩小范围重试。'+e.message) }
  finally {
    busy=false
    $('download').disabled=$('template').disabled=!selection.length
    if(list!==selection) update()
  }
}
$('download').onclick=()=>download(false)
$('template').onclick=()=>download(true)
let revision=0, output='',items=[],offset=0
function clearReview(msg='选择文件或粘贴含表头的回填内容。') {
  revision++
  output=''
  items=[]
  offset=0
  $('consent').checked=false
  $('issue').disabled=$('deliver').hidden=$('more').hidden=true
  $('deliver').querySelector('details').open=false
  $('errors').replaceChildren()
  $('summary').className=''
  text('summary',msg)
  text('tip','')
}
function renderPage() {
  for(const item of items.slice(offset,offset+50)) {
    const {index,code,name,change,problems,record:r}=item
    const line=add($('errors'),'div','','entry')
    add(line,'strong','第 '+index+' 行 · '+code+' '+name)
    for(const problem of problems) add(line,'div',problem,'bad')
    const before=r?[r.place,r.ref?.mn,r.committee,[r.area,r.county,r.town].filter(Boolean).join(' / ')]:[]
    RegionForms.keys.forEach((key,i)=>{
      if(!change[key]) return
      const p=add(line,'p',RegionForms.fields[i][0]+'　')
      const value=add(p,'span',(i<4?(before[i]||'空白')+' → ':'')+change[key])
      if(i===1) value.lang='mn-Mong'
    })
  }
  offset+=50
  $('more').hidden=offset>=items.length
}
async function inspect(file) {
  clearReview('正在本机检查…')
  const token=revision
  try {
    if(!file && $('paste').value.length>24000000) throw Error('文本过长，请分批检查')
    const rows=file ? await RegionXlsx.read(file) : parseTable($('paste').value,true).map((cells,i)=>({index:i+1,cells}))
    if(token!==revision) return
    const today=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
    const result=RegionForms.validate(data,all,rows,today)
    const invalid=result.filter(i=>i.problems.length)
    const edits=result.filter(i=>i.edited)
    text('summary','读入 '+result.length+' 行 · 修改 '+edits.length+' 行 · 待改 '+invalid.length+' 行'+(!edits.length?' · 未填写建议':''))
    items=invalid.concat(edits.filter(i=>!i.problems.length))
    renderPage()
    if(invalid.length) $('summary').className='bad'
    else if(edits.length) {
      output=JSON.stringify(RegionForms.submission(result,data),null,2)
      $('deliver').hidden=false
    }
  } catch (e) {
    if(token!==revision) return
    clearReview('暂时无法检查。'+e.message)
    $('summary').className='bad'
  }
}
$('more').onclick=renderPage
$('file').onchange=()=>{
  $('paste').value=''
  const file=$('file').files[0]
  $('file').value=''
  if(file) inspect(file)
}
$('paste').oninput=()=>clearReview()
$('inspect').onclick=()=>inspect()
$('clear').onclick=()=>{ $('paste').value=$('file').value=''; clearReview() }
$('json').onclick=()=>{ if(output) save(new Blob([output+'\n'],{type:'application/json'}),'地名纠错_v'+data.version+'.json') }
$('copy').onclick=async()=>{
  if(!output) return
  try { await navigator.clipboard.writeText(output); text('tip','修改稿已复制。') }
  catch { text('tip','当前浏览器无法复制，请下载修改稿。') }
}
$('consent').onchange=()=>{ $('issue').disabled=!$('consent').checked }
$('issue').onclick=()=>{
  if(!output || !$('consent').checked) return
  const params=new URLSearchParams({title:'[批量纠错] v'+data.version+' · '+items.length+' 条',body:'请核对以下地名建议。\n\n'+output.split('\n').map(s=>'    '+s).join('\n')})
  if(params.toString().length>6200) {
    params.delete('body')
    text('tip','修改稿较长，请复制后粘贴到 GitHub。')
  }
  window.open(repo+'/issues/new?'+params,'_blank','noopener,noreferrer')
}
update(0)
route()
clearReview()
