const id=k=>document.getElementById(k), el=(t,s)=>{const e=document.createElement(t);e.textContent=s;return e}
const convert=addressHistory(timeline,villages,evidence)
for(const t of timeline.tables)id('year').add(new Option(t.asOf,t.asOf.slice(0,4)))
let rows=[],original=[],header=[],shown=0,job=0
const view=()=>rows.filter(r=>!id('pending').checked||r.review)
function clear(){
 job++;rows=[];id('list').replaceChildren();id('summary').textContent='等待对照';id('save').disabled=true;id('more').hidden=true
}
function page(reset=true){
 const list=view()
 if(reset){id('list').replaceChildren();shown=0}
 for(const r of list.slice(shown,shown+25)){
  const article=el('article',''),top=el('div',''),tag=el('span',r.status)
  top.className='row';tag.className=r.review?'badge':'badge ok'
  top.append(el('strong',r.number+'　'+r.input),tag);article.append(top)
  if(r.path)article.append(el('p',r.date+'　'+r.path+'　'+r.code))
  if(r.suggestion)article.append(el('b','建议写法　'+r.suggestion))
  if(r.detail&&!r.suggestion)article.append(el('p','保留详情　'+r.detail))
  article.append(el('p',r.reason))
  for(const s of r.refs){
   const a=el('a',s.date+' · '+s.label);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';article.append(a)
  }
  id('list').append(article)
 }
 shown+=25;id('more').hidden=shown>=list.length;id('save').disabled=!list.length
 id('summary').textContent='共 '+rows.length+' 条，待核 '+rows.filter(r=>r.review).length+' 条，筛选后 '+list.length+' 条'
}
function run(){
 clear()
 try{
  const lines=id('input').value.split(/\r?\n/)
  if(!lines.some(x=>x.trim()))throw Error('请先输入旧地址。')
  if(lines.length>5000||lines.some(s=>s.length>1200)||new Blob([id('input').value]).size>2000000)throw Error('单条上限 1,200 字，请分批处理。')
  rows=lines.map((v,i)=>({...convert(v,id('year').value),number:i+1,original:original[i]||[v]}))
  page()
 }catch(e){id('summary').textContent=e.message}
}
function resetFile(){original=[];header=[];id('file').value='';clear()}
id('run').onclick=run
id('input').oninput=resetFile
id('year').onchange=clear
id('examples').onclick=()=>{
 resetFile();id('year').value='';id('pending').checked=false
 id('input').value='通辽市科尔沁区清真街道12号\n呼和浩特市新城区东河街道塔利村3组\n五原县荣丰办事处永星村四组\n乌海市海勃湾区卡布其街道5号\n和平村3组'
 run()
}
id('more').onclick=()=>page(false)
id('pending').onchange=()=>page()
id('file').onchange=async()=>{
 const f=id('file').files[0]
 if(!f)return
 clear();const epoch=job
 id('input').value='';original=[];header=[]
 try{
  if(f.size>2000000)throw Error('文件请控制在 2 MB 以内。')
  const txt=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())
  if(epoch!==job)return
  const pos=Number(id('column').value)-1
  const table=/\.txt$/i.test(f.name)?txt.trimEnd().split(/\r?\n/).map(s=>[s]):parseTable(txt,true)
  if(!Number.isInteger(pos)||pos<0||pos>=128||!table.some(row=>row.length>pos)||table.some(row=>row.length>128))throw Error('请检查文件列号，最多 128 列。')
  if(id('header').checked)header=table.shift()||[]
  if(table.some(row=>/[\r\n]/.test(row[pos]||'')))throw Error('地址单元格含换行，请处理后再导入。')
  original=table;id('input').value=table.map(row=>row[pos]||'').join('\n')
  run()
 }catch(e){id('summary').textContent=e.message}
}
id('save').onclick=()=>{
 const n=Math.max(header.length,...rows.map(r=>r.original.length))
 const head=Array.from({length:n},(_,i)=>header[i]||'原表第'+(i+1)+'列')
 const data=view().map(r=>[...Array.from({length:n},(_,i)=>r.original[i]||''),r.number,r.input,r.year||'自动',r.status,r.path,r.date,r.code,r.suggestion,r.newCode,r.detail,r.reason,r.refs.map(s=>s.date+' '+s.label+' '+s.url).join(' | ')])
 const txt=formatRows([[...head,'序号','原地址','选择年份','判定','原归属','名录时点','原码','建议写法','新乡码','未核实详情','说明','依据'],...data])
 const a=el('a','');a.href=URL.createObjectURL(new Blob(['\ufeff',txt],{type:'text/csv;charset=utf-8'}));a.download='地址历年对照.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
