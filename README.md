# 内蒙古行政区划蒙汉对照

[在线查地名](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/) · [表格 CSV](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/raw/main/data/names.csv) · [精简 JSON](https://raw.githubusercontent.com/TsogdelgerBalnuud/inner-mongolia-divisions/main/data/names.json) · [逐条出处 JSON](https://raw.githubusercontent.com/TsogdelgerBalnuud/inner-mongolia-divisions/main/data/full.json) · [离线网页版](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/raw/main/docs/index.html) · [提交纠错](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/issues/new)

按中文、传统蒙古文或区划代码查找地名，复制蒙古文全称，查看上下级和每条写法的取舍依据。下载离线网页后，用浏览器打开即可，字体和全部数据都在同一个文件里。

**1,149 条**，包括自治区、12 个盟市、103 个旗县市区、1,033 个苏木乡镇和街道。区划截至 **2026-06-30**，蒙古文校订于 **2026-12-19**。不含村、嘎查和社区。

| 区划代码 | 中文 | 传统蒙古文 | 所属区划 |
| --- | --- | --- | --- |
| 150000 | 内蒙古自治区 | ᠥᠪᠥᠷ ᠮᠣᠩᠭᠣᠯ᠎ᠤᠨ ᠥᠪᠡᠷᠲᠡᠭᠡᠨ ᠵᠠᠰᠠᠬᠤ ᠣᠷᠣᠨ | — |
| 150200 | 包头市 | ᠪᠤᠭᠤᠲᠤ ᠬᠣᠲᠠ | 内蒙古自治区 |
| 150421105 | 绍根镇 | ᠱᠤᠤ ᠪᠠᠯᠭᠠᠰᠤ | 赤峰市阿鲁科尔沁旗 |
| 150923101 | 十八顷镇 | ᠠᠷᠪᠠᠨ ᠨᠠᠢ᠍ᠮᠠᠨ ᠴᠢᠩ ᠪᠠᠯᠭᠠᠰᠤ | 乌兰察布市商都县 |

## 从哪里来

中文名称、代码和归属依据[自治区民政厅乡级以上区划名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202607/t20260717_2929989.html)。蒙古文参考[自治区政府蒙古文区划页](https://mgl.nmg.gov.cn//A01A01A44/A01A01A44A01/2026/6/26/46f08eb333e0efb2cb76dc2da8972d76.html)、各地政务网站、Wikidata、OpenStreetMap 和项目审阅表。

**蒙古文是项目选用稿，不代表官方审定。** 601 条有政府出处可查，其中 326 条能在统一历史分隔符后与政府 Unicode 原文逐字对应。7 条尚未找到可直接采用的公开蒙古文全称。查阅[来源、选择标准与例外](SOURCES.md)，或在网页展开“核对各来源原文”。

## 选择数据

| 文件 | 适用场景 |
| --- | --- |
| [names.json](data/names.json) | 小程序、网站、地图和地址选择器。UTF-8 数组，每条一个选用名 |
| [names.csv](data/names.csv) | Excel、WPS 等。UTF-8 带 BOM，含主要出处、链接和选用理由 |
| [full.json](data/full.json) | 核查全部 3,509 条出处记录、不同写法、排除项和校订说明 |
| [manifest.json](data/manifest.json) | 检查数据日期、版本、数量及各文件 SHA-256 |
| [docs/index.html](docs/index.html) | 离线查阅。表格软件若把词间距显示得不一致，可在这里检查竖排效果 |

区划代码 `code` 是字符串。中文名和蒙古文名都可能重名，关联数据请用代码。`parentCode` 指向上一级，自治区为 `null`。`prefecture` 和 `county` 仅显示上级归属。完整字段见[数据说明](data/README.md)。

## 在程序里使用

直接将 `data/names.json` 放入项目即可。需要查询函数时，也可以从 GitHub 安装指定版本，附 TypeScript 类型，无运行时依赖。

```sh
npm install https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/archive/refs/tags/v1.0.0.tar.gz
```

```js
const places = require('inner-mongolia-divisions')
places.get('150421105').mn                 // ᠱᠤᠤ ᠪᠠᠯᠭᠠᠰᠤ
places.children('150000').length           // 12
places.search('新林镇').map(r => r.county) // ['林西县', '扎赉特旗']
places.search('新林镇', '150424')[0].code  // '150424102'
places.path('150421105').map(r => r.name)  // 从自治区到绍根镇
```

Python 读取完整数据并追溯主要来源，无需安装依赖。

```python
import json
from pathlib import Path

doc = json.loads(Path('data/full.json').read_text(encoding='utf-8'))
places = {r['code']: r for r in doc['records']}
row = places['150923101']
print(row['mn'], row['reviewReason'])
print(row['sources'][row['sourceIndex']]['url'])
```

`main` 跟随后续维护。生产环境可固定到 [v1.0.0](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/tag/v1.0.0)，避免更新时新旧名称混用。请勿清除蒙古文变体符或把 `U+180E` 批量替换成普通空格。

## 参与维护

发现问题可[提交 Issue](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/issues/new)。请写上区划代码、所属旗县、建议写法和可核查的出处。也可以直接修改[分盟市源数据](source/)并提交 Pull Request。[维护指南](CONTRIBUTING.md)介绍如何核对新版民政厅名录、重新生成文件和发布版本。

## 使用许可

欢迎下载、使用、改进和再发布。数据库采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)，项目代码采用 [MIT](LICENSE-MIT)。请保留来源署名，遵循[许可说明](LICENSE)。第三方材料沿用各自的条款。

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Wikidata (CC0)](https://www.wikidata.org/wiki/Wikidata:Licensing) · [Noto Sans Mongolian (OFL 1.1)](assets/OFL.txt)

## English

[Search or copy traditional Mongolian names](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/) for the autonomous region, prefectures, counties and townships of Inner Mongolia. Use `data/names.json` for apps and `data/full.json` for evidence. Join on the 6- or 9-digit string `code`. The Chinese roster is dated 30 June 2026. Mongolian spellings are editorial selections, reviewed on 19 December 2026. Corrections with local sources are welcome.
