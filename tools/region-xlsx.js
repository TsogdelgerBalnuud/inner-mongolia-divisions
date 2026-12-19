/* Only the workbook features used by this offline application. No external requests. */
const RegionXlsx = (() => {
  'use strict'
  const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const pkg = 'http://schemas.openxmlformats.org/package/2006/relationships'
  const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml'
  const prolog = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const enc = new TextEncoder()
  const dec = new TextDecoder('utf-8', {fatal:true})
  const fail = message => { throw new Error(message) }
  const crcTable = Uint32Array.from({length:256}, (_,n) => {
    for (let i=0;i<8;i++) n = (n>>>1) ^ ((n&1) ? 0xedb88320 : 0)
    return n
  })
  const crc = bytes => {
    let n = -1
    for (const v of bytes) n = crcTable[(n^v)&255] ^ (n>>>8)
    return (n ^ -1) >>> 0
  }
  const view = data => new DataView(data.buffer, data.byteOffset, data.byteLength)
  const set = (data, offset, value, width=4) => view(data)['setUint'+width*8](offset, value, true)
  const get = (data, offset, width=4) => view(data)['getUint'+width*8](offset, true)
  // Classic ZIP. Store uncompressed on browsers without raw DEFLATE support.
  async function zip(files) {
    const parts = [], directory = []
    let offset = 0
    for (const [name,s] of files) {
      const data = enc.encode(prolog+s), filename = enc.encode(name)
      let content = data
      try {
        const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))
        content = new Uint8Array(await new Response(stream).arrayBuffer())
      } catch { /* store */ }
      const local = new Uint8Array(30)
      set(local,0,0x04034b50)
      set(local,4,20,2)
      set(local,8,content===data ? 0 : 8,2)
      set(local,12,33,2)
      set(local,14,crc(data))
      set(local,18,content.length)
      set(local,22,data.length)
      set(local,26,filename.length,2)
      const entry = new Uint8Array(46)
      set(entry,0,0x02014b50)
      set(entry,4,20,2)
      entry.set(local.subarray(4),6)
      set(entry,42,offset)
      parts.push(local,filename,content)
      directory.push(entry,filename)
      offset += 30 + filename.length + content.length
    }
    const end = new Uint8Array(22)
    set(end,0,0x06054b50)
    set(end,8,files.length,2)
    set(end,10,files.length,2)
    set(end,12,directory.reduce((n,v)=>n+v.length,0))
    set(end,16,offset)
    return new Blob([...parts,...directory,end],{type:mime+'.sheet'})
  }

  const escape = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
  const literal = s => escape(String(s).replace(/_(?=x[0-9a-f]{4}_)/gi,'_x005F_')).replace(/\r/g,'&#13;')
  const col = i => (i>=26 ? col(Math.floor(i/26)-1) : '') + String.fromCharCode(65+i%26)
  const serial = iso => Math.round(Date.parse(iso+'T00:00:00Z')/86400000)+25569
  function relationships(items) {
    return '<Relationships xmlns="'+pkg+'">'+items.map(([type,url],i)=>
      '<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+type+'" Target="'+escape(url)+'"'+(type==='hyperlink'?' TargetMode="External"':'')+'/>').join('')+'</Relationships>'
  }
  function styles() {
    const fonts = ['','<b/>','','<u/>'].map((extra,i) =>
      '<font>'+extra+'<sz val="'+(i===2?12:10)+'"/><color rgb="FF'+['173F38','0A4F42','133E38','146652'][i]+'"/><name val="'+(i===2?'Mongolian Baiti':'Helvetica Neue')+'"/></font>')
    const fills = ['none','gray125','D5EBE3','FFF2C7','FFFAEB','EFF6F3'].map(color =>
      color.length===6 ? '<fill><patternFill patternType="solid"><fgColor rgb="FF'+color+'"/><bgColor indexed="64"/></patternFill></fill>'
        : '<fill><patternFill patternType="'+color+'"/></fill>')
    const formats = [[0,0,0],[1,2,49],[0,0,49],[2,0,49],[1,3,49],[0,4,49],[2,4,49],[3,0,49],[0,0,164],[0,4,164],[0,5,49]]
    const xfs = formats.map(([font,fill,id],i) =>
      '<xf fontId="'+font+'" fillId="'+fill+'" borderId="0" numFmtId="'+id+'" xfId="0" applyAlignment="1" applyFont="1" applyFill="1" applyNumberFormat="1"><alignment horizontal="'+([1,4].includes(i)?'center':id===164?'right':'left')+'" vertical="center" wrapText="1"/></xf>')
    return '<styleSheet xmlns="'+ns+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts><fonts count="4">'+fonts.join('')+'</fonts><fills count="6">'+fills.join('')+
      '</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+xfs.length+'">'+xfs.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
  }
  // Columns are [header, width, type]. All input and identifier cells stay literal.
  function sheet({columns,rows,freeze=2,filter=true}) {
    const last = col(columns.length-1)+(rows.length+1)
    const links = [], refs = [], validations = []
    const widths = columns.map(([label,w,type,choices],i) => {
      if (choices && rows.length) validations.push('<dataValidation type="list" allowBlank="1" showErrorMessage="1" error="请从菜单选择" sqref="'+col(i)+'2:'+col(i)+(rows.length+1)+'"><formula1>"'+choices.join(',')+'"</formula1></dataValidation>')
      return '<col min="'+(i+1)+'" max="'+(i+1)+'" customWidth="1" width="'+w+'"/>'
    })
    const panes = freeze ? '<pane xSplit="'+freeze+'" ySplit="1" topLeftCell="'+col(freeze)+'2" activePane="bottomRight" state="frozen"/>' : ''
    const xml = ['<worksheet xmlns="'+ns+'" xmlns:r="'+rel+'"><dimension ref="A1:'+last+'"/><sheetViews><sheetView workbookViewId="0">'+panes+'</sheetView></sheetViews><cols>'+widths.join('')+'</cols><sheetData>']
    for (let j=0;j<=rows.length;j++) {
      const values = rows[j-1]
      let lines = 1
      const cells = columns.map(([label,width,type],i) => {
        const addr=col(i)+(j+1), entry = j ? values[i] ?? '' : label
        const value=Array.isArray(entry) ? entry[0] : entry
        const link=Array.isArray(entry) && entry[1]
        const input = type?.startsWith('edit')
        const date= j && (type==='date' || type==='editDate') && /^\d{4}-\d\d-\d\d$/.test(value)
        const mn = type==='mn' || type==='editMn'
        let style = !j ? input?4:1 : link?7 : date||type==='editDate'?input?9:8 : input?mn?6:5 : mn?3 : type==='key'?10:2
        if (link && /^https?:\/\//.test(link)) {
          links.push(['hyperlink',link])
          refs.push('<hyperlink ref="'+addr+'" r:id="rId'+links.length+'"/>')
        }
        if (value==='') return input ? '<c r="'+addr+'" s="'+style+'"/>' : ''
        lines = Math.max(lines,...String(value).split('\n').map(t=>Math.ceil(t.replace(/[^\x00-\x7F]/g,'xx').length/(width-4))))
        const cell = '<c r="'+addr+'" s="'+style+'"'
        return date ? cell+'><v>'+serial(value)+'</v></c>' : cell+' t="inlineStr"><is><t xml:space="preserve">'+literal(value)+'</t></is></c>'
      })
      xml.push('<row r="'+(j+1)+'" ht="'+(j?Math.min(400,Math.max(32,lines*18+7)):34)+'" customHeight="1">'+cells.join('')+'</row>')
    }
    xml.push('</sheetData>')
    if(filter) xml.push('<autoFilter ref="A1:'+last+'"/>')
    if(validations.length) xml.push('<dataValidations count="'+validations.length+'">'+validations.join('')+'</dataValidations>')
    if(links.length) xml.push('<hyperlinks>'+refs.join('')+'</hyperlinks>')
    xml.push('</worksheet>')
    return [xml.join(''),links]
  }
  async function create(sheets) {
    const files=[['_rels/.rels',relationships([['officeDocument','xl/workbook.xml']])],['xl/styles.xml',styles()]]
    const rels=[],types=[['workbook.xml','sheet.main'],['styles.xml','styles']], tabs=[]
    sheets.forEach((def,i) => {
      const name='sheet'+(i+1)+'.xml',path='worksheets/'+name
      types.push([path,'worksheet'])
      rels.push(['worksheet',path])
      tabs.push('<sheet name="'+escape(def.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>')
      const [xml,links]=sheet(def)
      files.push(['xl/'+path,xml])
      if (links.length) files.push(['xl/worksheets/_rels/'+name+'.rels',relationships(links)])
    })
    rels.push(['styles','styles.xml'])
    files.push(['xl/_rels/workbook.xml.rels',relationships(rels)],
      ['xl/workbook.xml','<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+tabs.join('')+'</sheets></workbook>'],
      ['[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
        types.map(([path,type])=>'<Override PartName="/xl/'+path+'" ContentType="'+mime+'.'+type+'+xml"/>').join('')+'</Types>'])
    return zip(files)
  }

  // Resolve the named sheet after an Excel/WPS save. Ignore drawings and links.
  // Bound compressed and decoded sizes independently, including during streaming.
  function archive(data) {
    const damaged = '文件损坏或不是普通 XLSX，请重新下载回填模板'
    let p=data.length-22
    while (p>=Math.max(0,data.length-65557) && get(data,p)!==0x06054b50) p--
    if (p<0 || p<data.length-65557 || get(data,p+4)!==0) fail(damaged)
    const end=p, count=get(data,p+10,2)
    if (count>256 || !count) fail(damaged)
    p=get(data,p+16)
    const files=new Map()
    for (let i=0;i<count;i++) {
      if (p+46>end || get(data,p)!==0x02014b50 || get(data,p+8,2)&1) fail(damaged)
      const len=get(data,p+28,2)
      const name=dec.decode(data.subarray(p+46,p+46+len))
      if (files.has(name) || /vbaProject|\.bin$/i.test(name)) fail('请用不含宏和嵌入对象的 XLSX 文件')
      files.set(name,p)
      p+=46+len+get(data,p+30,2)+get(data,p+32,2)
    }
    let total=0
    return async (name,optional=false) => {
      if (!files.has(name)) return optional ? null : fail('找不到回填表，请使用本页下载的纠错模板')
      const p=files.get(name), mode=get(data,p+10,2), pos=get(data,p+42)
      const size=get(data,p+24)
      if (size>35000000 || (total+=size)>44000000 || pos+30>end || get(data,pos)!==0x04034b50) fail(damaged)
      const start=pos+30+get(data,pos+26,2)+get(data,pos+28,2)
      const finish=start+get(data,p+20)
      if (finish>end) fail(damaged)
      let bytes=data.subarray(start,finish)
      if (mode===8) {
        let stream
        try {stream=new DecompressionStream('deflate-raw')} catch {fail('浏览器不支持解压 XLSX，请升级浏览器或改用制表符粘贴')}
        const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader()
        bytes=new Uint8Array(size)
        let offset=0
        while (true) {
          const {done,value}=await reader.read()
          if (done) break
          if (value.length+offset>size) { await reader.cancel(); fail(damaged) }
          bytes.set(value,offset)
          offset+=value.length
        }
        if (offset!==size) fail(damaged)
      } else if (mode) fail(damaged)
      if (bytes.length!==size || crc(bytes)!==get(data,p+16)) fail(damaged)
      const s=dec.decode(bytes)
      if (/<!DOCTYPE|<!ENTITY/i.test(s)) fail(damaged)
      const doc=new DOMParser().parseFromString(s,'application/xml')
      if(doc.getElementsByTagName('parsererror').length) fail(damaged)
      return doc
    }
  }
  const tags=(doc,tag) => doc ? [...doc.getElementsByTagNameNS('*',tag)] : []
  const string=node=>tags(node,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')
    .replace(/_x([0-9a-f]{4})_/gi,(_,s)=>String.fromCharCode(parseInt(s,16)))
  async function read(file) {
    if (!/\.xlsx$/i.test(file.name) || file.size>52000000) fail('请选择不超过 52 MB 的 XLSX 回填表')
    const entry=archive(new Uint8Array(await file.arrayBuffer()))
    const book=await entry('xl/workbook.xml')
    const tab=tags(book,'sheet').find(n=>n.getAttribute('name')==='纠错回填')
    if (!tab) fail('没有“纠错回填”工作表。请下载回填模板，在该表填写')
    const id=tab.getAttributeNS(rel,'id') || tab.getAttribute('r:id')
    const target=tags(await entry('xl/_rels/workbook.xml.rels'),'Relationship')
      .find(n=>n.getAttribute('Id')===id && !n.getAttribute('TargetMode'))?.getAttribute('Target')
    if (!target || !/^(?:\/xl\/)?worksheets\/[a-z0-9_-]+\.xml$/i.test(target)) fail('回填工作表位置异常')
    const sheet=await entry(target.startsWith('/') ? target.slice(1) : 'xl/'+target)
    const strings=tags(await entry('xl/sharedStrings.xml',true),'si').map(string)
    const rows=tags(sheet,'row')
    if (rows.length>16000) fail('表格超出名录范围，请删除多余的空白行')
    const parsed=[], seen=new Set()
    const oldCalendar=/^(1|true)$/i.test(tags(book,'workbookPr')[0]?.getAttribute('date1904')||'')
    for (const node of rows) {
      const index=Number(node.getAttribute('r'))
      if(!Number.isInteger(index) || index<1 || seen.has(index)) fail('工作表行号无效或重复')
      seen.add(index)
      const cells=[]
      for(const cell of tags(node,'c')) {
        const address=cell.getAttribute('r')||''
        const m=/^([A-Z]{1,2})([0-9]+)$/.exec(address)
        if(!m || Number(m[2])!==index) fail('单元格位置异常，请检查第 '+index+' 行')
        const col=[...m[1]].reduce((a,b)=>a*26+b.charCodeAt(0)-64,0)-1
        if (col>=64 || cells[col]!==undefined) fail('请保留模板各列，不要添加额外数据')
        const type=cell.getAttribute('t')||'n'
        if (tags(cell,'f').length || type==='e') fail(address+' 含公式或错误值，请改用纯文本')
        let val=tags(cell,'v')[0]?.textContent ?? ''
        if (type==='inlineStr') val=string(cell)
        if (type==='s') {
          if (!/^\d+$/.test(val) || strings[Number(val)]===undefined) fail(address+' 文字索引异常')
          val=strings[Number(val)]
        }
        if (index>1 && /^(材料日期|底表截至)$/.test(parsed[0]?.cells[col])) {
          if (type==='n' && /^\d{1,5}$/.test(val)) val=new Date((Number(val)-25569+(oldCalendar?1462:0))*86400000).toISOString().slice(0,10)
          if (type==='d' && val.includes('T')) val=val.split('T')[0]
        }
        cells[col]=val
      }
      if(cells.some(v=>v!=='')) parsed.push({index,cells})
    }
    return parsed
  }
  return {create,read}
})()
