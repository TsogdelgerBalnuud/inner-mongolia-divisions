# 数据字段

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
| [villages.json](villages.json) | 13,905 条常规村居，含代码、名称、历史所属、对照状态和可空的蒙古文参考对象 |
| [villages.csv](villages.csv) | 同一批记录。UTF-8 BOM，`mnReference` 展平为参考名，`form` 区分专名和含通名。来源、修订号、日期另列 |
| [statistical-other.json](statistical-other.json) | 687 个类似单位和虚拟统计记录，单独提供 |

`code` 为 12 位字符串。表格软件导入时请将代码列设为文本。`kind` 为统计类别，`prefecture`、`county`、`town` 为历史分组。`townCandidateCode` 可以为空，非空只表示在乡级以上快照找到同一辖区的唯一同名乡镇。`townMatch` 的“同名异码”同样不表示村居已经转隶。

`mnReference` 为 null 表示未收录可信对照。有对照时 `mn` 为参考写法，`form` 为“专名参考”或“含通名”，`zh` 是对照出处中的中文名。`url`、`kind`、`field` 表示原链接、来源、取值字段。开放资料附对象及上级修订版、上级链接与对象时间。政府资料附发文日期、查阅日期与转写说明。CSV 的 `sourceDate` 对应资料页日期或整个对象修订时间。两种对照都不作为官方审定名。
