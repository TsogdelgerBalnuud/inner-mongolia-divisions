// Shared by the offline checker and Node tests. Never normalize or trim the source text.
'use strict'
const DimingSpacing = (() => {
  // Limit edits to gaps between two traditional Mongolian letters. Do not step
  // over joining controls, selectors, tabs or line breaks to find either end.
  const letter = c => /[\u1820-\u1842]/u.test(c)
  const newline = c => /[\n\r\u0085\u2028\u2029]/u.test(c)
  const space = c => /\p{Zs}/u.test(c)
  const code = c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')
  const special = /[\p{Z}\p{Cc}\p{Cf}\p{Co}\p{Default_Ignorable_Code_Point}]/u
  const known = {
    '\u180b':['FVS1','蒙古文变体选择符 1'], '\u180c':['FVS2','蒙古文变体选择符 2'],
    '\u180d':['FVS3','蒙古文变体选择符 3'], '\u180f':['FVS4','蒙古文变体选择符 4'],
    '\u200c':['ZWNJ','零宽非连接符'], '\u200d':['ZWJ','零宽连接符'],
    '\u200b':['ZWSP','零宽空格'], '\u2060':['WJ','零宽单词连接符'],
    '\ufeff':['BOM','字节顺序标记或零宽不换行空格'], '\u00ad':['SHY','软连字符'],
    '\u3000':['全角','全角空格'], '\u2009':['THIN','细空格'], '\u200a':['HAIR','极细空格'],
    '\u061c':['ALM','阿拉伯字母标记'], '\u200e':['LRM','从左至右标记'],
    '\u200f':['RLM','从右至左标记'], '\u202a':['LRE','从左至右嵌入'],
    '\u202b':['RLE','从右至左嵌入'], '\u202c':['PDF','结束方向格式'],
    '\u202d':['LRO','从左至右覆盖'], '\u202e':['RLO','从右至左覆盖'],
    '\u2066':['LRI','从左至右隔离'], '\u2067':['RLI','从右至左隔离'],
    '\u2068':['FSI','首个强方向字符隔离'], '\u2069':['PDI','结束方向隔离']
  }
  const breaks = {'\n':'LF','\r':'CR','\u0085':'NEL','\u2028':'LS','\u2029':'PS'}

  function classify(c, left, right, count, options) {
    const between = letter(left) && letter(right)
    const item = (label, name, note, status = '保留', replacement) =>
      ({label, name, note, status, replacement})
    if (c === ' ') {
      if (count > 1 && between) return item('空格×' + count, '连续普通空格', '合并为一个普通空格', '建议', ' ')
      if (left === '\u180e' || right === '\u180e')
        return item('空格', '普通空格', '紧邻 MVS，请核对是否多出空格', '待核')
      if (space(left) || space(right)) return item('空格', '普通空格', '多种空格相邻，请核对', '待核')
      return item(count === 1 ? '空格' : '空格×' + count, '普通空格', count === 1 ? '保留分词' : '可能用于对齐，保留原状')
    }
    if (c === '\u202f' || c === '\u00a0') {
      const narrow = c === '\u202f'
      const label = narrow ? 'NNBSP' : 'NBSP'
      const name = narrow ? '窄不换行空格' : '不换行空格'
      const enabled = narrow ? options.legacy : options.nbsp
      const action = narrow ? '替换为 U+180E' : '替换为普通空格'
      if (between && enabled) return item(label, name, action, '建议', narrow ? '\u180e' : ' ')
      const note = between ? (narrow ? '核对是否为旧式后缀间隔' : '核对是否为普通词间空格') : '未被两个蒙古文字母直接夹住，保留原状'
      return item(label, name, note, between || space(left) || space(right) ? '待核' : '保留')
    }
    if (c === '\u180e') {
      const repeat = left === c || right === c
      return item('MVS', '蒙古文元音分隔符', repeat ? '连续出现，请对照来源' : '可用于分写末元音或后缀', repeat ? '待核' : '保留')
    }
    if (c === '\t') return item('TAB', '制表符', '保留表格列边界')
    if (newline(c)) return item(breaks[c], '换行符', '保留换行')
    if (known[c]) {
      const [label, name] = known[c]
      if (label.startsWith('FVS') || label === 'ZWJ' || label === 'ZWNJ')
        return item(label, name, '可能影响字形，保留原位')
      if (/\p{Bidi_Control}/u.test(c)) return item(label, name, '可能改变显示顺序，请核对', '待核')
      return item(label, name, '可能影响间距或断行，请核对', '待核')
    }
    if (/\p{Co}/u.test(c)) return item('PUA', '私用区字符', '可能依赖原字体或旧编码', '待核')
    if (/\p{Variation_Selector}/u.test(c)) return item('VS', '变体选择符', '可能影响字形，保留原位')
    return item(code(c), space(c) ? '其他空格' : '控制或默认不可见字符', '请与原始材料核对', '待核')
  }

  function inspect(text, options = {}) {
    if (typeof text !== 'string') throw new TypeError('请输入文本')
    const events = []
    const chars = Array.from(text)
    const out = []
    let offset = 0, line = 1, column = 1, changes = 0, review = 0, start = 0
    for (let i = 0; i < chars.length;) {
      const c = chars[i]
      let n = 1
      if (c === ' ') while (chars[i+n] === c) n++
      const next = chars[i+n] || ''
      const end = offset + c.length * n
      if (special.test(c)) {
        const info = classify(c, chars[i-1] || '', next, n, options)
        if (info.replacement !== undefined) {
          out.push(text.slice(start, offset), info.replacement)
          start = end
          changes++
        }
        if (info.status === '待核') review++
        // offset/end are UTF-16 for HTML selection. All user positions count
        // code points, so e.g. a supplementary character advances one column.
        events.push({...info, line, column, position:i+1, offset, end, count:n, code:code(c)})
      }
      if (newline(c) && !(c === '\r' && next === '\n')) {
        line++
        column = 1
      } else column += n
      i += n
      offset = end
    }
    out.push(text.slice(start))
    return {text, suggestion:out.join(''), events, changes, review,
      lines:text ? line : 0, length:chars.length}
  }

  // Only generated fields are exported. No source cell, context, text fragment
  // or filename supplied by the user is interpolated into spreadsheet cells.
  function csv(result) {
    const cell = v => {
      const value = String(v)
      return '"' + (/^[\s\p{Cf}]*[=+@\-＝＋＠－]/u.test(value) ? "'" : '') + value.replace(/"/g, '""') + '"'
    }
    const row = fields => fields.map(cell).join(',')
    const rows = [row(['行','列','全文位置','字符数','Unicode','标记','名称','处理','说明'])]
    for (const e of result.events)
      rows.push(row([e.line,e.column,e.position,e.count,e.code,e.label,e.name,e.status,e.note]))
    return '\ufeff' + rows.join('\r\n') + '\r\n'
  }
  return {inspect, csv}
})()
if (typeof module !== 'undefined' && module.exports) module.exports = DimingSpacing
