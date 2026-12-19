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
