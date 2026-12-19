// This module has no dependency on wx, the DOM or a network connection.
const source = require('./dataset')
const titles = ['自治区', '盟市', '旗县区', '苏木乡镇街道', '嘎查村社区']
const editions = Object.create(null)

function edition(scope) {
  if (scope !== 'history' && scope !== 'admin') throw new Error('名录必须为 admin 或 history')
  if (editions[scope]) return editions[scope]
  const data = source[scope]
  const byCode = Object.create(null)
  const children = Object.create(null)
  let root
  data.rows.forEach(function (a) {
    const code = a[0]
    const parentCode = a[1]
    const row = Object.freeze({code, parentCode, depth: a[2], level: titles[a[2]],
      name: a[3], mn: a[4] || null, form: a[5] || null, scope, asOf: data.asOf})
    byCode[code] = row
    if (!parentCode) root = row
    else (children[parentCode] || (children[parentCode] = [])).push(row)
  })
  editions[scope] = {root, byCode, children, asOf: data.asOf}
  return editions[scope]
}

function selection(scope, value) {
  const d = edition(scope)
  const match = value ? d.byCode[String(value)] : d.root
  if (!match) throw new Error('代码不在所选名录内')
  const path = []
  for (let row = match; row; row = d.byCode[row.parentCode]) path.unshift(row)
  return {scope, asOf: d.asOf, version: source.version, code: match.code, match, path,
    fullName: path.map(r => r.name).join(''), complete: match.depth === (scope === 'admin' ? 3 : 4)}
}

function columns(result) {
  const d = edition(result.scope)
  const menus = []
  for (let i = 1; i <= (result.scope === 'admin' ? 3 : 4); i++) {
    const parent = result.path[i-1]
    const current = result.path[i]
    const items = parent ? d.children[parent.code] || [] : []
    const placeholder = parent && !items.length ? '本级无记录' : '请选择' + titles[i]
    const labels = [placeholder].concat(items.map(r => r.name))
    const codes = [parent ? parent.code : ''].concat(items.map(r => r.code))
    const index = current ? codes.indexOf(current.code) : 0
    menus.push({title: titles[i], index, codes, labels, label: labels[index], empty: !items.length})
  }
  return menus
}
module.exports = {selection, columns}
