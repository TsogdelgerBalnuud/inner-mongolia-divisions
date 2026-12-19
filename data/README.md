# 数据索引与字段 · v2.8.0

[版本附件](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/tag/v2.8.0) · [文件校验和数量](manifest.json) · [上游地址与时间](../upstream.json) · [构建与复测](../tools/README.md)

| 要查的内容 | 从这里开始 |
| --- | --- |
| 2026-06-30 的乡级以上 1,149 条区划 | [中文与蒙古文 CSV](names.csv) · [精简 JSON](names.json) · [逐条依据](full.json) |
| 2023-06-30 的 13,905 条常规村居 | [村居 CSV](villages.csv) · [村居 JSON](villages.json) · [核对范围](../VILLAGES.md) |
| 24 个单位与荣丰六村 | [逐乡核对](town-revisit.csv) · [207 条逐村](places-revisit.csv) · [Excel 与回填](../LOCAL.md) · [结论与范围](../REVISIT.md) |
| 上轮余下的 25 个单位和 214 条记录 | [乡级汇总](town-followup.csv) · [逐村对照](places-followup.csv) · [荣丰办事处六村](../FOLLOWUP.md#rongfeng) |
| 地名与机构名、原文位置、不同年份证据 | [逐名表](village-evidence.csv) · [全部资料](county-review.json) · [政府蒙古文用例](village-bilingual.csv) |
| 解析地址、纠错、地区选择、输入法 | [工具使用指南](../TOOLKIT.md) · [JavaScript](../docs/diming.js) · [小程序组件包](diming-picker.zip) · [接入方法](../miniprogram/README.md) · [Rime 包](diming-rime.zip) · [词库明细](ime.csv) |

区划时点、统计时点、资料发布时间和查阅日分开记录。跨版本查询请保留名录、日期与字符串代码，避免把同一个九位代码当作同一地点。

## 乡级以上区划

`names.json` 是 UTF-8 数组。`full.json` 的 `source` 为全局资料说明，`records` 为同顺序的完整记录。`names.csv` 带 UTF-8 BOM，第一行为字段名。CSV 空值表示未提供或不适用。

| 精简字段 | 类型与含义 |
| --- | --- |
| code | 字符串。前三级 6 位，乡级 9 位。同一快照内唯一 |
| name / mn | 中文全称与传统蒙古文选用全称，保留 U+180E 和蒙古文变体符 |
| parentCode | 上级代码，自治区为 null |
| level / type | 层级与建制类型，例如乡级、苏木 |
| prefecture / county | 上级盟市与旗县市区。无对应上级时为空字符串 |
| status | 名录及门户、政务用例、整理选用、人工确认。详见[来源与依据](../SOURCES.md) |

CSV 另含 `basis`、`sourceKind`、`sourceUrl`、`reviewReason`。后两类来源字段取自主要依据，内部材料没有网址。

完整记录的 `sources` 列出来源类别 `kind`、名称摘录 `mn`、标题或来源单位 `title`、链接 `url`、说明 `note`、编码来源 `encoding`。若 `excluded` 为 true，该项只供查错。旧字库摘录已转成 Unicode。`basis` 为查到的材料类别，`reviewReason` 解释最后选用了哪种形式。`edited` 反映选用稿与主要依据归一化后的差异。

三个索引都从 0 开始，指向本条的 `sources`。`sourceIndex` 是主要依据，`governmentIndex` 是政府对照项，`governmentMatchIndex` 是与选用稿能逐字匹配的政府 Unicode 出处。后两者可以为 null。判断是否有对应内容时请显式区分 0 和 null。

可选字段有 `background`（沿革及背景链接）、`confirmedOn`（人工确认日期）、`mnCyrillic`（自治区全称的西里尔蒙古文对照）。`manifest.json` 的 SHA-256 按原始字节计算。`schemaVersion` 用于识别数据结构，`version` 对应发布标签去掉前缀 v。

[维护方法](../CONTRIBUTING.md) · [署名及许可](../LICENSE)

## 同名核对

[homonyms.json](homonyms.json) 的 `name`、`mn` 分别按中文、蒙古文选用全称逐字符分组，列出重名的 `codes`。其中 `sameParent` 表示至少两条同属一个上级，`differentSpelling` 表示忽略间隔与变体选择符后仍存在蒙古文字母差异。同名地点须靠区划代码区分。

## 核对提示和日期

[review.json](review.json) 只列出带核对提示的记录。完整记录的 `reviewFlags` 可有多项。政府出处异写、同名异写、主要依据为内部审阅或仅一项维基数据仅表示值得复查。缺公开全称表示排除不适用的对象后没有公开链接。尚无政府逐字匹配与完全没有公开材料应分别统计。

有日期的出处分别用 `published` 表示材料标注的发布日期，`checkedOn` 表示项目实际查阅日。未记录的时间保持缺省。更多实例见[同名异写](../HOMONYMS.md)与[查证入口](../REFERENCES.md)。

## 程序接入与比较版本

- [tree.json](tree.json) 从含自治区的单元素数组开始。每个节点含全部精简字段和 `children`。乡级节点的子数组为空。
- [code-map.json](code-map.json) 用字符串代码做键，值等同精简记录。
- [aliases.json](aliases.json) 收录有据的简称及历史名称，字段为 `code`、`name`（别名）、`type`、`url`、`note`、`checkedOn` 和可选的 `published`。完整记录的 `aliases` 仅在有资料时出现。精确输入别名可检索现名，历史范围需另查。
- [changes.json](changes.json) 按代码对照[首版基准](../source/history/v1.0.0.json)。`baseCommit` 对应 v1.0.0 的提交，`version` 对应当前数据。每个变动单元含 `action`（added、removed 或 modified）。`fields` 按字段记录 before 和 after，仅比较中蒙名、上级、层级、类型、选用状态、依据类别和出处条数。其余说明及链接变化请查 Git 记录。同码的改动可能只是校字，增删也不直接认定为建制变更。

## 村级历史快照

[村级资料说明](../VILLAGES.md)记录统计年份、引用范围与提取流程。以下三份文件只适用于 2023-06-30 的中文基表。不要把 12 位统计代码截成 9 位民政代码。

| 文件 | 内容 |
| --- | --- |
| [villages.json](villages.json) | 13,905 条常规村居，含代码、名称、历史所属和对照状态。1,172 条有蒙古文参考，561 条含通名、604 条仅有专名，6 条分场名和 1 条社区名另标 |
| [villages.csv](villages.csv) | 同一批记录。UTF-8 BOM，`mnReference` 展平为参考名，`form` 标明参考范围。来源、修订号、日期另列 |
| [statistical-other.json](statistical-other.json) | 687 个类似单位和虚拟统计记录，单独提供 |

`code` 为 12 位字符串。表格软件导入时请将代码列设为文本。`kind` 为统计类别，`prefecture`、`county`、`town` 为历史分组。`townCandidateCode` 可以为空，非空只表示在乡级以上快照找到同一辖区的唯一同名乡镇。`townMatch` 的“同名异码”同样不表示村居已经转隶。

`mnReference` 为 null 表示未收录可信对照。有对照时 `mn` 为参考写法，`form` 为“专名参考”“含通名”“分场名参考”或“社区名参考”，`zh` 是对照的中文名，地方政府蒙古文用例按底表地名对应。`url`、`kind`、`field` 表示原链接、来源、取值字段。开放资料附对象及上级修订版、上级链接与对象时间。政府资料附发文日期、查阅日期与转写说明。CSV 的 `sourceDate` 对应资料页日期或整个对象修订时间。两种对照都不作为官方审定名。

## 历年区划和蒙古文间隔

[history.csv](history.csv) 共 10,284 个时点记录，rawCode 保留原码，code 供比较。详见[名录时点与处理方法](../HISTORY.md)。[history.json](history.json) 提供逐年名称、变更公告摘要和上游摘要值。请区分 [changes.json](changes.json) 的项目校订。另有[离线间隔检查](../docs/spacing.html)。

## 本轮 24 个单位

[逐名核查表](trace-112.csv)及[结构化记录](trace-112.json)固定 v2.7.0 尚无蒙古文的 112 个代码。6 条已补，106 条待补。[逐项依据](../TRACE28.md)列出 24 个单位的整表范围与复查结果。

- `items` 保留 2023 年原称、地名、机构名、蒙古文参考和核对记录。`sources` 以资料网址为键，含标题或定位、发布日期和资料时点。CSV 多项网址与日期按顺序用 ` | ` 分隔。
- `villages.json` 仅本批有 `trace28`。其中 `queries` 和 `urls` 是检索词与资料地址，`note` 说明取舍。`mapQuery`、`mapNote`、`mapMn` 只记录本次 ONON 查询及另存的分场标注。此前的 `mapReview` 和 `mapSearches` 原样保留。
- `town-revisit.json` 的 `review28` 标识版本，`countySources28` 列同旗县本轮补证编号，`support28` 列其他参考与日期。材料可能涉及同一旗县的其他乡镇，使用前须核对原文位置。


v2.7.0 的 review27 标记与 review26 为同一组代码。countySources27 是新增县级资料编号，mnList 单独记录政府蒙古文列名。mapReview 保存地图取舍，mapSearches 可含多次查询和试查用语，详情见 [onon-revisit.csv](onon-revisit.csv)。两者均独立于 mnReference，详见[本轮逐乡复查](../RECHECK27.md)。

[town-revisit.json](town-revisit.json) 固定 `review26` 标记的 24 个单位。字段沿用上轮，另有可选的原文乡名数组 `sourceTowns` 和原附件 `attachment`。同一表段的多种写法只用于核对该段数量。荣丰另存 `ononRevisit`。网页日期、附件年度和本次查阅日分开看。[town-revisit.csv](town-revisit.csv) 为摘要，[places-revisit.csv](places-revisit.csv) 含 207 个代码、101 条蒙古文参考和单列的 ONON 记录。旧批次沿用原代码范围，证据随版本更新。

## 25 个乡级单位后续核对

v2.5.0 沿用 v2.4.0 尚无同乡同名记录的 25 个统计乡级代码，范围固定。详见[复查说明](../FOLLOWUP.md)。其中 1 个单位找到历史同乡同名用例，24 个仍缺严格对应。发布于近年的网页也可能转载旧名单，需一起查看资料时点。

- [town-followup.csv](town-followup.csv) · [town-followup.json](town-followup.json) 每个单位一行或一个对象。JSON 的 `fullList` 和可选 `otherLists` 保留原文自身范围内的列举。`recentGovCodes` 单列通过近期政府网页筛选的代码。
- [places-followup.csv](places-followup.csv) 每个 2023 年统计代码一行，共 214 行，104 条有蒙古文参考。严格对应、同乡候选、乡名异写候选、另署乡名分列，编号可回查[逐名表](village-evidence.csv)的来源编号和序号。河湖长责任范围、ONON 地图写法与采用的蒙古文参考分别记录。候选、责任范围和地图标签都不能单独证明现行隶属关系。

## 旗县核对与机构原称

| 文件 | 使用方式 |
| --- | --- |
| [county-review.csv](county-review.csv) | 103 行，含每个旗县的资料覆盖范围、统计底数、去重后同乡同名数、代表来源、整表类型、复查入口和未命中的乡级统计单位 |
| [county-review.json](county-review.json) | 各旗县的全部来源，包括只报数量、历史和未找到名单的检索记录 |
| [village-evidence.csv](village-evidence.csv) | 逐条原称、地名、机构、对照状态、原文位置、日期和网址。一次列名一行，同一村可能重复出现 |
| [town-review.csv](town-review.csv) | 2023 年有嘎查村记录的 816 个乡级统计单位。分列同乡同名、有蒙古文参考、有机构原称用例的记录数。单列统计分组的 8 行未做旗县匹配，相关单元格为空 |
| [town-recheck.csv](town-recheck.csv) · [JSON](town-recheck.json) | v2.3.0 余下 57 个单位。近年政府网页单列，原表范围与历史时点见 [说明](../VILLAGES.md#towns) |
| [town-places.csv](town-places.csv) | 对应 440 个村级代码各一行。示例状态、机构原称、蒙古文及 ONON 取舍分开 |
| [ime.csv](ime.csv) · [Rime 安装包](diming-rime.zip) | 15,053 条地名记录及按键、出处。其中 1,697 条有蒙古文输出，包括 548 条含通名的村居。另 13 条因异写、转写或对应关系待核，暂不输出。见[地名工具](../TOOLKIT.md) |
| [town-audit.csv](town-audit.csv) · [JSON](town-audit.json) | v2.2.0 中缺少同乡同名记录的 280 个乡级单位。复查原文与整表原文可以不同，整表原乡名和完整列名见 `fullList.sourceTown` 与 `fullList.names`。缺少此对象表示未核实完整列举 |
| [village-bilingual.csv](village-bilingual.csv) | 622 条有政府蒙古文出处的地名。按“对照方式”筛选原文蒙汉对照、同一报道两版、不同政府资料对照或仅与统计底表对照。中文资料优先列同篇，其余按发布日期和资料时点选一份，全部证据见逐名表 |

`audit` 记录本轮逐县复查，`listType` 标明整表依据。历史整表按文件所属年代或适用期划分，二手整理与未标时点的政府原文另列。`townCount` 和 `missingTowns` 仅涉及 2023 年辖有嘎查村类记录的统计乡级单位，后者列出尚无同乡同名用例的单位。没有乡镇缺口也不能推断每个村都已核到。

`townAudits` 按县列出上述 280 项。进度表前 11 列仍为原字段，其后附复查和整表证据，未纳入这批复查的行留空。“同乡通名待核”只提示原文“嘎查”与底表“嘎查村”或“嘎查社区”的唯一同乡候选，不算精确对应。机构原称累计列出 206 次，其中 185 次同乡同名。

村级 JSON 保留原字段。地名检索使用 `placeName`，从机构名拆出时查看 `nameMethod`。`committeeName` 仅保留底表明确写出的机构称谓，包括简称。`observedCommittees` 是能对应的其他公开资料原称和日期，不选定唯一现名。CSV 将多项用 `|` 分隔，完整出处见逐名表。`zhEvidence` 是同乡同名的资料索引，`zhCandidates` 是仅县内同名或同乡简称待核的索引，格式为 `来源编号:从 1 开始的序号`，对应 `docs[].id` 和 `docs[].names[序号 - 1]`。不在底表的名称只列在核对资料中，不编造统计代码。

每县 `scope` 取所查资料中覆盖范围最广的一类，不能用来判断是否最新。`baseCount` 与 `matchedCount` 只计嘎查、其他村委会两个历史统计类别。每份资料 `published` 为网页标注发布日期，`asOf` 为资料时点或文件落款，详见 `note`，精度可到年、月或日。`checkedOn` 为项目查阅日。未见日期用 null，CSV 留空。`count` 表示原文数量，取值口径见该条说明。`clueOnly` 为真时，即使名称一致也不作命中。每次列名的 `matchedCode` 为同乡同名历史代码，`candidateCode` 仅提供县内同名或同乡简称线索，二者互斥。

蒙古文参考中的 `attested` 保留带格尾的词组或农场与分场原名用于回查。`mapReview` 单列 ONON 搜索结果，包括未采用原因。地图候选与机构名称均独立于 `mnReference`。参见[来源、比较规则和例外](../VILLAGES.md)。
