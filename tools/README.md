# 生成与核对

请在仓库根目录执行以下命令。

```sh
python3 tools/build.py
python3 tools/build.py --check
python3 -m unittest discover -s tools
node tools/test.js
```

`viewer.html` 是竖排查询页模板。用 `python3 tools/check_official.py` 联网核对民政厅中文名录，或按照[维护指南](../CONTRIBUTING.md)对比新版文件。核对脚本只报告差异。

村级底表处理见 `villages.py`，地方证据比对与名称拆分见 `village_review.py`，政府蒙古文页面摘要复查见 `check_village_sources.py`。[维护指南](../CONTRIBUTING.md)列出更新步骤和三张网页的离线测试。

## 地名工具构建

[toolkit.py](toolkit.py) 读取固定键表，生成独立 JavaScript、离线工具页、Rime 压缩包和按键 CSV。请编辑 [region-kit.js](region-kit.js)、[toolkit-viewer.html](toolkit-viewer.html) 或 [rime.txt](rime.txt)，再运行文首命令。仅在换名或新增地名时需要刷新键表。先用同版新名字更新输入 JSON 或手工补表，再在装有 pypinyin 0.55.0 的环境执行 `python3 tools/ime_pinyin.py`，已有键默认保留，`--reset` 会重算所有键。比较差异后复查多音字。

[离线交互测试](test-toolkit-viewer.mjs) 需要 Playwright 和 Chromium，可执行 `node tools/test-toolkit-viewer.mjs docs/toolkit.html`。普通构建与回归测试保持零第三方运行依赖。Rime 包只含词典、方案、说明和许可，部署时请保留本人的原配置。
