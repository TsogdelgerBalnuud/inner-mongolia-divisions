# 生成与核对

请在仓库根目录执行以下命令。

```sh
python3 tools/build.py
python3 tools/build.py --check
python3 -m unittest discover -s tools
node tools/test.js
```

`viewer.html` 是竖排查询页模板。用 `python3 tools/check_official.py` 联网核对民政厅中文名录，或按照[维护指南](../CONTRIBUTING.md)对比新版文件。核对脚本只报告差异。
