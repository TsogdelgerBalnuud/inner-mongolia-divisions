// All comparison keys are ephemeral. Offsets always refer to untouched input.
'use strict'
const DimingProof = (() => {
  const LIMIT = 50000
  const flat = s => s.replace(/[^\u1820-\u1842]/gu, '')
  const marks = s => s.replace(/\p{Zs}/gu, '')
  const hex = c => c ? 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0') : '末尾'
  const explainCode = c => {
    const label = {' ':'普通空格','\u180b':'FVS1','\u180c':'FVS2','\u180d':'FVS3',
      '\u180e':'MVS','\u180f':'FVS4','\u202f':'窄不换行空格','\u00a0':'不换行空格',
      '\u200b':'零宽空格','\u200c':'零宽非连接符','\u200d':'零宽连接符'}[c]
    return (label ? label+' ' : '') + hex(c)
  }
  const difference = (a,b) => {
    if (a === b) return ''
    let i = 0
    while (a[i] === b[i]) i++
    return '首处差异在第 ' + (i+1) + ' 个码位，原文 ' + explainCode(a[i]) + '，参考 ' + explainCode(b[i])
  }

  function candidate(raw, row, via, near) {
    const exact = row.mn === raw
    let kind, reason, rank
    if (near) {
      kind = '一字之差'
      reason = '仅有一个基本字母不同。先核对地名和上下级，不据此改字。'
      rank = 3
    } else if (exact) {
      kind = '原字相合'
      reason = '与库内参考串相同，仍需确定所指地点。'
      rank = 0
    } else if (flat(row.mn) !== flat(raw)) {
      kind = '有据异写'
      reason = '公开资料收录了另一种拼写。对照原出处和文章所指地点。'
      rank = 2
    } else if (marks(row.mn) === marks(raw)) {
      kind = '间隔差异'
      const count = s => (s.match(/\p{Zs}/gu)||[]).length
      reason = '原文有 '+count(raw)+' 个空格，参考有 '+count(row.mn)+' 个。请同时核对分词位置和间隔类型。'
      rank = 1
    } else {
      kind = '字符差异'
      reason = '核对分隔符、选形符或连接字符，直接删去可能改变字形。'
      rank = 1
    }
    if (!row.primary.url) {
      kind = '出处待核'
      reason = '选用依据为内部审阅，没有直接的公开出处。仅用于定位。'
    } else if (row.form === '专名参考') {
      if (exact) kind = '专名待核'
      reason += ' 仅有专名参考，可能命中普通词。'
    }
    return {row, via, rank, kind, reason, diff:difference(raw,row.mn)}
  }

  function index(rows) {
    const known = new Map(), similar = new Map(), shapes = new Set()
    const shape = s => s.replace(/[\u1820-\u1842]/gu, "·")
    let max = 0
    function add(table,key,row,source) {
      if (!key) return
      if (!table.has(key)) table.set(key,new Map())
      const group = table.get(key)
      if (!group.has(row.code)) group.set(row.code,{row, sources:[]})
      if (source) group.get(row.code).sources.push(source)
      max = Math.max(max,key.length)
    }
    const mask = (s,i) => s.slice(0,i)+'?'+s.slice(i+1)
    for (const row of rows) {
      const key = flat(row.mn)
      add(known,key,row)
      for (const s of row.variants) add(known,flat(s.mn),row,s)
      // Only public, full reference names can yield a one-letter candidate.
      if (key.length >= 8 && row.primary.url && (!row.form || row.form === '含通名')) {
        shapes.add(shape(row.mn))
        for (let i=0; i<key.length; i++) add(similar,mask(key,i),row)
      }
    }

    function lookup(key,near,raw) {
      if (!near) return known.get(key)
      if (key.length < 8 || known.has(key)) return
      const pattern = shape(raw)
      if (!shapes.has(pattern)) return
      const result = new Map()
      for (let i=0; i<key.length; i++) {
        const group = similar.get(mask(key,i))
        if (group) for (const [code,item] of group) {
          if (shape(item.row.mn) === pattern) result.set(code,item)
        }
      }
      return result.size ? result : null
    }

    function inspect(text,{near=false}={}) {
      if (typeof text !== 'string') throw new TypeError('请输入文本')
      if (text.length > LIMIT) throw new RangeError('超过 50,000 个 UTF-16 单元，请分段检查。')
      const hits = []
      let line = 1, column = 1, offset = 0
      const move = end => {
        // Code point columns, UTF-16 selection offsets. Treat CRLF as one break.
        while (offset < end) {
          const c = text[offset]
          if (/[\n\r\u0085\u2028\u2029]/u.test(c)) {
            if (c !== '\n' || text[offset-1] !== '\r') line++
            column = 1
          } else column++
          offset += text.codePointAt(offset) > 65535 ? 2 : 1
        }
      }
      // Whitespace between words may vary. A punctuation mark or a table /
      // line break always terminates a run. Never match inside a longer word.
      const run = /[\u1820-\u1842\u180b-\u180f\u200b-\u200d\ufeff\u2060\u00ad\p{Zs}]+/gu
      for (const part of text.matchAll(run)) {
        const words = []
        for (const m of part[0].matchAll(/[^\p{Zs}]+/gu)) {
          const key = flat(m[0])
          if (!key) continue
          const start = part.index + m.index
          const end = start + m[0].length
          // Leave common linked case endings in the source. Do not strip
          // final A/E after MVS or split an internal suffix in a known name.
          const tail = /\u180e(?:ᠶᠢᠨ|ᠤᠨ|ᠦᠨ|ᠤ|ᠦ|ᠳᠤ|ᠳᠦ|ᠲᠤ|ᠲᠦ|ᠠᠴᠠ|ᠡᠴᠡ|ᠪᠠᠷ|ᠪᠡᠷ|ᠶᠢ|ᠢ)$/u.exec(m[0])
          words.push({start,end,key,tail:tail && tail[0]})
        }
        function spansFrom(i) {
          const spans = []
          for (let j=i,key=''; j<words.length; j++) {
            const w = words[j]
            if (w.tail) {
              const base = w.key.slice(0,1-w.tail.length)
              if (base) spans.push({key:key+base,j,end:w.end-w.tail.length})
            }
            key += w.key
            if (key.length > max) break
            spans.push({key,j,end:w.end})
          }
          return spans
        }
        for (let i=0;i<words.length;) {
          const start = words[i].start
          let match
          // Longest attested name wins. Approximate matches are opt-in, and
          // cannot hide a known match that starts later in the same span.
          const spans = spansFrom(i)
          for (const fuzzy of near ? [false,true] : [false]) {
            for (let k=spans.length-1;k>=0;k--) {
              const span = spans[k]
              if (span.key.length > max) continue
              const group = lookup(span.key,fuzzy,fuzzy ? text.slice(start,span.end) : '')
              if (!group) continue
              if (fuzzy && span.j > i && words.slice(i+1,span.j+1).some((_,offset)=>
                spansFrom(i+offset+1).some(s=>known.has(s.key)))) continue
              match = {...span,group,fuzzy}
              break
            }
            if (match) break
          }
          if (!match) { i++; continue }
          move(start)
          const raw = text.slice(start,match.end)
          const candidates = Array.from(match.group.values(), ({row,sources}) => {
            const attested = sources.find(s=>s.mn===raw) || (flat(row.mn)===match.key ? null : sources[0])
            return candidate(raw,row,attested,match.fuzzy)
          }).sort((a,b)=>a.rank-b.rank)
          const kind = candidates.length > 1 ? '多地候选' : candidates[0].kind
          hits.push({offset:start,end:match.end,line,column,raw,candidates,kind,review:kind!=='原字相合'})
          i = match.j+1
        }
      }
      const review = hits.filter(h=>h.review).length
      return {hits,review,ambiguous:hits.filter(h=>h.candidates.length>1).length}
    }
    return {inspect}
  }

  function csv(hits) {
    // No source text or context, only dictionary rows and generated positions.
    const cell = v => {
      const s = String(v ?? '').replace(/[\r\n\t]/gu,' ')
      return '"' + (/^[\s\p{Cf}]*[=+@\-＝＋＠－]/u.test(s) ? "'" : '') + s.replace(/"/g,'""') + '"'
    }
    const encode = fields => fields.map(cell).join(',')
    const lines = [encode(['行','列','本处判断','候选数','候选说明','代码','上级','中文','参考范围','蒙古文参考','选用依据','参考链接','资料日期','查阅日','异写链接'])]
    for (const hit of hits) for (const c of hit.candidates) {
      const r = c.row, p = r.primary
      lines.push(encode([hit.line,hit.column,hit.kind,hit.candidates.length,c.kind,r.code,r.path,r.name,
        r.scope,r.mn,p.kind,p.url,p.published||p.modified,p.checked,c.via?.url]))
    }
    return '\ufeff'+lines.join('\r\n')+'\r\n'
  }
  return {index,csv,LIMIT}
})()
if (typeof module !== 'undefined' && module.exports) module.exports = DimingProof
