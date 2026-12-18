# 纠错与维护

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

先到[自治区民政厅区划地名栏目](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/)找新公布的乡级以上完整表。工具默认复核本版链接。要比对新表，在 `--url` 后填新表的 HTTPS 地址，也可在 `--html` 后指定保存的 UTF-8 网页。

```sh
python3 tools/check_official.py
python3 tools/check_official.py --url https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202607/t20260717_2929989.html
python3 tools/check_official.py --html new-roster.html
```

退出码 0 表示代码和中文名一致，1 表示存在新增、撤销候选或更名，2 表示页面下载、格式或完整性检查失败。页面摘要变化可能仅由网站模板引起。工具只报告差异，不覆盖已校对的名称。

- 核查改码、辖区调整、更名和撤并公告。同名或同码不能单独证明沿革关系。保留旧版本标签，变更记录注明前后代码和出处。
- 补充新条目的蒙古文原文与依据。完整核对以后，更新 `source/meta.json` 的链接、标题、日期、各层数量、原网页摘要和来源说明。`asOf` 表示区划时点，`published` 表示民政厅发布日期，`reviewDate` 表示蒙古文校订日期。
- 运行构建和测试，检查音节、同名区划和旧字库转写。用新的 `v主版本.次版本.修订号` 标签发布。数据结构不兼容时升主版本，区划快照更新时升次版本，校字和出处补充时升修订号。

## 项目结构

`tools/viewer.html` 是网页模板，`assets/` 含内嵌字体和许可。Fork 后请将 `source/meta.json` 的 `repository` 改为自己的 GitHub 仓库，调整文档链接并重新生成网页。静态站点从 `main` 分支的 `/docs` 目录发布。数据下载指向主分支，固定版本可从对应标签下载。

提交改动时，请确保有权按[项目许可](LICENSE)分享你提供的材料。公开材料请保留原始出处与适用的署名要求。
