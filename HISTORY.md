# 内蒙古历年行政区划对照

[名录对照](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/history.html) · [变更公告](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/history.html#notices) · [项目校订](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/history.html#edits) · [单文件离线版](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v2.8.0/history.html)

自治区民政厅[乡级以上名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/)共取九期。2026-12-19 核对。数据到 2026 年 6 月 30 日，未把半年表当作全年结果。村居资料使用另一套历史统计代码，未纳入这条时间线。

1. 选两个时点，先看差异。输入曾用名、现名、上级地名或代码，多个条件以空格分隔。选择“全部”也能查未变的记录。导出的 CSV 覆盖筛选后的所有页。
2. 例如输入“清真街道”，将 2018 年与 2019 年对照。代码 150502006 名称变为团结街道。[2019 年公告](https://mzt.nmg.gov.cn/zwgk/gsga/xzqhbggg/202412/t20241217_2637487.html)明确这是更名。另如乌海市乌达区，2021 年底四个街道的管辖范围调整，仅查名字会漏掉这类事项。
3. “变更公告”按[官方专栏](https://mzt.nmg.gov.cn/zwgk/gsga/xzqhbggg/)所收六份公告整理，覆盖本次检索到的 2018 年及以后事项。独立于两期筛选。时间取正文所述批复日或月，没有用发布日期推算生效日。未发现公告的年份也不能据此认定没有调整。
4. “项目校订”按 [changes.json](data/changes.json) 列出基准版 v1.0.0 到本版的逐字段差异，包含地名写法、判断与来源数量。蒙古文只在此展示有据的项目修订，不倒填往年名录。

## 逐期来源

网页日期取民政厅页面的“发布日期”，时点取表头或统计说明。2018、2019 页面的发布日期早于表头时点，两项原值一并保留。链接路径中的迁移年月不作为发布日期。

| 名录截至 | 网页发布 | 省级 | 盟市 | 旗县区 | 乡级 | 原文 |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 2018-12-31 | 2018-07-27 | 未单列 | 12 | 103 | 1024 | [名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202603/t20260327_2880893.html) |
| 2019-12-31 | 2019-11-08 | 未单列 | 12 | 103 | 1024 | [名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202603/t20260327_2880897.html) |
| 2020-12-31 | 2021-01-11 | 未单列 | 12 | 103 | 1024 | [名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202603/t20260327_2880898.html) |
| 2021-12-31 | 2022-01-13 | 未单列 | 12 | 103 | 1025 | [名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202603/t20260327_2880899.html) |
| 2022-12-31 | 2023-01-10 | 未单列 | 12 | 103 | 1025 | [名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202603/t20260327_2880900.html) |
| 2023-12-31 | 2024-02-19 | 未单列 | 12 | 103 | 1025 | [名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202603/t20260327_2880901.html) |
| 2024-12-31 | 2025-01-15 | 1 | 12 | 103 | 1033 | [名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202603/t20260327_2880902.html) |
| 2025-12-31 | 2026-01-13 | 1 | 12 | 103 | 1033 | [名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202603/t20260327_2880903.html) |
| 2026-06-30 | 2026-07-17 | 1 | 12 | 103 | 1033 | [名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202607/t20260717_2929989.html) |

[下载长表 CSV](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v2.8.0/history.csv) 每行对应一个时点的一条记录，共 10,284 行。用字符串读取 rawCode 和 code。原始代码 rawCode 在 2018 至 2024 年为九位，之后为六位或九位。比较代码 code 仅将末三位为 000 的九位上级代码去掉末三位。原文中的乡镇数量括注、表格布局空白和移动版重复表已去除，保留原地名字形。

[下载 JSON](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v2.8.0/history.json) 中 tables 按时点升序排列，rows 元素为 [原码, 中文名称]。notices 包含公告和逐项摘要。两类记录各自保留网址、发布时间、查阅时间和网页 SHA-256。原始网页动态模块可能改变摘要，须分开核对名录内容。

## 相邻两期差异

| 区间 | 同码异名 | 仅前表 | 仅后表 | 单列自治区 |
| --- | ---: | ---: | ---: | ---: |
| 2018 → 2019 | 1 | 0 | 0 | 0 |
| 2019 → 2020 | 0 | 0 | 0 | 0 |
| 2020 → 2021 | 0 | 1 | 2 | 0 |
| 2021 → 2022 | 4 | 0 | 0 | 0 |
| 2022 → 2023 | 0 | 0 | 0 | 0 |
| 2023 → 2024 | 6 | 2 | 10 | 1 |
| 2024 → 2025 | 2 | 0 | 0 | 0 |
| 2025 → 2026 | 0 | 0 | 0 | 0 |

“仅前表”和“仅后表”按比较码统计，不含单列自治区。相同代码可能被沿用，名称不同也可能是异体字或缩写。换码不自动配对，不能将上述数字当作新增、撤销或更名的法定数量。2025 年底至 2026 年 6 月两期中文名称与比较码相同。

## 更新与校验

- 运行 python3 tools/history.py 只读复核线上名录。离线复查可传 --directory 并放入以年份命名的 HTML。网页原样摘要、行数和日期见[表目](source/history/tables.json)，逐期名称数据见[源表目录](source/history/)。
- 新增一期时，按[提取器](tools/history.py)读取代码和名称，保留原码，按原码排序并写入以四位年份命名的 TSV。维护表目并与当期主库同步。若同一年有多份快照，须先改用按完整日期命名的独立文件，避免覆盖。
- 复核[公告摘要](source/history/notices.json)和批复时间，补充相应测试和上表。运行 python3 tools/build.py、python3 -m unittest discover -s tools 和 node tools/test.js。构建程序核对最新名录与当前中文主库逐码一致。
