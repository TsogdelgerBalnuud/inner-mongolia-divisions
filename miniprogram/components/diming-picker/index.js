const model = require('./model')

Component({
  properties: {
    scope: {type: String, value: 'admin'},
    value: {type: String, value: ''},
    disabled: {type: Boolean, value: false}
  },
  data: {menus: [], selected: null, message: ''},
  lifetimes: {
    attached() {
      this._ready = true
      this.syncValue()
    },
    detached() { this._ready = false; this._scope = undefined }
  },
  observers: {
    'scope, value': function () {
      if (this._ready) this.syncValue()
    }
  },
  methods: {
    syncValue() {
      const scope = this.data.scope
      const value = this.data.value
      if (this._scope === scope && this._value === value) return
      const valid = s => s === 'admin' || s === 'history'
      if (valid(this._scope) && valid(scope) && scope !== this._scope && value && value === this._value) {
        this.applyCode('', false)
        this.triggerEvent('invalid', {scope, value, message:'切换名录时请重新选择代码'})
      } else this.applyCode(value, false)
      this._scope = scope
      this._value = value
    },
    applyCode(code, notify) {
      const scope = this.data.scope
      let selected
      try {
        selected = model.selection(scope, code)
      } catch (e) {
        const fallback = scope === 'admin' || scope === 'history' ? model.selection(scope, '') : null
        this._selected = fallback
        this.setData({message:e.message, selected:fallback, menus:fallback ? model.columns(fallback) : []})
        this.triggerEvent('invalid', {scope, value:code, message:e.message})
        return
      }
      this._selected = selected
      this.setData({menus:model.columns(selected), selected, message:''})
      if (notify) this.triggerEvent('change', selected)
    },
    onPick(event) {
      if (this.data.disabled) return
      const menu = this.data.menus[Number(event.currentTarget.dataset.index)]
      if (!menu || menu.empty) return
      const code = menu.codes[Number(event.detail.value)]
      if (code) this.applyCode(code, true)
    },
    reset() {
      if (!this.data.disabled) this.applyCode('', true)
    },
    getValue() { return this._selected || null }
  }
})
