# 生成与核对 · v3.0.0

[工具使用指南](../TOOLKIT.md) · [数据索引](../data/README.md) · [24 个单位与荣丰六村](../RECHECK27.md) · [25 个乡级单位复查](../FOLLOWUP.md) · [维护与发布](../CONTRIBUTING.md)

## 本地构建和基础测试

在仓库根目录执行。首次生成或更新源数据时用第一条命令重建。只检查已提交的导出物时从第二条开始，避免重建覆盖了原本要查的差异。以下命令无需联网或安装第三方包。

```sh
python3 tools/build.py
python3 tools/build.py --check
python3 -m unittest discover -s tools
node tools/test.js
```

[构建程序](build.py)生成数据、独立网页和压缩包，并将小程序包内的 `dataset.js` 同步到组件源码目录。[Python 测试](test_toolkit.py)核对复查范围、证据、Rime 键表和小程序包。[JavaScript 测试](test.js)包括单条与批量解析、两版同码的处理，以及原生选择器的数据模型。构建会更新 [manifest.json](../data/manifest.json)，核对附件时按其中保留仓库路径的键查 SHA-256。

## 源码和维护入口

| 任务 | 修改或复查的位置 |
| --- | --- |
| 工具目录 | [页面和筛选](tools-viewer.html) · [浏览器测试](test-tools-viewer.mjs) |
| 蒙汉标牌 | [允许排版条件](signs.py) · [字形轮廓提取](sign-outlines.py) · [SVG 和 PDF](sign-vectors.js) · [更新字体与字形](../SIGNS.md) |
| 106 条逐名复查 | [按代码生成 CSV 和 JSON](research.py) · [公开核查记录](../source/references/research-106.json) · [范围和来源检查](test_research.py) |
| 乡级以上数据与查询页 | [viewer.html](viewer.html) 为网页模板。另用 `python3 tools/check_official.py` 联网比对民政厅中文名录，只报告差异 |
| 村级底表与地方资料 | [villages.py](villages.py) 处理底表，[village_review.py](village_review.py) 区分地名和机构原称，[followup.py](followup.py) 生成 214 条逐村对照。另由 `village_review.trace_products` 合成[固定 112 条核查明细](../TRACE28.md)。[check_village_sources.py](check_village_sources.py) 联网复查政府蒙古文页面摘要 |
| 地址、地区和词库 JavaScript API | [region-kit.js](region-kit.js) 提供逻辑，[toolkit.py](toolkit.py) 内嵌数据生成 [diming.js](../docs/diming.js)，[regions.js](../regions.js) 从 Node 引用同一文件。改接口时同步 [类型声明](../regions.d.ts) |
| 单条地址解析、地区选择和词库页 | [toolkit-viewer.html](toolkit-viewer.html) |
| 历年名录与公告 | [来源与更新](../HISTORY.md) · [提取和校验](history.py) · [页面](history-viewer.html) · [对照逻辑](history-app.js) |
| 蒙古文间隔与不可见字符 | [检查函数](spacing.js) · [页面](spacing-viewer.html) · [单测](test-spacing.cjs) |
| 地区 Excel 与批量回填 | [数据整理](localdata.py)、[页面](local-viewer.html)、[交互](local-app.js)、[列与校验](region-forms.js)、[XLSX 读写](region-xlsx.js)。支持浏览器本地生成与读取本项目模板，测试包括全区回读和编辑后检查 |
| 整列地址解析与纠错投稿 | [workbench-viewer.html](workbench-viewer.html) 和 [workbench.js](workbench.js)。表格读写复用 [batch.js](../batch.js)，分列地名核对另见 [batch-viewer.html](batch-viewer.html) |
| 微信小程序组件 | [组件源码](../miniprogram/components/diming-picker)、[示例页](../miniprogram/pages/example)和[接入说明](../miniprogram/README.md)。`dataset.js` 由构建程序生成 |
| Rime | [安装说明模板](rime.txt) 与[固定键表](../source/references/ime-pinyin.tsv)。生成输入法包后在独立用户目录验证，保留原有配置 |

新增或更改地名后，先核对输入数据并手工补表，或在装有 pypinyin 0.55.0 的环境运行 `python3 tools/ime_pinyin.py`。脚本默认保留现有键，`--reset` 会重算全部键。检查多音字及差异后重新构建。普通构建直接读取固定键表。

## 离线网页交互测试

以下附加测试需安装 Playwright 和 Chromium，已有浏览器可用 `CHROME_PATH` 指定可执行文件。测试读取本地 HTML。工作台测试会拦截剪贴板写入和 GitHub 投稿跳转，检查导入、选列、歧义选择、导出、草稿预览和页面请求，不提交议题。

```sh
node tools/test-tools-viewer.mjs docs/tools.html
node tools/test-variants-viewer.mjs docs/variants.html
node tools/test-address-viewer.mjs docs/address.html
node tools/test-proof-viewer.mjs docs/proof.html
node tools/test-offline-viewer.mjs docs/offline.html
node tools/test-signs-viewer.mjs docs/signs.html
node tools/test-history-viewer.mjs docs/history.html
node tools/test-spacing-viewer.mjs docs/spacing.html
node tools/test-viewer.mjs docs/index.html
node tools/test-village-viewer.mjs docs/villages.html
node tools/test-review-viewer.mjs docs/review.html
node tools/test-batch-viewer.mjs docs/batch.html
node tools/test-toolkit-viewer.mjs docs/toolkit.html
node tools/test-workbench-viewer.mjs docs/workbench.html
node tools/test-local-viewer.mjs docs/local.html
```

<a id="picker"></a>

## 小程序组件模拟测试

[测试脚本](test-picker.cjs)用官方 WXML 编译器加载本地组件，在 jsdom 中模拟父组件收发事件。检查上级重选、名录切换、无效输入、禁用恢复、重置按钮、重复回调和中蒙文本。真机弹窗、字体与排版仍需单独核对。

先完成文首构建。下列 macOS 或 Linux 示例使用 Node.js 20 及以上版本，将可选依赖装到临时目录，安装时需要联网。保留这个目录和 `deps` 变量后，后续复测只需执行最后一行。

```sh
deps=$(mktemp -d)
npm install --prefix "$deps" --no-save miniprogram-simulate@1.7.0 jsdom@26.1.0
NODE_PATH="$deps/node_modules" node tools/test-picker.cjs
```
