/*! Inner Mongolia divisions · MIT code · ODbL data incl. © OpenStreetMap contributors
 * https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions */
;(function (root, payload) {
  'use strict'
  const empty = Object.freeze([])
  const gap = /[\s\u180b-\u180f\u200b-\u200d,，、/／>＞·-]/u
  function normalize(text) {
    let key = ''
    const ends = []
    for (let i = 0; i < text.length; ++i) {
      if (gap.test(text[i])) {
        if (key && /[\u180b-\u180f\u200b-\u200d]/.test(text[i])) ends[key.length] = i + 1
      } else {
        key += text[i]
        ends[key.length] = i + 1
      }
    }
    return {key, ends}
  }
  const datasets = Object.create(null)
  const levels = ['自治区', '盟市', '旗县区', '苏木乡镇街道', '嘎查村社区']
  const dictionary = []
  for (const scope of ['admin', 'history']) {
    const {asOf, nodes} = payload[scope]
    const byCode = new Map(), children = new Map(), labels = new Map()
    let max = 0
    function append(map, key, item) {
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(item)
    }
    for (const [code,parentCode,depth,name,mn,form,names,py,initials] of nodes) {
      const row = Object.freeze({scope, asOf, code, parentCode, depth, level:levels[depth], name,
        mn:mn || null, form:form || null})
      byCode.set(code, row)
      append(children, parentCode, row)
      for (const label of new Set([name, ...names, ['含通名','项目选用'].includes(form) && mn].filter(Boolean)
                                     .map(x => normalize(x).key))) {
        if (!label) continue
        append(labels, label, row)
        max = Math.max(max, label.length)
      }
      if (py) dictionary.push(Object.freeze({row, pinyin:py, initials}))
    }
    for (const list of children.values()) Object.freeze(list)
    function path(code) {
      const chain = []
      for (let r = byCode.get(String(code)); r; r = byCode.get(r.parentCode)) chain.unshift(r)
      return chain
    }
    function match(key) {
      // Only consume adjacent place labels. Each subsequent match must descend
      // from the last one within this same edition, even when a level is omitted.
      let current = [], offset = 0
      while (offset < key.length) {
        let next, length
        for (length = Math.min(max, key.length - offset); length; --length) {
          next = labels.get(key.slice(offset, offset + length))
          if (next) break
        }
        if (!next) break
        const usable = !current.length ? next : next.filter(row =>
          path(row.code).slice(0,-1).some(p => current.includes(p)))
        if (!usable.length) return {offset, current, conflict:true}
        current = usable
        offset += length
      }
      return {offset, current, conflict:false}
    }
    datasets[scope] = {asOf, byCode, children, path, match}
  }
  function dataset(scope) {
    if (!datasets[scope]) throw new RangeError('请选择 admin 或 history')
    return datasets[scope]
  }
  function children(code, scope = 'admin') {
    return dataset(scope).children.get(code == null ? null : String(code)) || empty
  }
  function path(code, scope = 'admin') { return dataset(scope).path(code) }
  function parseAddress(value, scope = 'auto') {
    const input = String(value ?? '').trim()
    const {key, ends} = normalize(input)
    const choices = scope === 'auto' ? ['admin','history'] : [scope]
    const isCode = /^\d+$/.test(input)
    const options = choices.map(id => {
      const d = dataset(id)
      if (isCode) {
        const row = d.byCode.get(input)
        return {offset:row ? key.length : 0, current:row ? [row] : [], conflict:false}
      }
      return d.match(key)
    })
    let result = options[0]
    if (scope === 'auto') {
      const other = options[1]
      if (other.offset > result.offset) result = other
      else if (other.offset === result.offset && other.conflict) result = other
      // Do not assume which edition a bare township code belongs to.
      else if (isCode && input.length === 9 && other.offset && result.offset) {
        result = {...result, current:[...result.current, ...other.current]}
      } else if (result.offset && result.offset === other.offset && other.current.some(r => r.depth === 4)) {
        result = {...result, current:[...result.current, ...other.current]}
      }
    }
    const {offset,current,conflict} = result
    const pos = ends[offset] || 0
    const detail = input.slice(pos).replace(/^[\s,，、/／>＞·-]+/u,'')
    const status = !offset ? 'unmatched' : conflict ? 'conflict' : current.length > 1 ? 'ambiguous' : 'matched'
    const match = status === 'matched' ? current[0] : null
    return {input, status, match, path:match ? path(match.code, match.scope) : [],
      recognized:input.slice(0,pos), detail, candidates:conflict ? [] : current.slice()}
  }
  function parseAddresses(values, scope = 'auto') {
    if (!Array.isArray(values)) throw new TypeError('请传入地址数组')
    if (scope !== 'auto') dataset(scope)
    return values.map(value => parseAddress(value, scope))
  }
  function lookup(query, limit = 30) {
    const q = normalize(String(query ?? '').toLowerCase()).key
    if (!q) return []
    const exact = [], prefix = [], near = []
    for (const item of dictionary) {
      const {row,pinyin,initials} = item
      const terms = [row.code, row.name, pinyin, initials]
      if (row.mn && ['含通名','项目选用'].includes(row.form)) terms.push(normalize(row.mn).key)
      if (terms.includes(q)) exact.push(item)
      else if (terms.some(t => t.startsWith(q))) prefix.push(item)
      else if (row.name.includes(q)) near.push(item)
    }
    return exact.concat(prefix,near).slice(0,Math.max(0, limit))
  }
  function mountPicker(container, options = {}) {
    const scope = options.scope || 'admin'
    const d = dataset(scope)
    const depth = scope === 'admin' ? 3 : 4
    const doc = container.ownerDocument
    const root = children(null,scope)[0]
    const selects = []
    function value() {
      const selected = selects.filter(s => s.value).pop()
      const chain = path(selected ? selected.value : root.code, scope)
      return {scope, asOf:d.asOf, path:chain, match:chain.at(-1), complete:chain.length === depth + 1}
    }
    function render(start, preset = []) {
      for (let i=start; i<selects.length; i++) {
        const parent = i ? selects[i-1].value : root.code
        const rows = children(parent, scope)
        const menu = selects[i]
        const placeholder = doc.createElement('option')
        placeholder.value = ''
        placeholder.textContent = parent && !rows.length ? '该层暂无记录' : '请选择' + levels[i+1]
        menu.replaceChildren(placeholder)
        for (const row of rows) {
          const option = doc.createElement('option')
          option.value = row.code
          option.textContent = row.name
          menu.appendChild(option)
        }
        if (preset[i+1]) menu.value = preset[i+1].code
        menu.disabled = !rows.length
      }
    }
    const box = doc.createElement('div')
    box.className = 'diming-picker'
    for (let i=0; i<depth; i++) {
      const menu = doc.createElement('select')
      menu.setAttribute('aria-label',levels[i+1])
      menu.addEventListener('change', () => { render(i+1); options.onChange?.(value()) })
      selects.push(menu)
      box.appendChild(menu)
    }
    function set(code, notify = true) {
      const chain = path(code, scope)
      if (!chain.length) throw new RangeError('代码不在所选版本中')
      render(0, chain)
      if (notify) options.onChange?.(value())
    }
    set(options.code ?? root.code, false)
    container.appendChild(box)
    return {value, set, reset:() => set(root.code), destroy:() => box.remove()}
  }
  const api = Object.freeze({version:payload.version, parseAddress, parseAddresses, children, path, lookup, mountPicker})
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.Diming = api
})(typeof globalThis === 'object' ? globalThis : this, @@PAYLOAD@@)
