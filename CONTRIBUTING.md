# 纠错与维护

## 分地区批量纠错

[下载所属地区 Excel](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/local.html)，按[回填指南](LOCAL.md)填写浅黄色建议列。在[本机检查](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/local.html#check)版本、代码、原值、材料和日期后，只分享修改稿。公开前请删除私人信息。资料类型、日期不明时留空。审核人逐项查看原文、行政范围与时间，不批量覆盖原表。

[历年名录](HISTORY.md)需保留原码和网页时点。地图检索词、旧写法与选用稿分列。[本批待补条目](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/villages.html#unresolved)按统计代码保留。可提供原文所在镇、资料日期、页码或具体段落，附原网页或可公开的双语标牌。分场、村、委员会分栏，地图候选与政府原文分列。详见[逐项依据](TRACE28.md)。

固定保留 v2.6.0 的 24 个 `review26` 代码。多种乡名仅在同一原表段确有依据时列入 `sourceTowns`。分场和社区参考需保留通名与原文，勿扩写为村或机构。新增或改动模板时同时复测 [XLSX 往返](tools/test-local-viewer.mjs)。

## 蒙古文地名、通名与归属投稿

使用[纠错投稿页](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/workbench.html#contribute)，也可从地名详情进入。先核对名录年份、完整路径、代码。重名时务必选定上级。新增地名可选其上级并写出原称。地名和委员会分别提供，保留材料的蒙古文原字符、出处、发布日期及页码或段落。无公开网页时注明线下材料的版本和可核对位置。

草稿可复制或下载。勾选同意并点击打开后，标题和正文会随链接发给 GitHub，可能保留在浏览历史中。请在 GitHub 再检查后手动提交。公开内容请去掉姓名、住址、电话、带私密参数的链接和无权公开的图片。投稿不自动改库。

维护时核原文及时间、归属、字形和通名。来源有分歧时保留异写和判断依据。对照同稿两版时，若通名有差别，在蒙汉对照表标为“同一报道两版（通名待核）”，继续按候选处理。保留原 25 乡级单位的 furtherReview 标记。分场分组和简称对照规则见 [followup.py](tools/followup.py)。更新后运行本仓库的构建与测试，核查新输出并附核对记录。


## 提交一个地名

在 [Issues](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/issues/new) 留下区划代码、中文名、上级、当前蒙古文、建议蒙古文、原始链接和理由。请注明材料日期、属于行政全称还是道路或机构名。字形问题请附可复制文字、字体名及截图，隐去无关个人信息。

## 修改名录

1. 在 `source/` 找到对应盟市。例如 `150400.json` 收录赤峰市及下辖各级。自治区在 `150000.json`。先定位 `code`，再核实 `parentCode`。
2. 在 `sources` 末尾补入可复核的名称摘录、来源和说明。保持已有顺序，旧名或不符项用 `excluded: true` 标出并说明原因。请勿提交登录链接、私人文件路径、旧字库原始串、整篇报道或无授权的图片。
3. 修改 `mn`、`reviewReason`、选用类别和索引。所有索引从 0 开始。变体符和分写末元音须保留，空格不能用作视觉对齐。确定是排版问题时，请在网页复核，不要直接改字。详见[比对规则](SOURCES.md)和[字段说明](data/README.md)。
4. 在源文件中维护代码、名称、层级和类型。工具会根据上级代码补全盟市和旗县字段。调整版本时同步更新 `source/meta.json`、`package.json` 和变更记录。来源变化时更新核对日期、说明及本版统计。
5. 用 Python 3.10 以上版本和 Node.js 18 以上版本执行以下命令。全部检查可在离线环境运行，不需要安装第三方依赖。

```sh
python3 tools/build.py
python3 tools/build.py --check
python3 -m unittest discover -s tools
node tools/test.js
```

打开 `docs/index.html`，查看变更地名的字形、间隔和来源。将源数据与生成的 `data/`、`docs/index.html` 一起提交 Pull Request。请在说明中列出改动的代码、依据和版本影响。如果只有一条线索，直接提 Issue 即可。

## 跟进新版区划

项目按公告和纠错线索人工维护，没有固定更新周期。先到[自治区民政厅区划地名栏目](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/)找新公布的乡级以上完整表，再看[行政区划变更公告](https://mzt.nmg.gov.cn/zwgk/gsga/xzqhbggg/)。工具默认复核本版链接，不会自行发现新版。要比对新表，在 `--url` 后填新表的 HTTPS 地址，也可在 `--html` 后指定保存的 UTF-8 网页。

```sh
python3 tools/check_official.py
python3 tools/check_official.py --url https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202607/t20260717_2929989.html
python3 tools/check_official.py --html new-roster.html
```

退出码 0 表示代码和中文名一致，1 表示存在新增、撤销候选或更名，2 表示页面下载、格式或完整性检查失败。页面摘要变化可能仅由网站模板引起。工具只报告差异，不覆盖已校对的名称。

- 核查改码、辖区调整、更名和撤并公告。同名或同码不能单独证明沿革关系。保留旧版本标签，变更记录注明前后代码和出处。
- 补充新条目的蒙古文原文与依据。完整核对以后，更新 `source/meta.json` 的链接、标题、日期、各层数量、原网页摘要和来源说明。`asOf` 表示区划时点，`published` 表示民政厅发布日期，`reviewDate` 表示蒙古文校订日期。
- 运行构建和测试，检查音节、同名区划和旧字库转写。用新的 `v主版本.次版本.修订号` 标签发布。数据结构不兼容时升主版本，区划快照更新时升次版本，校字和出处补充时升修订号。

## 每次更新记录哪些时间

1. 核对上游时记录实际查看日期、页面链接、原文标注的发布日期及资料截止日期。门户或动态条目缺少修订时间时留空。尽量保存 Wikidata 修订号、地图同步状态、原始文件摘要。仅复查无变化时，只更新复查说明，保留区划截止日和校订日。
2. 发布前同步核对 `source/meta.json`、首页、[来源说明](SOURCES.md)和[变更记录](CHANGELOG.md)。GitHub Actions 在推送、合并请求和手动运行时检查生成文件和查询接口。外部资料的更新及蒙古文取舍仍需人工复核。
3. 正式发布后，从[发布接口](https://api.github.com/repos/TsogdelgerBalnuud/inner-mongolia-divisions/releases/latest)读取 `tag_name` 和 `published_at`，按 UTC+8 转换首页展示时间。更新主分支的 [upstream.json](upstream.json)，核对标签对应的提交、清单摘要、来源数量和各类时间。清单中的 `release.tag` 表示它描述的版本，下载前请与目标版本对照。
4. 抽查同一版本的附件。可从 [Releases](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases)选择具体版本，或让程序从该版本的 `assets[].browser_download_url` 取回 `manifest.json` 和数据。校验清单的键保留仓库路径，例如下载的 `names.json` 对应 `sha256["data/names.json"]`。校验成功后再替换本地副本。

## 项目结构

`tools/viewer.html` 是网页模板，`assets/` 含内嵌字体和许可。Fork 后请将 `source/meta.json` 的 `repository` 改为自己的 GitHub 仓库，调整文档链接并重新生成网页。静态站点从 `main` 分支的 `/docs` 目录发布。数据下载指向主分支，固定版本可从对应标签下载。

提交改动时，请确保有权按[项目许可](LICENSE)分享你提供的材料。公开材料请保留原始出处与适用的署名要求。

## 上游监测与资料更新

[每月检查](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/actions/workflows/monitor.yml)计划在每月 1 日 10:17（北京时间）执行，也可手动启动。任务只有读权限。查看任务摘要和 JSON 报告，按链接回查民政厅名录栏目、名录正文、变更公告、蒙古文区划正文和轮换抽查的出处。访问失败和资料有变都会提示复查。若 GitHub 停用计划任务，请到 Actions 检查启用状态。

```sh
python3 tools/monitor.py --sample 6 > monitor.json
```

`checks` 是成功核对的项目，`changes` 是新版或差异线索，`unavailable` 是下载或解析失败的项目。退出码 0 表示本次检查无异常，1 表示发现差异，2 表示至少一项无法核对（仍须同时查看差异）。用 `--sample 0` 可单查四处政府来源。链接抽样只查可达性。正文摘要有变化时，核对原件后再更新脚本中的公告和蒙古文摘要。工具不会改写数据。

如果 GitHub 运行环境收到 403 或 420，请保留未完成提示，在能正常打开公开资料的环境独立运行 `python3 tools/monitor.py --sample 0`，对照名录、公告、蒙古文正文及未完成项。可用 `--sample 6` 再查当月的样本。不要把连接错误当成撤销公告，也不要用旧报告代替当月结果。复查后可在 `upstream.json` 的 `verification` 记下运行链接、各次复查时间和结果，提交前剔除本机路径或网络配置信息。

为别名补证时维护 `source/references/aliases.json`，保留原始链接和日期。首版比较基准由标签 v1.0.0 的完整数据按代码保留地名、归属、选用类别与来源条数生成。发布前核对 `changes.json` 中涉及的每个字段及 `upstream.json` 的快照版本和时间。

## 村级资料

村级数据与乡级以上数据独立维护，详见 [VILLAGES.md](VILLAGES.md)。保留历史统计名称和代码，新增开放地图或维基参考名请以 12 位代码作为 `source/references/village-mn.json` 的键，附村居与乡级的出处及版本。对照 [98 项暂缓采用的线索](source/references/village-skipped.json)避免重复引入错配。官方、社区原文分开标明，专名不自动补通名。切换统计年份时保留旧表及分类规则，重新核对归属。

构建命令会同步生成三张离线网页。修改模板后可用安装了 Playwright 和 Chromium 的环境运行 `node tools/test-viewer.mjs docs/index.html`。村级浏览器测试执行 `node tools/test-village-viewer.mjs docs/villages.html`。如需指定浏览器，用环境变量 `CHROME_PATH` 设置路径。

### 维护旗县核对记录

1. 优先查政府公布的最新行政区划、建制调整批复、苏木乡镇名录和现行村居公告。按六位县级代码和资料来源，在 [county-rosters.json](source/references/county-rosters.json) 追加资料。每条来源使用固定的 `县级代码-网址 SHA-256 前十位` 编号。同一网址有新版本时保留旧版，另加日期区分编号。保留网页日期、文件时点、查阅日期、定位和覆盖说明。乡镇未列出时用空字符串。仅检索摘要时注明 `clueOnly: true`。原文没有机构名时不要自行扩写。请勿提交个人、银行账号、联系方式等无关内容。
   - 在 [county-audit.json](source/references/county-audit.json) 同步每个旗县最新一次复查的入口、标题、查阅日和待核事项。原始来源保留在来源表中。`listType` 只用于整县名单，标出政府整表的时点是否明确，年代早于底表的文件标历史整表，转载或民间整理标二手整表。
   - 表头明确类别而行内省去通名时，可在该项填写 `shortSuffix` 为“村”或“嘎查”，原称不变。同乡唯一对应只作候选。如核实同一报道有两种文字版本，可在中文来源附 `parallelMnUrl`，必须与蒙古文证据原页网址一致。仅有相同地名或事件时不用该字段。
   - [town-audit.json](source/references/town-audit.json) 按 2023 九位统计代码保留 v2.2.0 的 280 个复查对象。找到新来源时更新主入口并保留原资料。仅在原文明确列全所标范围内的嘎查村或统计、服务分组时填写 `fullList`，同时填写原文乡名、范围、数量、时点、类型及对应县级来源编号。明示数量和逐名计数须一致。简称、异写、仅县内同名和通名差异均不算精确匹配。
   - `rechecked` 标记 v2.3.0 尚无同乡同名依据的 57 个单位。主表一般选较近政府整表或较新历史表，其他年份放入 `otherLists`。按统计代码分段时将 12 位代码放在定位开头并标注 `statisticalSection`。分别用 `farmGroups` 和 `mnList` 存放分场责任范围与蒙古文原文列举。避免把历史原称写成现行机构名。两种文字用例须有同篇细节对应，中文媒体转载单列。
2. 属地政府蒙古文证据在 [local-mn.json](source/references/local-mn.json)，同时检查[待核线索](source/references/local-mn-pending.json)。保存 HTML 原始字节的 SHA-256，录入原页公示日期、上级、编码、通名情况和判定理由。对旧字形按 [SOURCES.md](SOURCES.md) 所列版本转写后复核。地图核对进入 [onon-checks.json](source/references/onon-checks.json)，有异写保留出处。
3. 在仓库根目录运行 `python3 tools/build.py`，检查逐名差异及村级统计，更新文档、测试与 `upstream.json`。运行 `python3 tools/build.py --check`、`python3 -m unittest discover -s tools` 和 `node tools/test.js`。离线核对页测试用 `node tools/test-review-viewer.mjs docs/review.html`。上游月度检查不自动采纳任何村级更名。

用 `python3 tools/check_village_sources.py --online --code 150207` 复查指定前缀的公开蒙古文网页。省略代码会逐页复查全部地方政府蒙古文证据。也可用 `--directory 目录` 替换 `--online`，按网址 UTF-8 字节 SHA-256 前 15 位作为本地文件名读取原始网页。网页摘要变化时须复核正文和时间，即使只有页眉变化也可能触发提示。旧字形只校验文件摘要。脚本不改动参考名。
