'use strict'
;(() => {
  const $ = id => document.getElementById(id)
  const checker = DimingProof.index(JSON.parse($('records').textContent))
  const sample = [
    '呼和浩特市　ᠬᠥᠬᠡᠬᠤᠲᠠ',
    '永星村　ᠶᠦᠩ  ᠰᠢᠩ ᠲᠣᠰᠬᠣᠨ',
    '同名地　ᠪᠠᠶᠠᠨᠬᠠᠩᠭ᠋ᠠᠢ',
    '对照　ᠬᠥᠬᠡᠬᠣᠲᠠ'
  ].join('\n')
  const pageSize = 12
  let hits = [], visible = [], page = 0
  const el = (tag,text,cls) => {
    const node = document.createElement(tag)
    if (cls) node.className = cls
    if (text) node.textContent = text
    return node
  }
  const mn = text => {
    const node = el('span',text,'mn')
    node.lang = 'mn-Mong'
    return node
  }
  const btn = (label,action,cls) => {
    const node = el('button',label,cls)
    node.onclick = action
    return node
  }
  const message = (text,error=false) => {
    $('message').textContent = text
    $('message').classList.toggle('error',error)
  }
  function empty(title,note) {
    $('empty').hidden = false
    $('emptyTitle').textContent = title
    $('emptyNote').textContent = note
  }
  function reset() {
    const value = $('input').value
    const large = value.length > DimingProof.LIMIT
    $('counter').textContent = value.length.toLocaleString('en-US') + ' / 50,000 UTF-16'
    $('clear').disabled = !value
    $('example').disabled = !!value && value !== sample
    $('run').disabled = !value.trim() || large
    $('save').disabled = $('filter').disabled = true
    hits = []; visible = []; page = 0
    $('filter').value = 'all'
    $('pager').hidden = true
    $('previewHint').hidden = false
    $('hits').replaceChildren()
    $('marked').replaceChildren()
    $('total').textContent = $('review').textContent = $('ambiguous').textContent = '0'
    message(large ? '内容超出上限，请分段检查。没有截取正文。' : '', large)
    empty(value ? '请重新校对当前内容' : '先从一段文字开始',
      '每处地名都能定位到原文。遇到多地同名，按上级地名、代码和来源逐一核实。')
  }
  function origin(record,caption,reference) {
    const div = el('div',null,'source')
    const link = el(record.url ? 'a':'span', caption + ' · ' + record.kind)
    if (record.url) {
      link.href = record.url
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
    }
    const dates = []
    if (record.published) dates.push('发布 '+record.published)
    if (record.modified) dates.push('修订 '+record.modified)
    if (record.checked) dates.push('查阅 '+record.checked)
    div.append(link)
    if (dates.length) div.append(el('small','　'+dates.join(' · ')))
    if (record.title) div.append(el('p',record.title))
    if (record.mn && record.mn !== reference) {
      div.append(el('small','资料原串' + (record.encoding ? ' · '+record.encoding : '')), mn(record.mn))
    }
    return div
  }
  async function copy(value,node,button) {
    try {
      await navigator.clipboard.writeText(value)
      button.textContent = '已复制'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(node)
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      button.textContent = '请手动复制选中内容'
    }
  }
  function comparison(title,text,same=false) {
    const div = el('div',null,'compare'+(same?' equal':''))
    div.append(el('small',title),mn(text))
    return div
  }
  function candidate(hit,c,multi) {
    const row = c.row
    const body = el('div',null,'candidate')
    const head = el('div',null,'bar')
    head.append(el('h3',row.name),el('code',row.code))
    body.append(head)
    if (row.path) body.append(el('p',row.path,'small'))
    const meta = el('div',null,'meta')
    meta.append(el('span',row.scope))
    if (multi) meta.append(el('span',c.kind,'tag'+(c.kind==='原字相合'?'':' review')))
    body.append(meta)
    const pair = el('div',null,'pair')
    if (!multi && hit.raw !== row.mn) pair.append(comparison('原文',hit.raw))
    const standard = comparison(row.form==='专名参考'?'专名':'库内参考',row.mn,true)
    pair.append(standard)
    body.append(pair,el('p',c.reason,'reason'))
    if (c.diff) body.append(el('p',c.diff,'diff'))
    const actions = el('div',null,'bar')
    const detail = el('details',null,'source')
    detail.append(el('summary',c.via ? '查看选用依据和异写出处' : '查看选用依据'))
    const copyName = btn('复制参考',()=>copy(row.mn,standard.lastChild,copyName),'text')
    if (row.primary.url) actions.append(copyName)
    if (row.note) detail.append(el('p',row.note,'reason'))
    detail.append(origin(row.primary,'参考依据',row.mn))
    if (c.via) detail.append(origin(c.via,'异写出处',null))
    body.append(detail,actions)
    return body
  }
  function select(hit) {
    const t = $('input')
    t.focus()
    t.setSelectionRange(hit.offset,hit.end)
    t.scrollIntoView({block:'nearest'})
    const mark = $('match-'+hit.index)
    if (mark) mark.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  function hitCard(hit) {
    const article = el('section',null,'hit')
    article.id = 'result-'+hit.index
    const head = el('div',null,'bar')
    head.append(el('span',hit.kind,'tag'+(hit.review?' review':'')),
      btn('第 '+hit.line+' 行 · 第 '+hit.column+' 列　定位',()=>select(hit),'text'))
    article.append(head)
    const multi = hit.candidates.length > 1
    if (multi) {
      const pair = el('div',null,'pair')
      pair.append(comparison('原文',hit.raw))
      article.append(pair,el('p','找到 '+hit.candidates.length+' 个候选。先核实所属地区，再选择参考。','reason'))
    }
    for (const c of hit.candidates) article.append(candidate(hit,c,multi))
    return article
  }
  function render() {
    visible = hits.filter(h=>{
      switch ($('filter').value) {
        case 'review': return h.review
        case 'many': return h.candidates.length>1
        case 'same': return !h.review
        default: return true
      }
    })
    const pages = Math.ceil(visible.length/pageSize)
    $('pager').hidden = pages<2
    $('prev').disabled = page===0
    $('next').disabled = page+1>=pages
    $('page').textContent = (page+1)+' / '+pages+' 页'
    $('empty').hidden = true
    $('hits').replaceChildren(...visible.slice(page*pageSize,(page+1)*pageSize).map(hitCard))
    $('hits').scrollTop = 0
    if (!hits.length) {
      empty('未识别出已收录的地名','请核对文字编码、分词和上下文。漏字、未收录地名和部分屈折形式可能无法识别。')
    } else if (!visible.length) {
      empty('此筛选下没有结果','切换到“全部结果”查看其他地名。')
    }
  }
  function focusHit(hit) {
    $('marked').querySelector('.current')?.classList.remove('current')
    $('match-'+hit.index).classList.add('current')
    $('filter').value = 'all'
    page = Math.floor(hit.index/pageSize)
    render()
    const result = $('result-'+hit.index)
    result.scrollIntoView({block:'nearest'})
    result.querySelector('button').focus({preventScroll:true})
  }
  function annotate(value) {
    const frag = document.createDocumentFragment()
    let cursor = 0
    hits.forEach((hit,index)=>{
      hit.index = index
      const mark = el('mark',hit.raw,hit.review?'review':'')
      mark.id = 'match-'+index
      mark.title = hit.kind+' · '+hit.line+' 行 '+hit.column+' 列'
      mark.tabIndex = 0
      mark.setAttribute('role','button')
      mark.onclick = ()=>focusHit(hit)
      mark.onkeydown = e=>{
        if (e.key==='Enter'||e.key===' ') {
          e.preventDefault()
          focusHit(hit)
        }
      }
      frag.append(value.slice(cursor,hit.offset),mark)
      cursor = hit.end
    })
    frag.append(value.slice(cursor))
    $('previewHint').hidden = true
    $('marked').replaceChildren(frag)
    $('marked').parentNode.scrollTop = $('marked').parentNode.scrollLeft = 0
  }
  function run() {
    const text = $('input').value
    reset()
    if ($('run').disabled) return
    const result = checker.inspect(text,{near:$('near').checked})
    hits = result.hits
    $('total').textContent = String(hits.length)
    $('review').textContent = String(result.review)
    $('ambiguous').textContent = String(result.ambiguous)
    $('save').disabled = $('filter').disabled = !hits.length
    annotate(text)
    render()
    message('已识别 '+hits.length+' 处，待核 '+result.review+' 处。原文未改动。')
  }
  $('run').onclick = run
  $('input').oninput = reset
  $('input').onkeydown = event=>{
    if ((event.ctrlKey||event.metaKey) && event.key==='Enter' && !event.isComposing) {
      event.preventDefault()
      run()
    }
  }
  $('example').onclick = ()=>{ $('input').value=sample; run() }
  $('clear').onclick = ()=>{ $('input').value=''; reset(); $('input').focus() }
  $('near').onchange = ()=>{if (hits.length || $('marked').textContent) run()}
  $('filter').onchange = ()=>{ page=0; render() }
  $('prev').onclick = ()=>{ page--; render(); $('filter').scrollIntoView({block:'nearest'}) }
  $('next').onclick = ()=>{ page++; render(); $('filter').scrollIntoView({block:'nearest'}) }
  $('flip').onclick = ()=>{
    const isVertical = $('marked').classList.toggle('vertical')
    $('flip').setAttribute('aria-pressed',String(isVertical))
    $('flip').textContent = isVertical ? '横排' : '竖排'
  }
  $('save').onclick = ()=>{
    const url = URL.createObjectURL(new Blob([DimingProof.csv(hits)],{type:'text/csv;charset=utf-8'}))
    const a = document.createElement('a')
    a.href = url
    a.download = '蒙古文地名校对.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  reset()
})()
