# 嘎查、村、社区 · 历史底表与地方公开资料核对

**历史统计底表截至 2023-06-30。** [中文基表](source/villages-2023.csv)收录内蒙古 12 个盟市的 14,592 条历史统计记录。常规村居 13,905 条，另有 596 条类似单位、91 条虚拟记录。村级统计范围和乡级以上民政名录各有时点与编码体系。查找今天的名称、归属或辖区边界时，还需核实当地最新公告。

[在线查询](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html) · [v2.0.0 对照记录](source/references/village-mn.json) · [开放数据暂缓采用的 98 项](source/references/village-skipped.json) · [社区来源筛查摘要](source/references/village-summary.json) · [字段](data/README.md)

## 2026-12-19 逐旗县核对

[按旗县查看资料](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/review.html) · [每县一行](data/county-review.csv) · [逐名对照表](data/village-evidence.csv) · [完整来源及核对结果](data/county-review.json)

当前有两种时间口径。2023 年统计底表用来识别历史记录。地方名单、公告与报道按各自的资料日期使用。[国家统计局答复](https://www.stats.gov.cn/hd/lyzx/zxgk/202509/t20250903_1960996.html)说明自 2024 年 10 月起不再公开具体统计用区划代码。本次未找到同时具有全区逐村名称、统一时点和上级归属的更新官方全表。不能用项目查阅日或附件上传日标记全区现状。

对 103 个旗县市区，记录 475 组县级资料，按主链接去重 186 个网址。来源中有 5 份整县名单、97 个旗县只有局部名单，白云鄂博矿区查到街道资料，未查到行政村名单。局部名单包括部分仅有社区的市辖区或县级市。缺名单不能推定为零村。一个自治区公告涉及多个旗县时，每个旗县单列一组。检索摘要和未核到原公告的转载只作线索。

| 整县名单原页 | 原页列名 | 这份名单同乡同名 | 资料时间和局限 |
| --- | ---: | ---: | --- |
| [乌海市海南区](https://hainanqu.gov.cn/bfhn/yxhn/xzqh/) | 8 | 6 | 截至 2025-12。两村在底表中属于另一镇 |
| [赤峰市元宝山区](https://www.ybs.gov.cn/zjybs/xzqh/) | 66 | 66 | 统计年未标明，只取行政村 |
| [准格尔旗](https://zge.gov.cn/wxzge/jyzge/xzqh/index_45338_16701.html) | 158 | 147 | 未标时点，11 个名称未直接对应 |
| [乌审旗](https://wsq.gov.cn/zwgk/zc/bmwj/zrzyj/202109/t20210922_1752415.html) | 61 | 0 | 2021-08-10 历史分级表，未逐村标注乡镇。另查[旗情概况](https://wsq.gov.cn/qqgk/)的总量，无法据此判断更名 |
| [西乌珠穆沁旗](https://www.xwq.gov.cn/xwzmqq/xwfy/qxgk/qhrk/index.html) | 93 | 64 | 页面人口统计有年份，嘎查名单未单独标明时点 |

表中“同乡同名”只针对该行原页。网页县级汇总同时计算其他来源，并按统计代码去重。全区 2,539 次列名中，1,744 次同乡同名，392 次仅县内同名，6 次重名待分辨，317 次未对应，80 次仅为线索。去重后有 1,621 条嘎查、村委会类历史记录和 46 条居委会类记录找到同乡同名的公开用例。在 2026 年标注发布日期的资料中，能这样对应 747 条嘎查、村委会类记录。一次出现只说明特定资料使用了该名称。没有以列名次数、公告发布日期或乡级以上区划表推定村级存续。

### 怎样判读差异

- [曙光村对照](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/review.html#code=150303&record=150303104240)和赛汗乌素村在 2023 底表列于巴音陶亥镇。海南区[行政区划](https://hainanqu.gov.cn/bfhn/yxhn/xzqh/)、[区情简介](https://hainanqu.gov.cn/bfhn/yxhn/qqjj/)、[2025 年曙光村报道](https://www.hainanqu.gov.cn/c/2025-03-21/92210.shtml)及[2026 年赛汗乌素村报道](https://www.hainanqu.gov.cn/c/2026-06-12/196257.shtml)使用拉僧庙镇。原代码不迁移，具体建制调整生效日待查。
- 准格尔旗原页写“达坝席利嘎查”，底表写“达坝席利嘎查村”。镶黄旗[2026 年调研报道](https://www.nmxhq.gov.cn/nmxhq/zwgk/xxgk/zfxxgkml/zfhy/qthy/2026033011032682520/index.html)写“呼尔敦高勒嘎查”，[第七届全国文明村镇名单](https://www.wenming.cn/wmsjk/20250523/a903e8c8c5e048b0b3d1a71bf6f99595/c.html)写“呼日敦高勒嘎查”。遇到不同用字、方位或通名，保留异写。
- 整县资料不足时，次选苏木乡镇政府名录、地价表、集体建设用地公示、行政许可、项目清单、[示范村复核公示](https://sfj.chifeng.gov.cn/zxdt/202607/t20260720_2794382.html)、党政网站报道等。各自仅能证明原文覆盖的范围。地价区片、学区、社区、自然村或村集体经济组织不能替代行政村建制资料。

### 地名和村居委员会名称

以[关东车村](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#code=150425104208)为例，底表原载“关东车村委会”，[全国文明村镇名单](https://www.wenming.cn/wmsjk/20250523/a903e8c8c5e048b0b3d1a71bf6f99595/c.html)列“关东车村”，[自治区 2026-12-09 公示](https://www.nmgshgzb.gov.cn/shgzb/xwdt_gzdt/6b1889d7f14cb1a04a5b8364.shtml)写“关东车村村民委员会”。这三种用途分别保留。公开资料列出的 90 条[机构原称](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/review.html#committee)中，84 条可按同乡同名关联，47 条与底表原称字符串不同，其中包括简称差异。另 6 条保留在来源表。

- `name` 保留底表原文。`committeeName` 仅在原文明确出现委员会名称或简称时填写，共 10,440 条。只有嘎查、村或社区地名时留空。当地公告原称在 `observedCommittees` 中逐条附出处，原文中位于前面的盟市、旗县、乡镇另列，详见原文定位。
- `placeName` 为地名或按规则拆出的检索名，`nameMethod` 标记取法。保留 3,462 条底表地名，另从委员会名称中提取 10,440 条，从社区筹备处名称提取 2 条。“机械生产队”留空。去掉机构后缀后保留已有的“嘎查”“村”“社区”，普通村委会名只补足一次“村”字。未将底表本来写作“嘎查村”“嘎查社区”的地名截短。拆分结果还需按地名公告复核。
- 比对时，必须在同一旗县、同一乡镇、同一地名下唯一对应，仅对“街道办事处”与“街道”归一。2023 单列开发区等统计分组不自动移入相邻旗县。乡镇缺失或不符时，唯一县内同名只作候选。蒙古文均用于核对地名，不自动添加委员会的蒙古文后缀。

## 新增地方政府蒙古文证据

截至本次核对，常规村居 **680 条**有蒙古文参考，含通名 158 条、仅专名 522 条。按历史分类为嘎查 477 条、其他村委会 202 条、居委会 1 条。其余 13,225 条留空。

在下述原有 551 条之外，[地方政府蒙古文用例](source/references/local-mn.json)新收 129 条，来自 112 个页面，页面标注日期介于 2021-04-30 和 2026-12-17，查阅日为 2026-12-19。按报道中的旗县、苏木乡镇、地名专名和通名与统计底表对应。中文对照由项目整理。相邻旗县政府转载的跨县名单以正文所列地区为准。政府使用过某种写法，无法单凭报道确认蒙古文已经审定。

其中 71 条为 Unicode，58 条由旧字形按[固定版 Mongol Library](https://github.com/suragch/mongol-library/blob/206193c5c45bfee417086e4e3ad1dd9562218956/mongol-library/src/main/java/net/studymongolian/mongollibrary/MongolCode.java#L138)转写，可能有字母歧义。112 条有独立通名，17 条只取专名并将带属格的原词组保存在 `attested`。4 条在 `original` 保留统一间隔前的写法，显示时统一使用 U+180E 并去掉紧邻的多余空格，保留变体选择符。[另 6 条](source/references/local-mn-pending.json)因近名、音形疑问或异写暂缓采用。

[ONON 地图检索记录](source/references/onon-checks.json)单独列出 57 个查询词，含首条结果的取舍及查阅日，详见[复查说明](REFERENCES.md)。未见单条更新时间，保留为空。未将地图候选计入 680 条。


## 上游、时间与验证

- **中文来源**　[modood/Administrative-divisions-of-China 的固定版本](https://github.com/modood/Administrative-divisions-of-China/tree/c49d495b40ac73eb1a66f6eeae5f8fd10696f035)标注，国家统计局 2023 年统计用区划代码和城乡划分代码截至 2023-06-30，发布于 2023-09-11。按其[仓库许可 WTFPL v2](https://github.com/modood/Administrative-divisions-of-China/blob/c49d495b40ac73eb1a66f6eeae5f8fd10696f035/LICENSE)使用该镜像的整理成果。原始资料权利仍归各自来源。本项目只取内蒙古记录。
- **取数时间**　北京时间 2026-12-19 从固定提交读取 [cities.csv](https://raw.githubusercontent.com/modood/Administrative-divisions-of-China/c49d495b40ac73eb1a66f6eeae5f8fd10696f035/dist/cities.csv)、[areas.csv](https://raw.githubusercontent.com/modood/Administrative-divisions-of-China/c49d495b40ac73eb1a66f6eeae5f8fd10696f035/dist/areas.csv)、[streets.csv](https://raw.githubusercontent.com/modood/Administrative-divisions-of-China/c49d495b40ac73eb1a66f6eeae5f8fd10696f035/dist/streets.csv) 和 [villages.csv](https://raw.githubusercontent.com/modood/Administrative-divisions-of-China/c49d495b40ac73eb1a66f6eeae5f8fd10696f035/dist/villages.csv)。用字符串代码依次核实盟市、旗县级、乡级的统计归属和层级关系。按 12 位代码可回查每条原始中文名。各文件 SHA-256 保存在[提取脚本](tools/villages.py)。
- **第二份归档**　同日与 [adyliu/china_area](https://github.com/adyliu/china_area/tree/eea7df71f46367de0bb8031d76a00b778c704cd6)对照。该项目说明所用资料时点为 2023-06-30，文件名中的 2024 不代表快照年份。两份归档的内蒙古村级代码和中文名称逐条一致。乡级统计单位中，磴口县 `150822400` 至 `150822405` 的名称在第二份归档末尾多出“管理区”，本表保留主来源原文。两份归档都指向同一上游。第二份只作核查，未导入其数据。
- **更新限制**　[国家统计局 2025-08-25 答复](https://www.stats.gov.cn/hd/lyzx/zxgk/202509/t20250903_1960996.html)说明自 2024 年 10 月起不再公开具体相关代码。[中央社会工作部 2025 年刊文](https://www.zyshgzb.gov.cn/n1/2025/0210/c460021-40415914.html)给出另一时点的嘎查村和城市社区总量，不能据此逐条更新历史名录。后续核实某地更名、撤并或转隶时，请记录原代码、公告链接、日期和新旧对应，保留这份历史基表。

## 分类口径

根据[国家统计局编制规则](https://www.stats.gov.cn/sj/tjbz/gjtjbz/202302/t20230213_1902741.html)读代码第 10 至 12 位。筛选常规村居时调用 `villages.is_standard(row)`。名称后缀并不总能识别统计类别。

| 末三位 | 项目分类 kind | 条数 | 常规村居 |
| --- | --- | ---: | --- |
| 001–199 | 居委会 | 2,793 | 是 |
| 200–399 中名称含“嘎查” | 嘎查 | 3,070 | 是 |
| 200–399 其余 | 村委会 | 8,042 | 是 |
| 400–499，除 498 | 类似居委会 | 106 | 否 |
| 500–599，除 598 | 类似村委会 | 490 | 否 |
| 498 | 虚拟社区 | 67 | 否 |
| 598 | 虚拟生活区 | 24 | 否 |

国家统计口径下 200–399 段共有 11,112 条，项目按名称把其中的嘎查单列，方便检索。本版没有特殊代码 398（乡直管村民小组）。虚拟记录仅为统计占位。不要把类似单位或虚拟记录当作行政村、实体居民点或行政区划。

| 盟市 | 居委会 | 村委会（嘎查另列） | 嘎查 | 常规合计 | 类似 | 虚拟 | 全部 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 呼和浩特市 | 416 | 954 | 0 | 1,370 | 13 | 13 | 1,396 |
| 包头市 | 293 | 480 | 47 | 820 | 30 | 5 | 855 |
| 乌海市 | 69 | 13 | 0 | 82 | 3 | 2 | 87 |
| 赤峰市 | 340 | 1,721 | 315 | 2,376 | 61 | 20 | 2,457 |
| 通辽市 | 227 | 1,146 | 957 | 2,330 | 229 | 9 | 2,568 |
| 鄂尔多斯市 | 264 | 566 | 170 | 1,000 | 0 | 11 | 1,011 |
| 呼伦贝尔市 | 374 | 616 | 179 | 1,169 | 98 | 6 | 1,273 |
| 巴彦淖尔市 | 143 | 596 | 136 | 875 | 81 | 0 | 956 |
| 乌兰察布市 | 234 | 1,207 | 70 | 1,511 | 2 | 4 | 1,517 |
| 兴安盟 | 220 | 447 | 424 | 1,091 | 20 | 9 | 1,120 |
| 锡林郭勒盟 | 151 | 291 | 577 | 1,019 | 59 | 10 | 1,088 |
| 阿拉善盟 | 62 | 5 | 195 | 262 | 0 | 2 | 264 |
| **全区** | **2,793** | **8,042** | **3,070** | **13,905** | **596** | **91** | **14,592** |

## 怎样与乡级名录对照

基表为 UTF-8 CSV。字段 `code` 是 12 位统计用区划代码字符串，`name`、`town`、`county`、`prefecture` 分别保留当时村级、乡级、县级、盟市的统计名称。代码前 9 位属于 2023 年的统计体系。基表包括 108 个县级统计分组和 1,225 个乡级统计分组，含开发区、农场等。

将本表同 2026-06-30 民政名录对照时，**直接用代码前 9 位连接会让 2,686 条记录碰到同码异名的上级**，涉及 205 个乡级代码。例如 `150502108200` 敖力布皋村委会在历史表中属敖力布皋镇，民政名录中 `150502108` 对应清河镇，敖力布皋镇对应 `150502114`。

脚本仅在盟市名、旗县代码、旗县名与乡级名称均相同且只有一个候选时填入 `townCandidateCode`。仅比较时将末尾“街道办事处”归为“街道”。`townMatch` 描述统计乡与民政乡的匹配情况。**候选关联不能证明村级单位在 2026 年仍存续或归属不变。**

| townMatch | 统计乡级分组 | 常规村居 | 含类似及虚拟 |
| --- | ---: | ---: | ---: |
| 同名同码 | 494 | 6,729 | 6,802 |
| 同名异码 | 511 | 6,542 | 6,599 |
| 未匹配 | 220 | 634 | 1,191 |

## 复查及重建

在仓库根目录用 Python 3.10 以上版本运行，无第三方依赖。第一条命令离线读取基表、按当前乡级名录计算候选并打印数量。第二条从固定上游下载，验证四份原始文件和提取结果的 SHA-256 后重建相同基表。已有四份原文件时，可将 `--download` 换为 `--extract 目录`。

```sh
python3 tools/villages.py
python3 tools/villages.py --download
```

可选的第二份归档核查使用[固定 CSV 压缩包](https://raw.githubusercontent.com/adyliu/china_area/eea7df71f46367de0bb8031d76a00b778c704cd6/area_code_2024.csv.gz)。将其保存在仓库外，执行 `python3 tools/villages.py --crosscheck /path/to/area_code_2024.csv.gz`，只比对内蒙古村级代码和名称。下载的全国数据无需提交。

## v2.0.0 原有 551 条村级蒙古文参考如何复查

村级中文基表按 2023-06-30 统计体系保留，蒙古文参考资料于 2026-12-19 核对。两者结合只说明名称和历史归属可对照。上游未写出通名的记录仅供查找专名，项目没有自动补写村、嘎查或社区，也没有从汉语读音生成蒙古文。蒙古文有来源仍可能有错字、音译异写或年代差异。

| 来源 | 保留 | 依据信息 |
| --- | ---: | --- |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | 547 | © OpenStreetMap contributors，ODbL 1.0。按 [OSM France 内蒙古 PBF](https://download.openstreetmap.fr/extracts/asia/china/inner_mongolia.osm.pbf) 的村级节点读取 `name:mn-Mong` 5 项和 `name:mn` 542 项。保留书写、代码、来源与修订信息，未提取坐标、边界或用户信息。 |
| [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing) | 3 | CC0 结构化数据。 [Q14225960](https://www.wikidata.org/wiki/Q14225960) 的 P1448、[Q14249067](https://www.wikidata.org/wiki/Q14249067) 与 [Q14249108](https://www.wikidata.org/wiki/Q14249108) 的蒙古文标签。 |
| [内蒙古自治区民政厅《兴安盟地名》](https://mgl.nmg.gov.cn/mzt/1B364/1B3643/2026/12/2/aeed840049194339bdf71ccf6c4019b8.html) | 1 | 网页标注 2026-11-24。乌雅嘎查的括注乡镇与前一行“图牧吉镇”的旧字形相同，对应扎赉特旗。项目按 2023 年“乌雅嘎查委会”归入 `152223106201`，统计代码来自中文基表。仅截取乌雅嘎查对应的专名与通名，按[固定版本 MongolCode](https://github.com/suragch/mongol-library/blob/206193c5c45bfee417086e4e3ad1dd9562218956/mongol-library/src/main/java/net/studymongolian/mongollibrary/MongolCode.java#L138) 转成 Unicode 后反向转换，所得旧编码逐字一致。旧字形可能一形多字，字母仍待复核。 |

共 551 项，含通名 46 项，其余 505 项列作专名参考。按中文名分别为 408 个嘎查、142 个村、1 个社区，涉及 5 个盟市的 14 个旗县级统计分组、81 个乡级统计分组。样本集中于赤峰市、通辽市和锡林郭勒盟。其他记录留空。乌雅嘎查所属的图牧吉镇在历史统计代码中为 `152223106`，在 2026 年民政名录为 `152223107`，请勿直接截断代码关联。

### 可重复的筛查条件

1. 用 12 位统计代码定位中文记录。村名须逐字相同，或只存在村委会、村民委员会、居委会、居民委员会等机构后缀差异。“嘎查村”允许对照“嘎查”。不使用同音字、相似度或地理距离猜测。
2. OSM 要求 `place=village`、`division_code` 和 `name:zh`。另找带有相同前 9 位乡级代码的独立对象，中文名必须唯一并与历史乡名相同。如果村节点另有 `is_in:town`，也要一致。Wikidata 从 [SPARQL](https://query.wikidata.org/) 的 P442 检索，按实体修订复核中文标签、蒙古文、P131 和上级 P442，排除带结束时间的代码。每条社区资料保存原条目和乡级条目的 URL 及修订号。时间 `modifiedAt` 属于整个条目，未必是蒙古文最后一次改写时间。
3. 要求文字仅含传统蒙古文字母、允许的变体选择符和单个分隔符。保留字母与选择符。19 项把 U+202F 转为 U+180E 并另存 `original`。末词明确写出对应通名才归“含通名”。同码多项、通名冲突、缺上级、文字混杂、同一镇不同名称疑似错贴、连写重字等情况留待复查。
4. 本次 OSM 644 条、Wikidata 4 条初筛对象中，45 条未通过自动核验。另有 53 条标签或拼写存疑，详见提取脚本的 `REVIEW_HOLD` 与排除记录的 `source.reviewNote`。同一来源中的英文转写只是发现冲突的提示。被排除不表示原文一定有误。民政厅单条另作人工核查，不进入社区来源筛查计数。

### 复查上游与更新时间

[同步状态](https://download.openstreetmap.fr/extracts/asia/china/inner_mongolia.state.txt)与 PBF 文件头均为 2026-12-19 08:42:34 北京时间，序列号 `7421153`。文件于当日 12:33:59 获取，[原始 MD5](https://download.openstreetmap.fr/extracts/asia/china/inner_mongolia.osm.pbf.md5) 一致。Wikidata 查询结果于当日 12:32:45 获取，12:35 前后核对上级实体。这些接口会滚动更新，可用摘要判断是否同批内容，也可按记录中的版本号查看历史。

| 文件 | SHA-256 |
| --- | --- |
| OSM 内蒙古 PBF | `d50dade1f9d541c7d1fcd203fbbb1ad8a16d06f6eada451cd421f1fcd5505a21` |
| Wikidata 查询 JSON | `e015930252aa1efafc5931c121806df65f5c451110e47478043adfa188977ecd` |
| 民政厅《兴安盟地名》HTML | `08fbdfa9be9458a92a9af06bf311d29fefa81e159abde7b5731e0ea37bbde939` |

以下操作仅供更新社区来源，日常读取数据无需安装 osmium。用 Python 3.10+ 的独立环境执行，`--download` 必须指向新的目录。第一条提取命令获取滚动数据并保存本次查询结果、实体文件和摘要。第二条可以用刚才的原件离线重跑。原始 PBF 含地图资料，请勿把整个工作目录提交到仓库。

```sh
python3 -m pip install osmium==4.4.0
python3 tools/village_mn.py --zh source/villages-2023.csv --download /tmp/village-input --out /tmp/village-review
python3 tools/village_mn.py --zh source/villages-2023.csv --osm /tmp/village-input/osm.pbf --wd /tmp/village-input --out /tmp/village-repeat
```

生成的 `matches.json` 为候选，`skipped.json` 为排除依据，`summary.json` 为计数和摘要。请比较前后版本，逐项核准新增、删除、上级变化及异写后再更新发布文件。脚本不会改动现有发布版本或自动采纳新词。
