// 可选测试，在仓库根目录运行（macOS / Linux，Node.js 20+）。
// python3 tools/build.py
// deps=$(mktemp -d)
// npm install --prefix "$deps" --no-save miniprogram-simulate@1.7.0 jsdom@26.1.0
// NODE_PATH="$deps/node_modules" node tools/test-picker.cjs
// 用官方 WXML 编译器加载组件，在 jsdom 中模拟事件。不启动微信，不验证真机弹窗或字体。
const assert = require('node:assert/strict')
const path = require('node:path')
const {JSDOM} = require('jsdom')

const {window} = new JSDOM('', {url: 'https://localhost/'})
global.window = window
for (const key of ['document', 'Element', 'HTMLElement', 'HTMLUnknownElement', 'CustomEvent',
  'Node', 'Event', 'MutationObserver', 'getComputedStyle', 'localStorage', 'XMLHttpRequest', 'location']) {
  global[key] = window[key]
}

const simulate = require('miniprogram-simulate')
const dir = path.resolve(__dirname, '../miniprogram/components/diming-picker')
const picker = simulate.load(path.join(dir, 'index'), {compiler: 'official'})
const dataset = require(path.join(dir, 'dataset'))
const events = []
// 用父组件实际接收回调，以便发现选择器内部事件冒泡导致的重复通知。
const page = simulate.render(simulate.load({
  usingComponents: {'diming-picker': picker},
  template: '<diming-picker class="region" scope="{{scope}}" value="{{value}}" disabled="{{disabled}}" bind:change="receive" bind:invalid="receive" />',
  data: {scope: 'history', value: '152223106201', disabled: false},
  methods: {receive(e) { events.push({type: e.type, detail: e.detail}) }}
}))

async function test() {
  page.attach(document.createElement('parent-wrapper'))
  const region = page.querySelector('.region')
  const current = () => region.instance.getValue()
  const menus = () => region.querySelectorAll('.picker')
  const attrs = node => Object.fromEntries(node.attrs.map(a => [a.name, a.value]))
  const menu = i => attrs(menus()[i].toJSON())
  const resetButton = () => region.querySelector('.reset')
  const disabled = () => menus().map(node => attrs(node.toJSON()).disabled)
  const labels = () => region.querySelectorAll('.value').map(node => node.dom.textContent)

  function checkSelection(scope, code, complete) {
    const r = current()
    assert.equal(r.scope, scope)
    assert.equal(r.code, code)
    assert.equal(r.complete, complete)
    assert.equal(r.asOf, dataset[scope].asOf)
    assert.equal(r.version, dataset.version)
    assert.equal(r.path.at(-1).code, code)
    assert.equal(r.match.code, code)
    assert.equal(region.querySelector('.code').dom.textContent, code)
    assert.ok(region.querySelector('.summary').dom.textContent.includes(r.fullName))
    assert.ok(region.querySelector('.caption').dom.textContent.includes(r.asOf))
  }

  async function expectEvent(type, value) {
    await simulate.sleep(0)
    assert.deepEqual(events.map(e => e.type), type ? [type] : [])
    if (!type) return
    const {detail} = events.shift()
    if (type === 'change') assert.deepEqual(detail, current())
    else {
      assert.equal(detail.scope, region.data.scope)
      assert.equal(detail.value, value)
      assert.ok(detail.message)
    }
  }

  async function update(props, invalidValue) {
    page.setData(props)
    await expectEvent(invalidValue === undefined ? null : 'invalid', invalidValue)
  }

  async function choose(column, label, ignored = false) {
    const index = menu(column).range.indexOf(label)
    assert.ok(index >= 0, '找不到选项 ' + label)
    menus()[column].dispatchEvent('change', {detail: {value: String(index)}})
    await expectEvent(ignored ? null : 'change')
  }

  await expectEvent(null)
  checkSelection('history', '152223106201', true)
  assert.deepEqual(labels(), ['兴安盟', '扎赉特旗', '图牧吉镇', '乌雅嘎查'])
  assert.equal(region.querySelector('.mn').dom.textContent, current().match.mn)
  assert.match(region.dom.textContent, /历史统计归属/)

  await choose(2, '音德尔镇')
  checkSelection('history', '152223100', false)
  assert.equal(menu(3).value, 0)
  assert.ok(!menu(3).range.includes('乌雅嘎查'))
  await choose(0, '呼和浩特市')
  checkSelection('history', '1501', false)
  assert.deepEqual(labels(), ['呼和浩特市', '请选择旗县区', '请选择苏木乡镇街道', '请选择嘎查村社区'])
  assert.deepEqual(disabled(), [false, false, true, true])
  assert.equal(current().path.length, 2)

  await update({scope: 'admin', value: '150102'})
  checkSelection('admin', '150102', false)
  assert.equal(menus().length, 3)
  assert.doesNotMatch(region.dom.textContent, /历史统计归属/)
  await choose(2, '海拉尔东路街道')
  checkSelection('admin', '150102001', true)

  await update({disabled: true})
  assert.deepEqual(disabled(), [true, true, true])
  assert.equal(attrs(resetButton().toJSON()).disabled, true)
  await choose(0, '包头市', true)
  resetButton().dispatchEvent('tap')
  await expectEvent(null)
  region.instance.reset()
  await expectEvent(null)
  checkSelection('admin', '150102001', true)

  await update({disabled: false})
  assert.equal(attrs(resetButton().toJSON()).disabled, false)
  checkSelection('admin', '150102001', true)
  resetButton().dispatchEvent('tap')
  await expectEvent('change')
  checkSelection('admin', '150000', false)
  assert.deepEqual(disabled(), [false, true, true])

  // 同一代码跨名录须确认，外部赋值不发 change。
  await update({value: '150103'})
  await update({scope: 'history'}, '150103')
  checkSelection('history', '15', false)
  assert.deepEqual(disabled(), [false, true, true, true])
  await update({scope: 'admin', value: ''})
  await update({value: '152223106201'}, '152223106201')
  checkSelection('admin', '150000', false)
  assert.ok(region.querySelector('.warning'))
  await update({value: '150102'})
  assert.ok(!region.querySelector('.warning'))
  await update({scope: 'unknown'}, '150102')
  assert.equal(current(), null)
  assert.equal(menus().length, 0)
  assert.ok(!region.querySelector('.summary'))
  await update({scope: 'history', value: '152223106201'})
  checkSelection('history', '152223106201', true)
  region.instance.reset()
  await expectEvent('change')
  checkSelection('history', '15', false)
  console.log('diming-picker OK (WXML, miniprogram-simulate + jsdom)')
}

test().catch(err => {
  console.error(err)
  process.exitCode = 1
}).finally(() => {
  page.detach()
  window.close()
})
