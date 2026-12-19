# 蒙汉地名查证入口

本页记录 2026-12-19 核查过的来源和检索方法。入口只用于找资料。判断某条地名的依据，按代码查看 [full.json](data/full.json) 的 `sources` 和 `reviewReason`。引用政府材料时保留标题、发布日期、原文和行政归属。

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

### 村级抽查 · 2026-12-19

[85 条检索记录](source/references/onon-checks.json) · [按村查看](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#onon) · [ONON 地图入口](https://map.onon.cn/home/index)

从历史表的嘎查类记录中，按县级统计分组选择有辨识度的中文关键词。取“嘎查”及之前的部分作为检索词，个别原称后面另有“村”或“社区”。查询词与底表原称分开保存。按当时首条结果核对专名、通名和可读的地址，查到多个相近结果时也查看后续项。抽查不代表全库覆盖率、命中率或权威性。

- 41 条旗县吻合，6 条待复核。可见的 47 条候选中有 45 条含通名、2 条仅专名。未核实到乡镇的候选不因地名相似自动收录。地图中的“莫勒黑哈达嘎查”对应科尔沁右翼中旗，“阿拉腾呼少嘎查”显示乌拉特中旗温更镇，首条标注只写专名。
- 38 条不采用。搜“卜尔汉图嘎查”时首项指向九原区，与历史表昆都仑区不符。搜“阿嘎如泰嘎查”时前几项是药企，该嘎查另查到[九原区政府蒙古文用例](https://mgl.jiuyuanqu.gov.cn//1912/19121/2025/4/8/eed50da26dfa8c863a0783a5f34acb86.html)。
- 以 `query` 复查。地图标注没有可核到的单项更新时间，`published` 留空，`checkedOn` 为本项目查阅日。地图文字的间隔如有统一，另存 `original`。记录只供出处核对，地图资料的使用条件请向原站确认。


第二轮选取有中文资料可对应的嘎查，新增 28 条能辨识首条结果的记录。索博日嘎嘎查的首条归属巴林右旗，察尔森嘎查的首条为国家森林公园，巴嘎额尔和图嘎查的首条缺地址，分别记为旗县吻合、不采用、待复核。查询结果未随输入更新或无有效返回时，不沿用上个词的结果，也不据此判断未收录。

2026-12-19 仍需重查的 11 个词为巴彦霍布尔嘎查、巴彦都日格嘎查、敖包音高勒嘎查、黄旗嘎查、德力乌兰嘎查、新呼都格嘎查、伊布图嘎查、查干锡热嘎查、葫芦诺日嘎查、新苏根艾勒嘎查、永丰嘎查。以上未计入 85 条记录。
