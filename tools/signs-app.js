(() => {
  'use strict'
  const $=id=>document.getElementById(id)
  const data=JSON.parse($('paths').textContent)
  const rows=JSON.parse($('names').textContent)
  const byCode=new Map(rows.map(r=>[r.code,r]))
  const version=$('version').textContent
  const api=SignVectors
  const stats=rows.filter(r=>!r.reason)
  $('available').textContent=stats.length.toLocaleString('zh-CN')+' 条可排版'
  let selected=null, scene=null, matches=[], shown=0
  const setting={themes:'pine',dimensions:'standard'}
  function element(tag,text) {
    const el=document.createElement(tag)
    el.textContent=text
    return el
  }
  function replace(id,text) {
    $(id).textContent=text||''
    $(id).hidden=!text
  }
  function message(text,error=false) {
    $('downloadNote').setAttribute('role',error?'alert':'status')
    $('downloadNote').textContent=text
  }
  function draw() {
    scene=null
    $('svg').disabled=$('pdf').disabled=true
    $('preview').replaceChildren()
    $('size').textContent=api.sizes[setting.dimensions].join(' × ')+' mm'
    if (!selected || selected.reason) {
      $('preview').append(element('p',selected?.reason||'请选择一条地名，核对所在地区后再导出。'))
      message('当前没有可导出的标牌。')
      return
    }
    try {
      const item=api.design(data,selected,setting.dimensions,setting.themes,$('frame').checked)
      const doc=new DOMParser().parseFromString(api.svg(item,version),'image/svg+xml')
      if (doc.documentElement.localName!=='svg') throw new Error('预览格式错误')
      $('preview').append(document.importNode(doc.documentElement,true))
      scene=item
      $('svg').disabled=$('pdf').disabled=false
      message('矢量文件无需安装字体。制作前请复核地名和标牌规格。')
    } catch {
      message('无法排版。请核对该地名的字形数据。',true)
    }
  }
  function select(item,keepInput=false) {
    selected=item
    $('result').hidden=true
    $('hits').replaceChildren()
    $('record').hidden=!item
    $('detail').open=false
    if (item) {
      const historical=item.kind==='村居'
      if (!keepInput) $('q').value=item.zh
      replace('name',item.zh)
      replace('code',item.code)
      const chain=item.parents.join(' · ')
      replace('parents',[(historical?'2023 统计':'2026 民政')+' · '+item.kind,chain].filter(Boolean).join('　'))
      replace('mn',item.mn)
      replace('form',item.form)
      replace('source',item.url?item.source+' ↗':'')
      if(item.url) $('source').href=item.url
      else $('source').removeAttribute('href')
      replace('old',item.old?'统计原称　'+item.old:'')
      replace('reason',item.reason)
      replace('review',item.reason?'':(item.flags||[]).join('、'))
      const dates=['中文名录截至 '+(historical?'2023-06-30':'2026-06-30')]
      if (item.published) dates.push('来源日期 '+item.published)
      if (item.retrieved) dates.push('查阅日 '+item.retrieved)
      if (item.encoding) dates.push(item.encoding)
      replace('dates',dates.join(' · '))
      replace('notes',item.note)
      $('original').hidden=!item.cited
      $('original').querySelector('p').textContent=item.cited||''
      $('history').href='./'+(historical?'villages':'index')+'.html#code='+item.code
    }
    draw()
  }
  function showMore() {
    const page=matches.slice(shown,shown+25)
    const more=$('hits').querySelector('.more')
    if (more) more.remove()
    for (const r of page) {
      const btn=element('button','')
      const status=element('b',r.reason?'仅查资料':'可排版')
      if (r.reason) status.className='blocked'
      btn.append(status,element('span',r.zh),
        element('small',[...r.parents,r.code].join(' · ')))
      btn.addEventListener('click',()=>select(r))
      $('hits').append(btn)
    }
    shown+=page.length
    if (shown<matches.length) {
      const btn=element('button','显示更多')
      btn.className='more'
      btn.addEventListener('click',showMore)
      $('hits').append(btn)
    }
  }
  // Search keys only. Never normalize the displayed or shaped Unicode strings.
  const key=s=>s.replace(/[\s\u180b-\u180f\u200b-\u200d\u2060\ufeff]/gu,'')
  const search=rows.map(r=>({
    row:r, name:key(r.zh), mn:key(r.mn||''),
    text:[r.parents.join('')+r.zh,r.old||'',key(r.mn||''),r.code].join('|')
  }))
  function find() {
    const text=$('q').value.trim()
    const words=/^[\s\u1800-\u18af\u200b-\u200d\u2060\ufeff]+$/u.test(text)?[text]:text.split(/\s+/)
    const parts=words.map(key).filter(Boolean)
    matches=[]
    shown=0
    if (byCode.has(text)) return select(byCode.get(text),true)
    if (parts.length) {
      const ranked=[]
      for (const s of search) {
        if (!parts.every(t=>s.text.includes(t))) continue
        const exact=text===s.row.zh||text===s.row.mn||text===s.row.old
        const rank=exact?0:(s.name.includes(parts.at(-1))||s.mn.includes(parts.at(-1)))?1:2
        ranked.push({row:s.row,rank})
      }
      matches=ranked.sort((a,b)=>a.rank-b.rank||
        Number(Boolean(a.row.reason))-Number(Boolean(b.row.reason))).map(o=>o.row)
      if (matches.length===1&&ranked[0].rank===0) return select(matches[0],true)
    }
    select(null)
    $('result').hidden=false
    $('status').textContent=!parts.length?'请输入地名或代码。':!matches.length?
      '未找到这一写法。可缩短名称，或输入所属旗县。':'共 '+matches.length+' 条，请核对上级和代码后选择。'
    $('hits').scrollTop=0
    showMore()
  }
  function fromHash() {
    const id=new URLSearchParams(location.hash.slice(1)).get('code')
    if (id&&!byCode.has(id)) {
      $('q').value=''
      select(null)
      $('result').hidden=false
      $('status').textContent='本版未收录该代码。'
    } else select(byCode.get(id||'150100'))
  }
  function save(kind) {
    if (!scene || scene.row!==selected || selected.reason) return
    try {
      const value=api[kind](scene,version)
      const blob=new Blob([value],{type:kind==='svg'?'image/svg+xml;charset=utf-8':'application/pdf'})
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download=selected.zh+'-'+selected.code+'-'+scene.w+'x'+scene.h+'mm.'+kind
      document.body.append(a)
      a.click()
      a.remove()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      message('已生成 '+kind.toUpperCase()+'，请在浏览器中查看下载。')
    } catch {
      message('导出失败。请检查浏览器是否允许下载。',true)
    }
  }
  $('q').addEventListener('input',find)
  $('q').addEventListener('keydown',event=>{
    if (event.key==='Enter'&&!event.isComposing&&!selected&&matches.length===1)
      select(matches[0])
  })
  $('clear').onclick=()=>{
    $('q').value=''
    find()
    $('q').focus()
  }
  document.querySelectorAll('[data-code]').forEach(btn=>{
    btn.onclick=()=>select(byCode.get(btn.dataset.code))
  })
  for (const id of Object.keys(setting)) {
    const buttons=$(id).querySelectorAll('button')
    for (const btn of buttons) btn.onclick=()=>{
      setting[id]=btn.dataset.value
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(btn===b)))
      draw()
    }
  }
  $('frame').onchange=draw
  $('svg').onclick=()=>save('svg')
  $('pdf').onclick=()=>save('pdf')
  window.addEventListener('hashchange',()=>{
    if (location.hash.startsWith('#code=')) fromHash()
  })
  fromHash()
})()
