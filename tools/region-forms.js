/* Export and validation use the same immutable base fields. No geographic joins across years. */
const RegionForms = (() => {
  'use strict'
  const labels = {history:'村居统计', admin:'民政区划'}
  const fixed = [['代码',20,'key'],['地名',24,'key'],['原蒙古文',41,'mn']]
  const fields = [['建议地名',24,'edit'],['建议蒙古文',41,'editMn'],['建议机构名',30,'edit'],
    ['建议归属',36,'edit'],['材料名称',34,'edit'],['公开网址',44,'edit'],['材料日期',18,'editDate'],
    ['原文位置与说明',48,'edit'],['材料类型',20,'edit',['政府名录','公告文件','标牌照片','地方报道','其他材料']]]
  const context = [['机构原称',32],['蒙古文范围',20],['盟市',23],['旗县区',30],['苏木乡镇街道',38],
    ['类别',16],['名录',16],['底表截至',18,'date'],['版本',15],['底表原名',34]]
  const columns = [...fixed,...fields,...context]
  const keys = ['place','mn','committee','parent','source','url','date','note','type']
  const prep = s=>s==null?'':String(s)
  function records(data,scope) {
    const entries = data[scope].map(a=>{
      if(scope==='admin') {
        const [code,place,level,kind,area,county,ref]=a
        return {scope,code,place,level,kind,area:area||(level==='地级'?place:''),
          county:county||(level==='县级'?place:''),town:level==='乡级'?place:'',ref,raw:place}
      }
      const [code,place,kind,area,county,town,committee,raw,ref,onon,evidence,candidates]=a
      return {scope,code,place,kind,area,county,town,committee,raw,ref,onon,evidence,candidates}
    })
    for (const r of entries) {
      r.meta=[r.committee,r.ref?.form,r.area,r.county,r.town,r.kind,labels[scope],data.dates[scope],data.version,r.raw].map(prep)
      r.first=[r.code,r.place,r.ref?.mn].map(prep)
    }
    return entries
  }
  function generate(data,list,correction,site,repo,range) {
    const mode=list[0].scope
    const plain=list.map(r=>[...r.first,...r.meta])
    const sheets=[]
    if (correction) sheets.push({name:'纠错回填',columns,rows:list.map(r=>[...r.first,...fields.map(()=>''),...r.meta])})
    sheets.push({name:'地名名录',columns:[...fixed.slice(0,2),['蒙古文参考',42,'mn'],...context],
      rows:plain})
    const location = list.map(r=>{
      const page=site+(mode==='admin'?'index':'villages')+'.html#code='+r.code
      const mn=r.ref
      const check=r.onon
      return [r.code,r.place||r.raw,['查看详情',page],mn?.url?[mn.provider,mn.url]:mn?.provider,
        mn?.published, mn?.checked, mn?.note, check?.status,check?.mn,check?.checkedOn,check?.note]
    })
    sheets.push({name:'蒙古文依据',columns:[['代码',20],['地名或底表原名',32],['项目记录',18],['蒙古文来源',30],
      ['发布或修订',24,'date'],['查阅或核对日',21,'date'],['选用说明',65],['ONON 取舍',20],['地图候选（单列）',45,'mn'],['地图查阅日',18,'date'],['地图说明',58]],rows:location})
    const sources=[], towns=new Map()
    if(mode==='history') {
      for(const r of list) {
        for(const k of [...r.evidence,...r.candidates]) {
          const [title,url,asOf,published,checked,town,name,status,position,attachment]=data.evidence[k]
          sources.push([r.code,r.place||r.raw,data.relations[r.code]?.[k] || status,town,name,[title,url],asOf,published,checked,position,attachment?['原附件',attachment]:'',k])
        }
        const code=r.code.slice(0,9)
        if (!towns.has(code) && data.town[code]) {
          const [title,url,date,checked,note]=data.town[code]
          towns.set(code,[code,r.town,[title,url],date,checked,note])
        }
      }
    }
    if(sources.length) sheets.push({name:'地方列名',columns:[['代码',20],['地名或底表原名',30],['对应情况',24],
      ['来源乡名',35],['当地原称',33],['资料与链接',56],['资料时点',19,'date'],['网页发布日期',21,'date'],
      ['查阅日',18,'date'],['定位',55],['附件',16],['证据编号',29]],rows:sources})
    if(towns.size) sheets.push({name:'逐乡复查',columns:[['乡级统计代码',24],['统计乡名',42],['资料与链接',49],
      ['网页发布日期',22,'date'],['查阅日',18,'date'],['适用范围与待核事项',76]],rows:[...towns.values()]})
    const guide = [
      ['地区',range],['版本','v'+data.version+'，'+labels[mode]+'，底表截至 '+data.dates[mode]+'。项目核对日 '+data.reviewDate+'。'],
      ['中文来源',[mode==='history'?'2023 年统计名录归档':'内蒙古自治区民政厅区划表',data.origins[mode]]],
      ['口径',mode==='history'?'历史记录不能证明现行建制。地名与委员会原称分开。底表无法拆分的地名留空。':'只含所选区域及下级，最细到乡级。蒙古文是项目选用稿。'],
      ['蒙古文','空白表示暂缺。专名、分场、社区名参考均不得直接用作村委会全名。ONON 候选单列，未见地图更新时间。请用支持传统蒙古文的字体查看。'],
      ['地方证据','地方列名按同名或待核候选展开，同一代码可能有多行。逐乡复查只显示已做专项复查的单位。链接需联网。'],
      ['版本与来源',['本版上游地址和核对日期',repo+'/blob/v'+data.version+'/upstream.json']],
      ['地图入口',['ONON 地图','https://map.onon.cn/home/index']],
      ['许可',['ODbL 1.0，含 © OpenStreetMap contributors。保留各来源署名。',repo+'/blob/v'+data.version+'/LICENSE']]
    ]
    if(correction) guide.unshift(
      ['填写','只在“纠错回填”页的浅黄色列填写。每行对应一个代码。未改的行可留空或删除，排序时请整行排序。'],
      ['建议','至少填一项建议，保留原有各列。蒙古文按原文输入。未收录地名可选上级或相关记录，在说明中写明新增理由。'],
      ['证据','必填材料名称、原文位置与说明。可选填公开网址、材料类型和日期。未知日期留空。不得包含个人信息。'],
      ['交回',['保存为 XLSX 后回到此页检查，确认后仅分享修改稿。',site+'local.html#check']])
    sheets.push({name:'使用说明',columns:[['项目',22],['说明或原文链接',89]],rows:guide,filter:false,freeze:0})
    return sheets
  }
  function validate(data,all,rows,today) {
    if (rows.length<2 || rows.length>16000) throw Error('请保留模板表头及至少一行记录，最多 15,999 行')
    const header = rows[0].cells
    const indices=columns.map(([label])=>header.indexOf(label))
    if(indices.includes(-1) || new Set(header).size!==columns.length || header.length!==columns.length)
      throw Error('表头与回填表不符，请保留“纠错回填”页的全部原列和列名')
    const result=[], seen=new Map()
    for (const {index,cells} of rows.slice(1)) {
      const values=indices.map(i=>prep(cells[i]))
      if (!values.some(Boolean) && !cells.some(Boolean)) continue
      const [code,place,mn]=values
      const inputs=values.slice(fixed.length,fixed.length+fields.length)
      const change=Object.fromEntries(keys.map((k,i)=>[k,inputs[i]]))
      const meta=values.slice(fixed.length+fields.length)
      const problems=[]
      const r=all.get(code)
      const item={index,code,name:r?.place||r?.raw||place,problems,change,edited:inputs.some(Boolean)}
      if (cells.slice(columns.length).some(Boolean)) problems.push('有额外列，请保留模板列')
      if (seen.has(code)) {
        problems.push('代码与第 '+seen.get(code).index+' 行重复')
        seen.get(code).problems.push('代码与第 '+index+' 行重复')
      } else if (code) seen.set(code,item)
      if (!r) problems.push('代码为空或不在本版名录')
      else {
        if (meta[8]!==data.version) problems.push('版本不一致，请用本版重新导出')
        if (meta[6]!==labels[r.scope] || meta[7]!==data.dates[r.scope]) problems.push('名录或底表日期不符')
        if(place!==r.first[1] || mn!==r.first[2] || meta.some((v,i)=>v!==r.meta[i] && ![6,7,8].includes(i)))
          problems.push('原记录有改动，请只填建议列')
        item.record=r
      }
      if (item.edited) {
        if(!inputs.slice(0,4).some(v=>v.trim())) problems.push('请填写至少一项建议')
        else if (r && !inputs.slice(0,4).some((v,i)=>v.trim() && v.trim()!==[place,mn,r.committee,[r.area,r.county,r.town].filter(Boolean).join(' / ')][i]))
          problems.push('建议与原记录相同')
        if (inputs.some(s=>s!==s.trim() || /[\x00-\x08\x0B\x0C\x0E-\x1F\u202A-\u202E\u2066-\u2069]/.test(s))) problems.push('请清理首尾空白或异常控制符')
        if (inputs.some(v=>v.length>1200 || /^[=+@＝＋＠]/u.test(v.trim()))) problems.push('请使用 1,200 字以内的普通文字，不填公式')
        if(change.mn && (!/[ᠠ-ᡂ]/u.test(change.mn) || !/^[\u1800-\u18af\u200c\u200d\u202f\u00a0 ]+$/u.test(change.mn))) problems.push('建议蒙古文须使用传统蒙古文 Unicode')
        if (change.mn && /[ \u00a0\u180e\u202f]{2,}|^[\u180e]|[\u180e]$/u.test(change.mn)) problems.push('请核对连续间隔或首尾分隔符')
        if (!change.source.trim() || !change.note.trim()) problems.push('材料名称和原文位置与说明均为必填')
        if (change.type && !fields.at(-1)[3].includes(change.type)) problems.push('请从下拉菜单选材料类型')
        if (change.url) {
          try {
            const u=new URL(change.url)
            if(!/^https?:$/.test(u.protocol) || u.username || u.password || /\s/.test(change.url)) throw Error()
          } catch { problems.push('请用公开的 http 或 https 网址') }
        }
        if (change.date && (!/^\d{4}-\d{2}-\d{2}$/.test(change.date) || change.date>today ||
          !Number.isFinite(Date.parse(change.date)) || new Date(change.date).toISOString().slice(0,10)!==change.date))
          problems.push('日期须为有效的 YYYY-MM-DD，不得晚于今天')
      }
      result.push(item)
    }
    return result
  }
  function submission(result,data) {
    if(result.some(i=>i.problems.length)) throw Error('请先更正错误行')
    return result.filter(i=>i.edited).map(({record:r,change})=>({
      version:data.version,scope:r.scope,asOf:data.dates[r.scope],code:r.code,
      original:{place:r.place,raw:r.raw,committee:r.committee||null,mn:r.ref?.mn||null,
        prefecture:r.area,county:r.county,town:r.town},change:Object.fromEntries(Object.entries(change).filter(([,v])=>v))
    }))
  }
  return {records,generate,validate,submission,columns,labels,fields,keys}
})()
