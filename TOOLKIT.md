# 内蒙古地名工具

[地址解析](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/toolkit.html#address) · [地区选择器](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/toolkit.html#picker) · [词库查询](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/toolkit.html#ime)

[下载离线网页](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v2.4.0/toolkit.html)后直接用浏览器打开。查询、解析和选择都在本机进行。地址不会写入链接、存储或发送给服务器。点击复制会写入系统剪贴板。下载附件和打开外部来源需要联网。离线查看详细证据时，把同版 index.html、villages.html 放在网页旁边。

## 两套名录

| 模式 | 名录时点 | 记录范围 | 代码 |
| --- | --- | --- | --- |
| admin | 2026-06-30 | [自治区民政厅](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202607/t20260717_2929989.html)的 1,149 条乡级以上区划 | 6 或 9 位 |
| history | 2023-06-30 | [历史统计底表](VILLAGES.md)的 13,905 条常规村居及其原上级，另有 687 条类似与虚拟统计记录不进入选择器 | 2、4、6、9 或 12 位 |

代码按字符串保存，和 `scope`、`asOf` 一起使用。例如 `152223107` 在两版中分别指图牧吉镇和好力保镇。历史上级沿用当年原名，无对应的蒙古文留空。村居层显示地名或拆分检索名，机构原称可到村居页核对。“机械生产队”没有可拆出的地名，仅保留统计原称供定位。

地名用例及网页时间可查[逐条依据](data/full.json)、[村居对照](data/villages.json)、[查阅说明](VILLAGES.md)和[上游记录](upstream.json)。项目选用稿、属地报道用字和开放地图用例都需要结合用途复核。用作收寄地址时，还需核实能否派送。

## 地址解析

从地名开始粘贴地址，去掉前面的姓名和电话。可省略上级，支持连续的中文名、收录的蒙古文全称、[简称](source/references/aliases.json)、部分机构原称或单个代码。按开头最长地名逐段匹配，检查上下级。间隔、蒙古文变体选择符和常见分隔符只在比较时忽略。未知街巷、楼栋和门牌保留在详情中，不判断是否存在。

```js
const d = require('inner-mongolia-divisions/regions')
const a = d.parseAddress('内蒙古兴安盟扎赉特旗图牧吉镇乌雅嘎查12号')
console.log(a.status, a.match?.code, a.detail) // matched 152223106201 12号
console.log(a.path.map(r => r.name))
console.log(d.parseAddress('和平村').candidates.length) // 20
console.log(d.parseAddress('152223107', 'history').match.name) // 好力保镇
```

- `auto` 分开运行两套名录，取识别范围更长的一侧。同范围通常优先民政版。两版都存在的九位代码需选版。可显式指定 `admin` 或 `history`。
- `matched` 只保证识别到的前缀在所用范围内唯一。`recognized` 为已识别原文，`detail` 为除去前导分隔符的余文。先检查到达的层级。
- `ambiguous` 时用 `candidates` 展示所有候选，结合上级或代码选择。`conflict` 表示相邻地名归属不一致，`unmatched` 表示开头无法识别。三种状态均不返回单一 `match`。
- 不推测错别字、未收录简称或历史变更。道路名恰好以另一地名开头时可能误判冲突，可单独输入区划部分。

## 网页和小程序接入

[下载 diming.js](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v2.4.0/diming.js) 放在 HTML 旁边。该文件自带两套数据，不加载网络服务。导出对象和方法参数见 [TypeScript 声明](regions.d.ts)。

```html
<div id="region"></div>
<output id="selection"></output>
<script src="./diming.js"></script>
<script>
  const picker = Diming.mountPicker(document.getElementById('region'), {
    scope: 'history',
    onChange({match, path, complete}) {
      document.getElementById('selection').textContent =
        path.map(row => row.name).join(' / ') + (complete ? ' · ' + match.code : '')
    }
  })
  picker.set('152223106201')
</script>
```

省级固定为内蒙古。切换上级会清空下级。使用 `picker.value()` 读取当前选择，`reset()` 回到自治区，`destroy()` 移除控件。更换版本先销毁旧控件。默认模式为 admin。Node 和支持 CommonJS 的小程序可用 `children(parentCode, scope)` 逐级取列表，根节点用 `null`，`path(code, scope)` 返回祖先至自身。原生小程序需自行渲染列表，网页控件需要 DOM。仅核过 Node 和浏览器，未在小程序真机验证。

## 输入法词库

[下载 Rime 包](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v2.4.0/diming-rime.zip) · [下载按地名排列的 CSV](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v2.4.0/ime.csv) · [安装与卸载说明](tools/rime.txt) · [Rime 配置指南](https://github.com/rime/home/wiki/CustomizationGuide)

1. 先在词库查询页试 `wuyagacha`、`wygc` 或 `乌雅嘎查`，也可以调用 `Diming.lookup('wygc', 30)`。同名按代码分行，方便看上级。
2. 备份 Rime 用户文件夹，解压并放入四个 YAML 文件。按包内 README.txt 把需要的方案追加到方案选单，保留自己的配置。重新部署，切换到“内蒙古地名·中文”或“内蒙古地名·蒙古文”。
3. 输入中文全名的拼音或首字母，然后选词。乌雅嘎查对应的蒙古文为 ᠤᠶᠠᠭ᠎ᠠ ᠭᠠᠴᠠᠭ᠎ᠠ。简拼可能重码，在测试中中文简拼的目标词是第 4 个。候选顺序可能随环境变化。蒙古文显示需要支持传统蒙古文的字体和排版系统。

2026-12-19 生成的 CSV 有 15,053 条带地名的记录。中文包括 1,149 条乡级以上地名与 13,904 条历史村居地名。可输出蒙古文的有 1,581 条，其中 432 条为含通名的村居参考。词典合并内容和按键都相同的条目。仅专名、待核项、ONON 抽查不进入蒙古文输出。表中空白的发布日期表示原出处未提供或本库未记录，项目审阅稿链接到同版完整证据，按代码查找。

拼音键由 [pypinyin 0.55.0](https://pypi.org/project/pypinyin/0.55.0/) 和[项目词组规则](tools/ime_pinyin.py)生成，去声调，ü 用 v，数字逐字读。只作助记输入，多音字和地方读法未逐条审音。普通构建读取[固定键表](source/references/ime-pinyin.tsv)，无需安装分词库。新增地名时更新键表再构建，单独修正读音可直接修改键表。发布前核对同版 [manifest.json](data/manifest.json)。方案在独立临时目录用 [librime 1.18.0](https://github.com/rime/librime/releases/tag/1.18.0) 验证了两套方案、两个地名的全拼和简拼上屏。

代码和方案按 [MIT](LICENSE-MIT) 提供。数据库按 [ODbL 1.0](LICENSE) 提供，含 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。保留上游署名和各自使用条件，详见[来源说明](SOURCES.md)。
