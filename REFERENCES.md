# 蒙汉地名查证入口

本页记录 2026-12-19 核查过的来源和检索方法。入口只用于找资料。乡级以上按代码查看 [full.json](data/full.json) 的 `sources` 和 `reviewReason`。查村居请看[逐名中文证据](data/village-evidence.csv)和[政府用例蒙汉对照](data/village-bilingual.csv)。引用政府材料时保留标题、发布日期、原文和行政归属。

| 需要确认的内容 | 从哪里查 | 使用边界 |
| --- | --- | --- |
| 中文全称、代码及建制 | 自治区民政厅[乡级以上名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/)和[变更公告](https://mzt.nmg.gov.cn/zwgk/gsga/xzqhbggg/) | 记录名录截止日和变更生效日。同码也要对照名称 |
| 标准地名、曾用名、沿革 | [国家地名信息库](https://dmfw.mca.gov.cn/search.html) · [民政部公告](https://app.www.gov.cn/govdata/gov/202212/25/495555/article.html) · [通辽市民政局指引](https://mzj.tongliao.gov.cn/jlhd/wszx/202604/tGovMsgBox_9491.html?id=9491) | 查实体类型和隶属，记录可复核页面。不能从汉字自动推断蒙古文 |
| 传统蒙古文地名 | [自治区蒙古文门户](https://mgl.nmg.gov.cn/U_index.html) · [区划原文](https://mgl.nmg.gov.cn//A01A01A44/A01A01A44A01/2026/6/26/46f08eb333e0efb2cb76dc2da8972d76.html) · [自治区民政厅地名资料](https://mgl.nmg.gov.cn/mzt/1B364/1B3643/2025/3/26/82833ff42b0d05bf3d9b8e52e6912d72.html) | 再查属地政府门户、正文和驻地括注，区分发文单位、道路和行政全称 |
| 专名、跨文字检索 | [ONON 地图](https://map.onon.cn/home/index) · [帮助](https://help.onon.cn/map) · [开发方说明](https://www.onon.cn/cn/) | 有公开标注和模糊搜索。按中文名称搜索后人工核对所属旗县和通名，记录关键词。未见可直接采用的全库再分发许可，仅记录个例查证结果 |
| 历史拼写、音译和意译 | [《汉蒙对照内蒙古地名词典》书目](https://ndlsearch.ndl.go.jp/books/R100000002-Ia1000016222) · [民政部地名研究所介绍](https://www.cgn-mca.ac.cn/n765/n804/c30586/content.html) · [蒙古文工具书服务介绍](https://www.neac.gov.cn/seac/xwzx/201909/1137258.shtml) | 2000 年出版的词典适合追查旧名。本版仅核到书目，引用具体词条须再核页码和版本 |
| 其他写法 | [Wikidata](https://query.wikidata.org/) · [OpenStreetMap](https://www.openstreetmap.org/) · [OSM France 中国分区](https://download.openstreetmap.fr/extracts/asia/china/) | 用代码、中文、上级和实体类别交叉核对。两个社区库可能共享上游 |
| 村居和社区 | [统计编码规则](https://www.stats.gov.cn/sj/tjbz/gjtjbz/202302/t20230213_1902741.html) · [国家统计局公开答复](https://www.stats.gov.cn/hd/lyzx/zxgk/202509/t20250903_1960996.html) · [公开历史归档](https://github.com/modood/Administrative-divisions-of-China) | 区分统计年份、统计单位、居民点及行政归属。更新须查各地政府发布的村居名录和撤并公告 |
| 编码及字形 | [Unicode 蒙古文](https://www.unicode.org/versions/Unicode17.0.0/core-spec/chapter-13/) · [Mongol Library](https://github.com/suragch/mongol-library) | 转写和字体检查只解决编码或显示问题。采用前仍需核词 |

## ONON 地图人工查证记录

查阅日期为 2026-12-19。地图用动态搜索列表显示结果，页面未提供可稳定回放的单条链接。可用下面的中文关键词复查。搜索排序会变化，近似匹配不作为行政全称证据。

- 搜“锡林郭勒北路街道”，匹配到含街道通名的标注。另查[新城区政府报道](http://mgl.xinchengqu.gov.cn/1211/12112/2026/7/2/f5ed8df4459ff7afac9b72f4583aa852.html)复核。地图和政府用例有拼写差异，保留两项出处供对照。
- 搜“阿拉善北路街道”，首项为道路。搜“稀土路街道”可见广场等地点。搜“山水街道”及加“二连浩特市”前缀的乌兰、锡林、东城街道，本次未从所查结果确认同辖区街道全称。
- 搜“绍根镇”“十八顷镇”，结果包含村落或省略通名的专名。保留原先按旗县政府用例人工确认的镇名。
- 搜“清河镇”“庆和镇”“东山街道”，有跨辖区或近名地点。两个镇分别用 150502108 和 150502113 查阅，不能用同一蒙古文字符串合并。

欢迎提交有日期、地点、上下文的当地双语公告或可公开标牌照片。不要上传带个人信息的原图或第三方整库。

### v2.8.0 逐名核查

[112 条核查明细](data/trace-112.csv) · [按网址核对题名和日期](data/trace-112.json) · [24 个单位的范围及依据](TRACE28.md)

2026-12-19 逐条查看 ONON 搜索页首屏及相关地方资料。同旗也可能重名。分场、生产队、自然地物、服务范围及委员会名称分开，保留原字，不从相邻序号生成名称。新增 6 条采用地方政府蒙古文用例。纳林套海三处分场另存为地图线索，条目更新时间未明。

### v2.7.0 复查

[24 个单位的依据](RECHECK27.md) · [逐次地图查询](data/onon-revisit.csv) · [逐村政府蒙古文资料](source/references/local-mn.json) · [名录与公告](HISTORY.md)

2026-12-19 使用 ONON 公开网页查询 92 次，涉及 85 个代码，新增 77 个代码，含 71 个农场、实验场等条目及 6 个社区原称。合计 207 条均有查阅记录。试查蒙古文只为检索，原文来源另行验证。永星村采用五原县蒙古文政府网的原文，未采用地图上的近名和无属地结果。额很乌苏村有同旗候选，未识别到镇，继续待核。

### 村级抽查 · 2026-12-19

[314 条检索记录](source/references/onon-checks.json) · [按村查看](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#onon) · [ONON 地图入口](https://map.onon.cn/home/index)

最初从历史表的嘎查类记录中，按县级统计分组选择有辨识度的中文关键词。取“嘎查”及之前的部分作为检索词，个别原称后面另有“村”或“社区”。查询词与底表原称分开保存。按当时首条结果核对专名、通名和可读的地址，查到多个相近结果时也查看后续项。抽查不代表全库覆盖率、命中率或权威性。

- 累计 110 条旗县吻合，21 条待复核。131 条候选中有 118 条含通名、13 条仅专名。未核实到乡镇的候选不因地名相似自动收录。地图中的“莫勒黑哈达嘎查”对应科尔沁右翼中旗，“阿拉腾呼少嘎查”显示乌拉特中旗温更镇，首条标注只写专名。
- 183 条不采用。搜“卜尔汉图嘎查”时首项指向九原区，与历史表昆都仑区不符。搜“阿嘎如泰嘎查”时前几项是药企，该嘎查另查到[九原区政府蒙古文用例](https://mgl.jiuyuanqu.gov.cn//1912/19121/2025/4/8/eed50da26dfa8c863a0783a5f34acb86.html)。
- 以 `query` 复查。地图标注没有可核到的单项更新时间，`published` 留空，`checkedOn` 为本项目查阅日。地图文字的间隔如有统一，另存 `original`。记录只供出处核对，地图资料的使用条件请向原站确认。


第二轮选取有中文资料可对应的嘎查，新增 28 条能辨识首条结果的记录。索博日嘎嘎查的首条归属巴林右旗，察尔森嘎查的首条为国家森林公园，巴嘎额尔和图嘎查的首条缺地址，分别记为旗县吻合、不采用、待复核。查询结果未随输入更新或无有效返回时，不沿用上个词的结果，也不据此判断未收录。

第三轮于 2026-12-19 重查之前未能辨认返回结果的 11 个词。本轮每项都核到结果，行内 `rank` 标记实际查阅的结果序号。地图记录和地方政府蒙古文用例分开，蒙古文可用数中不计地图标注。

| 取舍 | 检索词 | 复核情况 |
| --- | --- | --- |
| 旗县吻合 7 项 | 巴彦霍布尔嘎查、巴彦都日格嘎查、敖包音高勒嘎查、德力乌兰嘎查、新呼都格嘎查、查干锡热嘎查、新苏根艾勒嘎查 | 地图可核到旗县。巴彦霍布尔与[旗政府蒙古文资料](https://mgl.dwq.gov.cn/1B0434/1B04341/2017/6/6/dc7d8b42816088d6f92461bfdbe66dd4.html)在专名分写及用字上有差异。敖包音高勒也有异写 |
| 待复核 3 项 | 黄旗嘎查、伊布图嘎查、葫芦诺日嘎查 | 黄旗有括注，只留括注前的专名。伊布图首条在科左后旗，第 2 条在额济纳旗，与[旗政府蒙汉通知](VILLAGES.md#新增地方政府蒙古文证据)的转写有差异。葫芦诺日在地图上使用村通名 |
| 不采用 1 项 | 永丰嘎查 | 首条旗县不符，不收录该项地图写法 |

### v2.4.0 的 ONON 复查

2026-12-19 从当时 57 个单位所涉村名及嘎查名中抽查。[该版累计记录](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/blob/v2.4.0/source/references/onon-checks.json)中新增的 18 条可辨结果逐条记录检索词、顺序、查阅日与判断。前八里庄村、西水磨村、哈达呼少村、公山湾村、呼和点素嘎查、希拉哈达嘎查 6 条能核到旗县。另 12 条首项指向异地、学校、山名或专名不符。未可靠刷新的查询不记作无结果。

[达茂旗政府蒙古文公告](http://mgl.dmlhq.gov.cn//1B093/1B0931/2026/10/9/75020fae8d7c681706f353bf92bdb627.html)列出希拉穆仁镇所辖 3 个嘎查。其中呼和点素嘎查的旧字形转写为 ᠬᠦᠭᠡᠳᠡᠷᠡᠰᠦ ᠭᠠᠴᠠᠭ᠎ᠠ，地图首项为 ᠬᠥᠬᠡ ᠳᠡᠷᠡᠰᠦ ᠭᠠᠴᠠᠭ᠎ᠠ。原文有旧字形转换、元音及分词差别。[该条记录](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#code=150223103202)分别显示两侧用例，不凭地图改写政府来源。

<a id="onon25"></a>

### v2.5.0 的 ONON 复查

2026-12-19 针对[余下 25 个乡级单位](FOLLOWUP.md)的村名和嘎查名，新增 42 条可回查的检索记录。其中 **21 条旗县吻合、7 条待复核、14 条不采用**。前两类合计 28 条，22 条带通名，6 条只见专名。加上前几轮，这 25 个单位的 [214 条逐村明细](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/blob/v2.5.0/data/places-followup.csv)中有 53 条附地图记录。截至 v2.5.0 全库累计的 156 条还包括其他地区。

| 复查对象 | 如何判断 |
| --- | --- |
| [荣丰办事处六村](FOLLOWUP.md#rongfeng) | 荣义村、义丰村可核到五原县，未核到办事处。荣丰、先锋、迎丰、永星加“五原县”复查仍未确认。六村均未把地图用例填入蒙古文主字段。 |
| [查彬塔拉嘎查](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#code=150421203201) | 第 8 项地址可核到阿鲁科尔沁旗。保留实际结果序号，未核实到苏木。 |
| [塔林花嘎查](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#code=150421206204) | 地图第 3 项只有近似专名。[旗政府蒙古文文章](http://mgl.alkeqq.gov.cn//1723/17235/2022/12/14/19b25e39bf89caa2aa7377d2ac7aa430.html)另有带“嘎查”的写法。两处词间隔有别，地图候选仍待核。 |
| [阿拉腾敖都嘎查村](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#code=150223213206) | [内蒙古日报](https://szb.northnews.cn/nmgrb/html/2026-09/21/content_58254_287990.htm)与[达茂旗政府蒙古文稿](http://mgl.dmlhq.gov.cn/1B096/1B0961/2026/9/24/ae099e813fc9122bac1a68520a2917ee.html)的项目细节一致。旧字形转写有重复字母且分词与地图不同。可查原文，暂不加入蒙古文输入法输出。 |
| [塔利村](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#code=150102403201) | 首项指村委会。即使旗县相符，也不把机构通名用作村名。 |

查名称归属可先看[乡级汇总 CSV](data/town-followup.csv)，再到[原文列名和出处](data/town-followup.json)核对乡名与材料日期。两种文字的报道可以写同一件事，报道中的通名仍可能与历史底表不同。本版[政府用例蒙汉对照](data/village-bilingual.csv)另有 5 项标作“同一报道两版（通名待核）”，与 30 项“同一报道两版”、2 项“同一报道两版（中文媒体）”分开统计。这 5 组材料不计入主表同乡同名证据，详见[判读说明](VILLAGES.md#新增地方政府蒙古文证据)。

<a id="onon26"></a>

### v2.6.0 的 ONON 复查

2026-12-19 通过[公开地图](https://map.onon.cn/home/index)查地名，逐项对照旗县、专名、通名和结果位置。新增 81 条记录，35 条旗县吻合、4 条待复核、42 条不采用。地图既有相近专名，也有跨旗同名。比如“尚欣毛都嘎查”的首条少了“毛都”，不能与“尚欣嘎查”混用。“布敦花嘎查”同旗第 7 项只见专名，列待核。

[v2.6.0 的 207 条](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/blob/v2.6.0/data/places-revisit.csv)中有 130 条附地图记录，含不采用项。其中 67 条另有独立的蒙古文参考。该数字与全区 130 条可查候选的统计范围不同。本组 77 条没有地图记录，包括分场、实验场、生产队和部分社区。未按单独的“一分场”等泛名套用同名点。

对[荣丰六村](REVISIT.md#rongfeng)复查已有记录，未重复计数。荣义村和义丰村的地图首项分别为 ᠷᠥᠩ ᠢ ᠲᠣᠰᠬᠤᠨ 和 ᠢ ᠹᠧᠩ ᠲᠣᠰᠬᠤᠨ。五原县政府蒙古文网页另见[荣义村](http://mgl.wuyuan.gov.cn/1762/17623/2021/6/21/62b06f55a3c3875f713a41e6069c19e8.html)和[义丰村](http://mgl.wuyuan.gov.cn/1762/17623/2024/8/15/a26730b3f9a7b83b07dd1cbc789837ab.html)的写法。两边文字分列。荣丰和永星首条是企业和山名，同页显示五原县的候选专名也不符。先锋与迎丰首条分别在东胜区、临河区。地图未标单项更新时间。
