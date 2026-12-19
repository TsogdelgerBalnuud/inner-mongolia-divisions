# 蒙汉地名异写搜索

[打开搜索](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/variants.html) · [离线网页](docs/variants.html) · [逐条依据](data/variants.json) · [历史底表](VILLAGES.md)

在 2023-06-30 的 13,905 条常规村居中按名称、地方资料所载机构名、蒙古文参考或代码搜索。可用空格分隔上级和村名，旗县选择器按历史代码筛选。原字相同的排在前面。复制蒙古文保留来源整理稿中的变体选择符与间隔。查看外部来源需要联网。

- 搜“科尔沁左翼后旗 巴音套海嘎查”，努古斯台镇和海鲁吐镇的两条记录分开显示。只需原字时，关掉“包括近似写法”。巴音与巴彦只扩展检索范围，不自动认定为同地。蒙古文近似比较跳过空白、变体选择符和部分格式符。
- 搜“赛汉塔拉镇阿拉腾宝拉格”，查到同镇阿拉坦宝拉格的候选及[2026 年市场区域表](https://www.xlgl.gov.cn/xlgl/attachDir/2026/09/2026092415214470567.pdf#page=14)。另收巴润宝拉嘎、巴彦德力格尔。市场分区仅作异写线索。
- 搜“万通路街道塔利村”，原归属与[2024 年区政府行政区划页](http://www.xinchengqu.gov.cn/zjxc/xcgk/xzqh/)及街道报道同时展示。原始代码不改。另收沙梁村、毫沁营村。街道调整公告没有逐村生效日。

- 搜“隆茂营村”，可对照“隆茂永村委会”。[杭锦旗政府文件](http://www.hjq.gov.cn/zwgk2023/xxgk/zhengce/zcwj/202207/t20220729_1853185.html)提供 9 组标牌写法的核对线索。保留原表写法、文件定位与日期，不据此推断村委会更名或建制变动。

Node 用户可用以下接口。原有 search() 行为不变。candidate 表示借助近似或地方资料才命中，evidence 按统计代码附上相关资料，缺项为 null。

```js
const {searchVariants} = require('inner-mongolia-divisions/villages')
const hits = searchVariants('巴音套海嘎查', {county:'150522', near:true, mongolianOnly:false})
for (const h of hits) console.log(h.record.town, h.record.name, h.reason, h.evidence)
```
