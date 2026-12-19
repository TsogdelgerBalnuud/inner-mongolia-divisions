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
