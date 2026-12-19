Page({
  data: {scope:'admin', code:'150102001', result:''},
  switchEdition(e) {
    this.setData({scope:e.detail.value ? 'history' : 'admin', code:'', result:''})
  },
  changed(e) {
    const r = e.detail
    this.setData({result:r.complete ? r.fullName + ' · ' + r.code : ''})
  },
  invalid(e) { this.setData({result:e.detail.message}) }
})
