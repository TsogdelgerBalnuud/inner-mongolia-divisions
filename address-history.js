'use strict'

// Only exact, dated prefixes are matched. The trailing address stays untouched.
function addressHistory({tables,notices},villages,variants) {
  const normal = c => c.length===9 && c.endsWith('000') ? c.slice(0,6) : c
  const latest=tables.at(-1)
  const names=table=>new Map(table.rows.map(([c,n])=>[normal(c),n]))
  const current=names(latest), cache=new Map()
  const dated=t=>({url:t.url,date:t.asOf||t.published,label:t.title})
  const sample='https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/blob/v2.8.0/source/villages-2023.csv'
  function dataFor(year) {
    if(cache.has(year))return cache.get(year)
    const index=new Map()
    const put=(key,h)=>{
      if(!key)return
      if(!index.has(key))index.set(key,new Map())
      index.get(key).set(h.code+' '+h.name,h)
    }
    for(const t of tables){
      if(year && !t.asOf.startsWith(year))continue
      const map=names(t)
      for(const [raw,name]of t.rows){
        const code=normal(raw)
        if(code.length!==9)continue
        const city=map.get(code.slice(0,4)+'00'), county=map.get(code.slice(0,6))
        const h={code,name,city,county,date:t.asOf,ref:dated(t)}
        for(const k of [name,county+name,city+county+name,'内蒙古自治区'+city+county+name,raw])put(k,h)
      }
    }
    if(!year||year==='2023'){
      for(const v of villages){
        const [code,city,county,town,name]=v
        if(!name)continue
        const h={code,name,city,county,town,date:'2023-06-30',ref:{url:sample,date:'2023-06-30',label:'村居统计底表'}}
        const t=town.startsWith(county)?town.slice(county.length):town
        // All villages participate in disambiguation, even those without follow-up evidence.
        for(const k of [name,t+name,county+name,county+t+name,city+county+t+name,'内蒙古自治区'+city+county+t+name,code])put(k,h)
        if(code.startsWith('150821402'))for(const prefix of ['荣丰办事处','隆兴昌镇','隆兴昌镇荣丰办事处']){
          for(const area of ['',county,city+county,'内蒙古自治区'+city+county])put(area+prefix+name,h)
        }
      }
    }
    const entry={index,max:[...index.keys()].reduce((m,s)=>Math.max(m,s.length),0)}
    cache.set(year,entry)
    return entry
  }
  const tip=(url,date,label)=>({url,date,label})
  return function convert(input,year=''){
    const old=String(input??''), y=String(year||'')
    if(y&&!tables.some(t=>t.asOf.slice(0,4)===y))throw new RangeError('未收录的年份')
    const line=old.trimStart(),{index,max}=dataFor(y)
    const res={input:old,year:y,status:'未匹配',code:'',date:'',newCode:'',path:'',suggestion:'',detail:'',refs:[],reason:'从盟市、旗县、乡镇或代码开始填写。村居仅可选择 2023 年或自动查找。',review:true}
    let prefix='',hits
    for(let i=Math.min(max,line.length);i>0;i--){
      const k=line.slice(0,i)
      if(index.has(k)&&(!/^\d+$/.test(k)||line===k)){prefix=k;hits=[...index.get(k).values()];break}
    }
    if(!hits)return res
    const detail=line.slice(prefix.length)
    const path=h=>h.city+h.county+(h.town?.startsWith(h.county)?h.town.slice(h.county.length):h.town||'')+h.name
    if(hits.length>1)return {...res,detail,status:'有多个候选',reason:hits.map(h=>path(h)+' '+h.code).join('、'),refs:[...new Map(hits.map(h=>[h.ref.url,h.ref])).values()]}
    const h=hits[0], {code,name,city,county,town}=h
    Object.assign(res,{code,detail,date:h.date,path:path(h),refs:[h.ref]})
    if(town){
      const e=variants.records[code]
      if(e?.type==='town'){
        const target=[...current].find(([key,n])=>key.length===9 && key.startsWith(code.slice(0,6))&&n===e.town)
        res.refs.push(...e.sources.map(id=>dated(variants.sources[id])))
        return {...res,status:'有后续辖村依据',suggestion:city+county+e.town+name+detail,
          reason:'区政府 2024 年列名，2025 年街道报道印证。'+(target?'2026 年民政乡级代码 '+target[0]+'。':'')+'村级新代码、逐村生效日与门牌待核。'}
      }
      if(code.startsWith('150821402')){
        res.refs.push(tip('http://www.wuyuan.gov.cn/ywdt/tzgg/202212/P020260723374728398744.xlsx','2022 年度','荣丰六村项目表'))
        if(code==='150821402204'){
          res.refs.push(tip('https://szb.northnews.cn/nmgrb/resfile/2024-05-15/07/nmgrb2024051507.pdf#page=1','2024-05-15','荣丰办事处永星村'),tip('https://szb.nmgnews.com.cn/nmgrb/resfile/2026-06-04/04/nmgrb2026060404.pdf#page=1','2026-06-04','隆兴昌镇永星村'))
          return {...res,status:'乡名需复核',reason:'2024 年作荣丰办事处永星村，2026 年作隆兴昌镇永星村。未确认正式划转，保留原地址。'}
        }
        return {...res,status:'乡名需复核',reason:'2022 年项目表同列六村。未确认现行归属。'}
      }
      return {...res,status:'仅有历史记录',reason:'本工具没有该村的逐村变更对照。不能由代码前缀推算新归属。'}
    }
    const event=notices.flatMap(n=>n.events.map(e=>({...e,ref:dated(n)}))).find(e=>e.area.includes(county)&&e.note.includes(name.replace(/街道$/,''))&&e.approved>=h.date.slice(0,7))
    const now=current.get(code)
    if(event)res.refs.push(event.ref)
    res.refs.push(dated(latest))
    if(code==='150502006'&&name==='清真街道'&&now==='团结街道'&&event?.note.includes('更名为团结街道')){
      return {...res,status:'公告明确更名',suggestion:city+county+now+detail,newCode:code,reason:'2019 年 11 月批复更名，2026-06-30 名录列团结街道。门牌原样保留。',review:false}
    }
    if(!now||now!==name||event){
      return {...res,status:'需核实沿革',reason:(event?.note||'')+(now?'最新名录同码为'+now+'。':'最新名录未见原码。')+'请核对范围及新旧对应。'}
    }
    return {...res,status:'两期同名同码',newCode:code,reason:'仅核到乡级。名录同名同码不能证明边界或下级归属未变，详址保留。'}
  }
}
if(typeof module!=='undefined')module.exports=addressHistory
