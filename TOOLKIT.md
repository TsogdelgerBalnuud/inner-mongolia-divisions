# 内蒙古地名工具 · v3.0.0

[按任务筛选 15 个工具](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/tools.html)。离线使用目录时把相应网页放在同一目录。[按旗县下载](OFFLINE.md)另需配套数据库或增量包。

| 要做的事 | 在线使用 | 下载后本地使用 |
| --- | --- | --- |
| 蒙汉地名别名与异写搜索 | [在线使用](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/variants.html) · [使用说明](VARIANTS.md) | [下载页面](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/variants.html) |
| 旧地址转现址参考 | [在线使用](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/address.html) · [使用说明](ADDRESS.md) | [下载页面](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/address.html) |
| 蒙古文地名自动校对 | [在线使用](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/proof.html) · [使用说明](PROOF.md) | [下载页面](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/proof.html) |
| 按旗县下载数据库与增量更新 | [在线使用](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/offline.html) · [使用说明](OFFLINE.md) | [下载页面](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/offline.html) |
| 蒙汉双语标牌与工具目录 | [在线使用](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/signs.html) · [使用说明](SIGNS.md) | [下载页面](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/signs.html) |
| 查蒙古文间隔和不可见字符 | [在线检查](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/spacing.html) | [单文件离线版](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/spacing.html) |
| 查旧名、原码和批复 | [历年名录](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/history.html) · [公告摘要](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/history.html#notices) | [离线版](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/history.html) · [使用说明](HISTORY.md) |
| 分地区下载 Excel、批量纠错 | [选地区](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/local.html) · [检查回填](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/local.html#check) · [填表说明](LOCAL.md) | [local.html](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/local.html) |
| 识别一条地址、选地区、查输入法按键 | [单条解析](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/toolkit.html#address) · [地区选择器](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/toolkit.html#picker) · [词库查询](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/toolkit.html#ime) | [toolkit.html](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/toolkit.html) |
| 从一列完整地址批量识别地名，保留街巷门牌 | [批量地址解析](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/workbench.html#addresses) | [workbench.html](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/workbench.html) |
| 按代码或已拆列的盟市、旗县、乡镇、村居查名称及出处 | [分列地名核对](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/batch.html) | [batch.html](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/batch.html) |
| 补充蒙古文、改字或核对间隔 | [纠错投稿](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/workbench.html#contribute) | 打开同一份 workbench.html，切到“蒙古文地名纠错投稿” |

每张网页都能单独下载，用浏览器打开后断网使用。需要从工具页跳到本地查询页时，将同版 index.html、villages.html 等放在同一目录。在线页面会随主分支更新，复现结果请保留[本版附件](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/tag/v3.0.0)和[清单](data/manifest.json)。

## 两套名录

| 模式 | 名录时点 | 记录范围 | 代码 |
| --- | --- | --- | --- |
| admin | 2026-06-30 | [自治区民政厅](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202607/t20260717_2929989.html)的 1,149 条乡级以上区划 | 6 或 9 位 |
| history | 2023-06-30 | [历史统计底表](VILLAGES.md)的 13,905 条常规村居及其原上级，另有 687 条类似与虚拟统计记录不进入选择器 | 2、4、6、9 或 12 位 |

代码按字符串保存，和 `scope`、`asOf` 一起使用。例如 `152223107` 在两版中分别指图牧吉镇和好力保镇。历史上级沿用当年原名，无对应的蒙古文留空。村居层显示地名或拆分检索名，机构原称可到村居页核对。“机械生产队”没有可拆出的地名，仅保留统计原称供定位。

地名用例及网页时间可查[逐条依据](data/full.json)、[村居对照](data/villages.json)、[查阅说明](VILLAGES.md)和[上游记录](upstream.json)。项目选用稿、属地报道用字和开放地图用例都需要结合用途复核。用作收寄地址时，还需核实能否派送。

## 单条地址解析

从地名开始粘贴地址，去掉前面的姓名和电话。可省略上级，支持连续的中文名、收录的蒙古文全称、[简称](source/references/aliases.json)、部分机构原称或单个代码。按开头最长地名逐段匹配，检查上下级。间隔、蒙古文变体选择符和常见分隔符只在比较时忽略。未知街巷、楼栋和门牌保留在详情中，不判断是否存在。

- `auto` 分开运行两套名录，取识别范围更长的一侧。同范围通常优先民政版。两版都存在的九位代码需选版。可显式指定 `admin` 或 `history`。
- `matched` 只保证识别到的前缀在所用范围内唯一。`recognized` 为已识别原文，`detail` 为除去前导分隔符的余文。先检查到达的层级。
- `ambiguous` 时用 `candidates` 展示所有候选，结合上级或代码选择。`conflict` 表示相邻地名归属不一致，`unmatched` 表示开头无法识别。三种状态均不返回单一 `match`。
- 不推测错别字、未收录简称或历史变更。道路名恰好以另一地名开头时可能误判冲突，可单独输入区划部分。

## 批量地址解析

1. 在工作台点“试用示例”看五条结果。处理自己的数据时，粘贴每行一条的地址，或导入 UTF-8 的 CSV、TSV、TXT 文件。粘贴逗号分隔文本时手动选择“表格或 CSV”。确认“首行为表头”和“地址所在列”，无表头时取消勾选。每批最多 5,000 条数据、2 MB、128 列，单条地址最多 1,200 字符。
2. 选择名录后点“批量解析”。例如“和平村3组”在本版有 20 个候选，“3组”保留在详情。筛选待处理项，核对上级后手动选择。归属冲突或未识别时，核对原表后再解析。修改输入、名录或解析列会清空上次结果和手动选择。
3. 复制或下载 CSV 会按输入顺序导出**所有数据行和所有输入列**，包含当前筛选之外的行。附加列包括数据序号、状态、名录、截至日期、代码、路径、蒙古文参考、已识别前缀、未核实详情、候选数和版本。导出会将单元格内的换行和制表符换为空格，并在可能被表格软件当作公式的文本前加单引号。原文件不变。另一个“分列地名核对”页面仅导出筛选结果。

**地址隐私**　解析在本机执行，工具不会把输入地址上传、写入链接或保存到网站存储。请先移除姓名、电话及不需要的列。复制会写入系统剪贴板，下载会留下本地文件。“清空全部”只清空本页地址和结果，剪贴板及导出文件需另行清理。

## 蒙古文地名纠错投稿

1. 在[投稿页](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/workbench.html#contribute?scope=history&code=152223106201)用地名、拼音或代码检索，核对年份和上级。未收录的地名可选其上级，选择“地名或归属线索”，写明具体位置。
2. 按原文粘贴传统蒙古文，比较库内写法、建议写法和空格、U+180E、U+202F 的数量。只有专名时注明这一点。填写材料名称、公开链接或线下材料的核对方法、原文位置及理由。发布日期不明可留空。
3. 可离线复制或保存草稿。地址表格不会自动填进投稿。确认草稿可公开后再点“打开 GitHub 投稿草稿”，此时预填文字会传给 GitHub，网址可能保留在浏览器历史。请勿填写私人地址、电话或非公开链接。在 GitHub 主动提交后议题才公开，投稿本身不会直接修改数据。

## JavaScript 接入

从源码仓库根目录运行下例。浏览器使用同版 `diming.js` 暴露的 `Diming` 对象，方法相同。

```js
const d = require('./regions')
const a = d.parseAddress('内蒙古兴安盟扎赉特旗图牧吉镇乌雅嘎查12号')
console.log(a.status, a.match?.code, a.detail) // matched 152223106201 12号
console.log(a.path.map(r => r.name))
const rows = d.parseAddresses(['呼市新城区海拉尔东路街道7号', '和平村3组', '包头市扎赉特旗', '未知'])
console.log(rows.map(r => r.status)) // matched, ambiguous, conflict, unmatched
console.log(rows[1].candidates.length) // 20
console.log(d.parseAddress('152223107', 'history').match.name) // 好力保镇
```

`parseAddresses(values, scope)` 接受字符串数组，按输入顺序逐条返回与 `parseAddress` 相同的结果，默认 `auto`。表头、选列、人工确认和导出是网页功能。只有 `status === 'matched'` 时才读取 `match.code`，保存时一并记录 `match.scope`、`match.asOf` 和 `d.version`。用 `children(parentCode, scope)` 取下一级，根节点传 `null`。用 `path(code, scope)` 取从自治区到该记录的路径。这两个方法默认 `admin`，查询历史村居请显式传 `history`。

## 网页地区选择器

[下载 diming.js](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/diming.js) 放在 HTML 旁边。该文件自带两套数据，不加载网络服务。导出对象和方法参数见 [TypeScript 声明](regions.d.ts)。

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

省级固定为内蒙古。默认名录为 `admin`，切换上级会清空下级。`picker.value()` 读取当前选择，`picker.set(code, false)` 静默设值，`picker.reset()` 回到自治区，更换名录前用 `picker.destroy()` 移除控件。网页控件需要 DOM。

## 微信小程序原生组件

[下载 diming-picker.zip](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/diming-picker.zip) · [安装、示例页与事件字段](miniprogram/README.md) · [本地复测](tools/README.md#picker)

将压缩包内的 `components/diming-picker` 目录复制到小程序根目录，在页面 JSON 的 `usingComponents` 中注册 `diming-picker`，路径为 `/components/diming-picker/index`。按[示例页](miniprogram/pages/example)添加事件处理函数。

```xml
<diming-picker scope="history" value="152223106201"
  bind:change="changed" bind:invalid="invalid" />
```

`change` 的 `event.detail.complete` 表示是否已选到该版末级。民政版到乡级，历史统计版到村居。切换名录时同步清空 `value` 和表单结果，收到 `invalid` 时也清除旧值。组件自带数据，可离线使用。已在模拟环境编译 WXML 并核对交互，真机弹窗与蒙古文字体显示仍需实机核对。

## 输入法词库

[下载 Rime 包](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/diming-rime.zip) · [下载按地名排列的 CSV](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/ime.csv) · [安装与卸载说明](tools/rime.txt) · [Rime 配置指南](https://github.com/rime/home/wiki/CustomizationGuide)

1. 先在词库查询页试 `wuyagacha`、`wygc` 或 `乌雅嘎查`，也可以调用 `Diming.lookup('wygc', 30)`。同名按代码分行，方便看上级。
2. 备份 Rime 用户文件夹，解压并放入四个 YAML 文件。按包内 README.txt 把需要的方案追加到方案选单，保留自己的配置。重新部署，切换到“内蒙古地名·中文”或“内蒙古地名·蒙古文”。
3. 输入中文全名的拼音或首字母，然后选词。乌雅嘎查对应的蒙古文为 ᠤᠶᠠᠭ᠎ᠠ ᠭᠠᠴᠠᠭ᠎ᠠ。简拼可能重码，在测试中中文简拼的目标词是第 4 个。候选顺序可能随环境变化。蒙古文显示需要支持传统蒙古文的字体和排版系统。

v3.0.0 的 CSV 有 15,053 条带地名的记录。中文包括 1,149 条乡级以上地名与 13,904 条历史村居地名。可输出蒙古文的有 1,697 条，其中 548 条为含通名的村居参考。阿拉腾敖都嘎查村的蒙汉报道能相互印证所指地名，旧字形转写仍有重复字母和 t/d 疑问，暂用 ime=false 排除蒙古文输入法输出。词典合并内容和按键都相同的条目。本轮巴音温都尔的同名归属和赛乌素的转写仍需复核，均暂不输出。另有五原县 6 条及公忽洞、毕克梯、浩勒宝、三号村 4 条因异写或对应关系待核暂缓输出。专名、分场名、社区名参考和 ONON 候选也不进入蒙古文输出。表中空白的发布日期表示原出处未提供或本库未记录，项目审阅稿链接到同版完整证据，按代码查找。

拼音键由 [pypinyin 0.55.0](https://pypi.org/project/pypinyin/0.55.0/) 和[项目词组规则](tools/ime_pinyin.py)生成，去声调，ü 用 v，数字逐字读。只作助记输入，多音字和地方读法未逐条审音。普通构建读取[固定键表](source/references/ime-pinyin.tsv)，无需安装分词库。新增地名时更新键表再构建，单独修正读音可直接修改键表。发布前核对同版 [manifest.json](data/manifest.json)。方案在独立临时目录用 [librime 1.18.0](https://github.com/rime/librime/releases/tag/1.18.0) 验证了两套方案、两个地名的全拼和简拼上屏。

代码和方案按 [MIT](LICENSE-MIT) 提供。数据库按 [ODbL 1.0](LICENSE) 提供，含 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。保留上游署名和各自使用条件，详见[来源说明](SOURCES.md)。

## 蒙古文间隔与不可见字符

粘贴一条或多条地名，点行列位置可看原文与建议稿的竖排对照。普通空格 U+0020、窄不换行空格 U+202F、蒙古文元音分隔符 U+180E、变体选择符和零宽字符都有单独标记。行列从 1 起，按 Unicode 码位计数。原文留在本机，另行复制或下载建议文本，检查报告可导出 CSV。

默认只合并两个蒙古文字母之间连续的普通空格。旧式 U+202F 转为 U+180E、NBSP 改成普通空格分别需要勾选，只处理符合条件的蒙古文上下文。MVS 可用于分写末元音或后缀，FVS 和连接控制符会影响字形，均保留。请对照[Unicode 17 第 13 章](https://www.unicode.org/versions/Unicode17.0.0/core-spec/chapter-13/)和[本库约定](source/meta.json)。若间隔码位相同但显示宽度不同，可检查字体回退、表格对齐和字形塑造。工具不判断地名正误。
