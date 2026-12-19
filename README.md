# 内蒙古行政区划蒙汉对照

[批量核对名单](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/batch.html) · [查乡级以上](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/) · [查嘎查、村、社区](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html) · [逐旗县核对](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/review.html) · [下载稳定版](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/latest)

[表格 CSV](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/raw/main/data/names.csv) · [精简 JSON](https://raw.githubusercontent.com/TsogdelgerBalnuud/inner-mongolia-divisions/main/data/names.json) · [逐条出处 JSON](https://raw.githubusercontent.com/TsogdelgerBalnuud/inner-mongolia-divisions/main/data/full.json) · [离线网页版](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/raw/main/docs/index.html) · [提交纠错](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/issues/new)

输入中文、传统蒙古文、完整路径（如“林西县新林镇”）或区划代码查找地名，复制蒙古文全称，查看上下级和每条写法的取舍依据。下载离线网页后，用浏览器打开即可，字体和全部数据都在同一个文件里。

## 直接使用

[104 个待补地名的后续复查](research/2026-12-20/README.md) · [下载离线查书页](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/raw/main/research/2026-12-20/reader.html) · [查书表 CSV](research/2026-12-20/review-104.csv) · [两本书的购买与借阅](BOOKS.md)

**[全部 15 项工具](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/tools.html)**　[106 条逐名复查](RESEARCH.md) · [106 条复查表 CSV](data/research-106.csv)

| 需求 | 入口 | 用法 |
| --- | --- | --- |
| 蒙汉地名别名与异写搜索 | [打开工具](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/variants.html) · [说明](VARIANTS.md) | 按原字优先查村居、地方机构名和蒙古文，另列三组同镇异写及新城区三村归属证据 |
| 旧地址转现址参考 | [打开工具](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/address.html) · [说明](ADDRESS.md) | 支持九期民政名录、逐村有据建议、待核筛选及保留原始列的 CSV 导出 |
| 蒙古文地名自动校对 | [打开工具](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/proof.html) · [说明](PROOF.md) | 粘贴公文或新闻，定位原字、格式差异和多地候选，可按出处复核并导出 |
| 按旗县下载数据库与增量更新 | [打开工具](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/offline.html) · [说明](OFFLINE.md) | 覆盖 103 个旗县及 4 个独立历史统计区，提供 SQLite、增量文件、离线升级及校验脚本 |
| 蒙汉双语标牌与工具目录 | [打开工具](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/signs.html) · [说明](SIGNS.md) | 竖排蒙古文和中文共用矢量轮廓预览，支持 SVG 和 PDF，整合查询、校对、地址与离线下载 |
| 查嘎查村补名依据 | [逐名记录](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#trace) · [仍待补](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#unresolved) · [下载 CSV](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/trace-112.csv) | 查看 112 条检索词、原文链接、网页日期和 ONON 核对结果 |
| 核对蒙古文间隔与隐藏字符 | [逐行检查](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/spacing.html) · [离线版](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/spacing.html) | 对照竖排字形、空格和控制符，先预览再复制，可导出检查报告 |
| 对照历年行政区划 | [比较两期](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/history.html) · [变更公告](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/history.html#notices) · [数据和方法](HISTORY.md) | 2018 年底至 2026 年 6 月共九期，可查旧名、原码和公告，下载筛选结果 |
| 只下载本地区的名录 | [按地区下载 Excel](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/local.html) · [荣丰六村](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/local.html#town=150821402) | 选盟市、旗县、苏木乡镇，可只导出缺蒙古文的村。地名、机构和出处分别保留 |
| 基层一次反馈多处地名 | [下载模板](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/local.html#review) · [检查回填](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/local.html#check) · [用法](LOCAL.md) | 浅黄色列填写建议和材料。在本机查错，只导出有改动的行 |
| 拆分一批地址，保留原表和门牌 | [批量解析](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/workbench.html#addresses) · [下载离线版](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/workbench.html) | 粘贴或导入 CSV、TSV、TXT，每批最多 5,000 行。重名手选，导出全部行 |
| 补充或更正蒙古文 | [纠错投稿](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/workbench.html#contribute) | 查地名或代码，竖排比对，附原文和日期。可下载草稿，公开提交需本人确认 |
| 微信小程序里逐级选地区 | [组件 ZIP](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/diming-picker.zip) · [接入示例](miniprogram/README.md) | 复制组件目录，选择民政或历史统计名录，回传代码、日期、路径和蒙古文 |
| 把一行地址拆成地区和详情 | [地址解析](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/toolkit.html#address) | 试“图牧吉镇乌雅嘎查12号”。重名时选择上级 |
| 在表单逐级选地区 | [地区选择器](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/toolkit.html#picker) | 2026 民政版到乡镇，2023 统计版到村居。可复制路径和代码 |
| 用拼音输入中文或传统蒙古文 | [查词](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/toolkit.html#ime) · [Rime 包](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/diming-rime.zip) · [CSV](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/ime.csv) | 输入 `wuyagacha` 或 `wygc` 后选词 |

[下载三合一离线网页](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/toolkit.html) · [下载独立 JavaScript](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/diming.js) · [安装、接入与限制](TOOLKIT.md)。地址和查询只在本地处理。

**手里有一张名单？** 打开[批量核对](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/batch.html)，粘贴表格或导入 UTF-8 CSV。勾选按盟市、旗县、乡镇、村居顺序排列的列，也可以只选代码列。试试“和平村”和“扎赉特旗图牧吉镇乌雅嘎查”。同名记录列出归属供选择，没依据的蒙古文留空。可复制结果回原表，也可导出带来源的 CSV。

名单只在浏览器本地处理。[下载单文件离线版](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/batch.html)后断网可用，查看外部出处需要联网。每批上限 20,000 行，导出时只包含当前筛选结果。若要逐行贴回原表，先清除筛选并检查空行。唯一匹配仅表示本版数据中只有一项符合输入。

**乡级以上 1,149 条**，包括自治区、12 个盟市、103 个旗县市区、1,033 个苏木乡镇和街道。区划截至 **2026-06-30**，蒙古文校订于 **2026-12-19**。

**村级历史名录 13,905 条**，包括 3,070 条嘎查、8,042 条其他村委会、2,793 条居委会，另列 687 条类似及虚拟统计记录。中文底表截至 **2023-06-30**。1,178 条有传统蒙古文参考，其中 567 条含通名、604 条仅作专名参考，另有 6 条分场名、1 条社区名参考。其余 12,727 条留空。地名、底表机构名、地方资料所载机构名分别提供。

**旗县核对进度 · 2026-12-19**　103 个旗县市区均已复查。12 个找到整表，其中 1 个有明确资料时点的政府整表，4 个政府整表时点未明，5 个为历史整表，2 个为二手整表。其余 91 个只有局部资料，部分仅涉及社区。尚未核齐全区现行名单。

**24 个乡级统计单位 · 2026-12-20**　207 条历史记录已有 103 条蒙古文参考。原有的 112 个缺口中，两轮累计[补入 8 条](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#resolved)，[仍缺 104 条](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#unresolved)。本轮补入塔利村和巴音嘎查，在这批之外另补 4 个村。未取得可替换整张历史底表的现行名册。

荣丰六村均有政府蒙古文出处。[永星村 ᠶᠦᠩ ᠰᠢᠩ ᠲᠣᠰᠬᠣᠨ](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#code=150821402204)取自五原县政府蒙古文稿。行政村现状与村委会全称另核。

[逐乡复查](TRACE28.md) · [207 条逐村明细](data/places-revisit.csv) · [荣丰办事处六村](RECHECK27.md#rongfeng) · [下载本轮回填表](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/local.html#review)。五原县六村同列的项目表适用年度为 2022 年。24 个单位均有逐名对照材料，原文乡名、通名或范围仍有差异。

[前轮 25 个单位](FOLLOWUP.md) · [57 个单位](data/town-recheck.csv) · [440 条明细](data/town-places.csv) · [原 280 个单位累计进度](data/town-audit.csv) · [核对范围](VILLAGES.md#towns) · [后续功能建议](ROADMAP.md)

全库累计 1,340 组资料共列名 7,098 次，能与 2023 年底表按同乡同名对应的嘎查村有 3,457 条。按旗县查看缺口可先读[逐县复查记录](source/references/county-audit.json)。核对蒙古文可下载[政府用例蒙汉对照 CSV](data/village-bilingual.csv)，按“对照方式”区分同一报道两版和项目配对。

[旗县汇总 CSV](data/county-review.csv) · [乡镇进度 CSV](data/town-review.csv) · [逐名对照 CSV](data/village-evidence.csv) · [全部资料和日期 JSON](data/county-review.json) · [查机构原称](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/review.html#committee) · [查 ONON 检索记录](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#onon)

[村级表格](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/raw/main/data/villages.csv) · [村级 JSON](https://raw.githubusercontent.com/TsogdelgerBalnuud/inner-mongolia-divisions/main/data/villages.json) · [村级离线页](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/raw/main/docs/villages.html) · [只看蒙古文对照](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#mn) · [来源与筛查说明](VILLAGES.md)

**两个年份分开使用。** 不要截取村级代码前九位关联民政名录。以[乌雅嘎查](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#code=152223106201)为例，2023 年统计代码中的图牧吉镇对应 `152223106`，2026 年民政名录中图牧吉镇为 `152223107`。查询页保留当年隶属，另列可核对的乡级候选。

| 区划代码 | 中文 | 传统蒙古文 | 所属区划 |
| --- | --- | --- | --- |
| 150000 | 内蒙古自治区 | ᠥᠪᠥᠷ ᠮᠣᠩᠭᠣᠯ᠎ᠤᠨ ᠥᠪᠡᠷᠲᠡᠭᠡᠨ ᠵᠠᠰᠠᠬᠤ ᠣᠷᠣᠨ | — |
| 150200 | 包头市 | ᠪᠤᠭᠤᠲᠤ ᠬᠣᠲᠠ | 内蒙古自治区 |
| 150421105 | 绍根镇 | ᠱᠤᠤ ᠪᠠᠯᠭᠠᠰᠤ | 赤峰市阿鲁科尔沁旗 |
| 150923101 | 十八顷镇 | ᠠᠷᠪᠠᠨ ᠨᠠᠢ᠍ᠮᠠᠨ ᠴᠢᠩ ᠪᠠᠯᠭᠠᠰᠤ | 乌兰察布市商都县 |

**检索说明**　可检索选用名、代码、地名路径及有出处的完整简称和历史名称，例如“呼市”“达茂旗”“归绥市”。勾选“查异写”可查未排除的对照文字。核对[同名地名](data/homonyms.json)时请同时看辖区与代码。

可按盟市、旗县和核对条件筛选，分享[单条地名](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/#code=150102002)，或查阅[待核对清单](data/review.json)、[同名异写案例](HOMONYMS.md)和[查证入口及 ONON 地图核对记录](REFERENCES.md)。

## 上游地址与更新时间

**[v3.0.0](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/tag/v3.0.0) 于北京时间 2026-12-20 00:53:00 发布**。[发布接口](https://api.github.com/repos/TsogdelgerBalnuud/inner-mongolia-divisions/releases/tags/v3.0.0)提供 UTC 时间。首版 [v1.0.0](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/tag/v1.0.0) 于北京时间 2026-12-19 01:46:22 发布。下表采用北京时间。判断区划覆盖到哪一天，请看民政厅名录的截止日期。

| 资料 | 上游地址 | 本版对应时间 |
| --- | --- | --- |
| 中文名、代码及隶属关系 | 自治区民政厅[本版原表](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202607/t20260717_2929989.html) · [新版名录栏目](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/) · [变更公告](https://mzt.nmg.gov.cn/zwgk/gsga/xzqhbggg/) | 区划截至 **2026-06-30**，原表发布于 2026-07-17 15:33 |
| 蒙古文区划及驻地 | 自治区政府[蒙古文区划页](https://mgl.nmg.gov.cn//A01A01A44/A01A01A44A01/2026/6/26/46f08eb333e0efb2cb76dc2da8972d76.html) · [蒙古文门户](https://mgl.nmg.gov.cn/U_index.html) · [汉文驻地对照](https://www.nmg.gov.cn/asnmg/yxnmg/xzqh/) | 蒙古文区划页发布于 2026-06-26。各地政务资料分别注明出处 |
| 其他蒙古文用例 | [各地政府原文与选用依据](SOURCES.md) · [Wikidata](https://query.wikidata.org/) · [OpenStreetMap 区域数据](https://download.openstreetmap.fr/extracts/asia/china/) | 维基查询结果保存于 2026-12-18，地图数据同步至 2026-12-17 08:38:08 |
| ONON 个例对照 | [地图](https://map.onon.cn/home/index) · [查证记录](REFERENCES.md) | 2026-12-19 逐条检索，未批量导入 |
| 历史村居及蒙古文参考 | [固定中文归档](https://github.com/modood/Administrative-divisions-of-China/tree/c49d495b40ac73eb1a66f6eeae5f8fd10696f035) · [民政厅、地图及维基来源](VILLAGES.md) | 2023-06-30 统计快照，2026-12-19 复核。村级地图资料同步至 2026-12-19 08:42:34 |
| 旗县公开资料 | [完整来源与原文定位](data/county-review.json) · [地方政府蒙古文](source/references/local-mn.json) | 2026-12-19 查阅，逐项记录资料时点，未标明的留空 |
| 项目校订 | [逐条来源及取舍](data/full.json) · [更新记录](CHANGELOG.md) | 内部审阅表日期为 2026-10-13，蒙古文校订于 **2026-12-19** |

2026-12-19 12:58 在本地复查民政厅栏目，最新完整表仍为上述六月版。1,149 组中文名和代码均一致，自治区蒙古文区划页仍可核到 116 项摘录。**按上游公告和纠错线索人工核实后更新，无固定周期。** 计划每月 1 日北京时间 10:17 [检查上游](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/actions/workflows/monitor.yml)，只生成报告，校订稿由维护者复核后更新。

**监测范围**　[本次云端检查](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/actions/runs/50446123563)可读取维基数据和地图抽样，6 个政府网址返回 HTTP 403 或 420。这 6 个网址在本地均可访问。两条地图链接在本地连接失败。[实测记录](upstream.json)的 `verification` 分开保存结果。云端检查不完整时，请按[维护指南](CONTRIBUTING.md#上游监测与资料更新)复查。

**乡级以上蒙古文是项目选用稿，不代表官方审定。** 680 条有政府出处可查，其中 336 条能在统一历史分隔符后与政府 Unicode 原文逐字对应。6 条尚未找到可直接采用的公开蒙古文全称。查阅[来源、选择标准与例外](SOURCES.md)，或在网页展开“核对各来源原文”。

### 如何跟进更新

- **跟随稳定版**　查看[最新发布](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/latest)，或读取[发布接口](https://api.github.com/repos/TsogdelgerBalnuud/inner-mongolia-divisions/releases/latest)的 `tag_name` 和 `published_at`（UTC）。从同一版本下载[校验清单](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/latest/download/manifest.json)与数据，按 SHA-256 验证。
- **固定版本**　下载 [v3.0.0 精简 JSON](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/names.json)或[全部附件](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/tag/v3.0.0)。首页顶部的直接下载和在线查询跟随 `main`，可能先于下一次正式发布更新。
- **核对上游**　打开[上游地址与时间清单](upstream.json)或[直接读取 JSON](https://raw.githubusercontent.com/TsogdelgerBalnuud/inner-mongolia-divisions/main/upstream.json)。`manifest.json` 中的 `asOf` 是区划截止日，`published` 是民政厅发布日期，`reviewDate` 是蒙古文校订日。

## 选择数据

| 文件 | 适用场景 |
| --- | --- |
| [names.json](data/names.json) | 小程序、网站、地图和地址选择器。UTF-8 数组，每条一个选用名 |
| [names.csv](data/names.csv) | Excel、WPS 等。UTF-8 带 BOM，含主要出处、链接和选用理由 |
| [full.json](data/full.json) | 核查全部 3,591 条出处记录、不同写法、排除项和校订说明 |
| [tree.json](data/tree.json) · [code-map.json](data/code-map.json) | 级联选择和按代码直接读取 |
| [aliases.json](data/aliases.json) · [changes.json](data/changes.json) | 简称、旧名及其依据，与 v1.0.0 的字段变化 |
| [villages.json](data/villages.json) · [villages.csv](data/villages.csv) · [其他统计单位](data/statistical-other.json) | 村级历史快照，独立下载 |
| [manifest.json](data/manifest.json) | 检查数据日期、版本、数量及各文件 SHA-256 |
| [docs/index.html](docs/index.html) | 离线查阅。表格软件若把词间距显示得不一致，可在这里检查竖排效果 |

乡级以上区划代码 `code` 是字符串。中文名和蒙古文名都可能重名，关联数据请用代码。`parentCode` 指向上一级，自治区为 `null`。`prefecture` 和 `county` 仅显示上级归属。完整字段见[数据说明](data/README.md)。

## 在程序里使用

直接将 `data/names.json` 放入项目即可。需要查询函数时，也可以从 GitHub 安装指定版本，附 TypeScript 类型，无运行时依赖。

```sh
npm install https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/archive/refs/tags/v3.0.0.tar.gz
```

```js
const places = require('inner-mongolia-divisions')
places.get('150421105').mn                 // ᠱᠤᠤ ᠪᠠᠯᠭᠠᠰᠤ
places.children('150000').length           // 12
places.search('新林镇').map(r => r.county) // ['林西县', '扎赉特旗']
places.search('新林镇', '150424')[0].code  // '150424102'
places.path('150421105').map(r => r.name)  // 从自治区到绍根镇

// 仅需要历史村级资料时才加载这个模块
const villages = require('inner-mongolia-divisions/villages')
villages.asOf                              // '2023-06-30'
villages.get('152223106201').mnReference?.mn
villages.search('图牧吉镇乌雅嘎查')
```

Python 读取完整数据并追溯主要来源，无需安装依赖。

```python
import json
from pathlib import Path

doc = json.loads(Path('data/full.json').read_text(encoding='utf-8'))
places = {r['code']: r for r in doc['records']}
row = places['150923101']
print(row['mn'], row['reviewReason'])
print(row['sources'][row['sourceIndex']]['url'])
```

请勿清除蒙古文变体符或把 `U+180E` 批量替换成普通空格。

## 参与维护

发现问题可[提交 Issue](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/issues/new)。请写上区划代码、所属旗县、建议写法和可核查的出处。也可以直接修改[分盟市源数据](source/)并提交 Pull Request。[维护指南](CONTRIBUTING.md)介绍如何核对新版民政厅名录、重新生成文件和发布版本。

## 使用许可

欢迎下载、使用、改进和再发布。数据库采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)，项目代码采用 [MIT](LICENSE-MIT)。请保留来源署名，遵循[许可说明](LICENSE)。第三方材料沿用各自的条款。

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Wikidata (CC0)](https://www.wikidata.org/wiki/Wikidata:Licensing) · [Noto Sans Mongolian (OFL 1.1)](assets/OFL.txt)

## English

[Search or copy traditional Mongolian names](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/) for the autonomous region, prefectures, counties and townships of Inner Mongolia. Use `data/names.json` for apps and `data/full.json` for evidence. Join on the 6- or 9-digit string `code`. The Chinese roster is dated 30 June 2026. Mongolian spellings are editorial selections, reviewed on 19 December 2026. Corrections with local sources are welcome.

The [village archive](VILLAGES.md) is a separate historical snapshot dated 30 June 2023. 1,178 entries have a Mongolian reference. The [county comparison](data/county-review.json) preserves dated local usages separately. Never join the two datasets by truncating a statistical code.
