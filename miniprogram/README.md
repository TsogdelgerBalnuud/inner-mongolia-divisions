# 微信小程序原生地区选择器

本组件无需网络、云开发或登录。下载发布附件 diming-picker.zip，解压后将 components/diming-picker 整个目录放进你项目的 miniprogramRoot 下。仓库源码用户先在根目录运行 python3 tools/build.py。示例在 pages/example 内，按需拷贝并在 app.json 的 pages 中注册 pages/example/index。保留原有页面、AppID、应用配置和授权设置。

在需要的页面 JSON 的 usingComponents 对象里增加以下键值。

```json
"diming-picker": "/components/diming-picker/index"
```

在页面 WXML 引用组件。

```xml
<diming-picker id="picker" scope="history" value="152223106201"
  bind:change="onRegion" bind:invalid="onInvalid" />
```

在页面 JavaScript 注册事件。

```js
Page({
  onRegion(event) {
    const r = event.detail
    this.setData({chosen: r.complete ? {code: r.code, scope: r.scope, asOf: r.asOf} : null})
  },
  onInvalid(event) {
    this.setData({chosen: null, hint: event.detail.message})
  }
})
```

| 输入 | 含义 |
| --- | --- |
| scope | admin 为默认，2026-06-30 民政区划，选择至乡镇街道。history 使用 2023-06-30 统计层级，选择至常规嘎查村居。 |
| value | 初值或外部更新的字符串代码。空串为自治区。可从中间层开始。切换 scope 时一同清空 value 和业务表单已保存结果，以免误用同码异地记录。 |
| disabled | 布尔值。禁用用户操作。 |

用户选择、重选上级或清空时触发 change。上级改变会清空所有下级。读取 event.detail 下的 code、scope、asOf、version、fullName、path、match、complete。match.mn 可能为空，match.form 标明项目选用、含通名或专名参考。村居名称采用地名或拆分检索名，历史统计机构名称不等同于现行地名。未拆出的“机械生产队”保留统计原称。设备缺少蒙古文字体时可能显示异常。

外部赋值不触发 change。无效代码或同码切换名录时触发 invalid 并清空下级。初始化后可用 this.selectComponent('#picker').getValue() 读取当前状态，用 reset() 重选。不要把单独九位代码当成跨版唯一键。示例按项目目录组织，没有绑定任何真实小程序。

代码 MIT，数据 ODbL 1.0，含 © OpenStreetMap contributors。上游、时间和核对边界见 https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/blob/main/TOOLKIT.md 和同版 upstream.json。请保留署名。微信组件文档见 https://developers.weixin.qq.com/miniprogram/dev/framework/custom-component/ ，选择器见 https://developers.weixin.qq.com/miniprogram/dev/component/picker.html 。
