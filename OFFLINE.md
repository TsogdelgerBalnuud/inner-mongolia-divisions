# 按旗县下载 SQLite 与版本增量

[选择地区](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/offline.html) · [直接查看五原县](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/offline.html#150821) · [下载最新完整 ZIP](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/latest/download/diming-offline.zip) · [历次发布](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases)

只用一个旗县时，选中地区，下载一个 `.sqlite` 文件即可在支持 SQLite 的应用中离线查名。需要多个地区时可解压完整 ZIP，打开 `offline.html`。解压后保留配套的 `offline/` 文件夹。查看外部依据需要联网。

网页版跟随主分支更新。需要复现某次发布时，请选相同标签下的文件。数据库内 `meta` 表的 `version` 与下载清单的 `version` 应相同。

## 两套名录

| 范围 | 时点 | 数据与依据 |
| --- | --- | --- |
| `admin` | 2026-06-30 | [自治区民政厅乡级以上名录](https://mzt.nmg.gov.cn/zwgk/gsga/qhdm/202607/t20260717_2929989.html)，2026-07-17 发布。103 个旗县市区，1,033 个乡级单位。每包带所属自治区、盟市、旗县和本地区乡级单位 |
| `history` | 2023-06-30 | [固定的统计资料归档](https://github.com/modood/Administrative-divisions-of-China/tree/c49d495b40ac73eb1a66f6eeae5f8fd10696f035)，13,905 条常规嘎查、村和社区，带当年上级。另列的 687 条类似及虚拟统计记录不在下载包内 |

107 个包中有 4 个仅含历史统计数据。包头稀土高新技术产业开发区（150271）、通辽经济技术开发区（150571）、乌拉盖管理区管委会（152571）和内蒙古阿拉善高新技术产业开发区（152971）共 129 条村居，已计入上面的 13,905 条。不要把这四个统计单位计入现行行政区划数量。

## 会用到的查询

打开 `150821.sqlite` 后查永星村，返回历史乡名、地名、机构原称、蒙古文参考及出处。若用程序绑定输入，请将代码作为文本传入。

```sql
SELECT t.name AS town, v.name, v.source_name, v.committee_name,
       v.mn, v.mn_form, v.mn_url, v.mn_date, v.mn_checked
FROM places AS v
JOIN places AS t ON t.scope = v.scope AND t.code = v.parent_code
WHERE v.scope = 'history' AND v.code = '150821402204';
```

查本包的民政乡级名单及蒙古文。

```sql
SELECT code, name, mn, mn_provider, mn_url
FROM places
WHERE scope = 'admin' AND level = '乡级'
ORDER BY code;
```

**两版关联上级时都要带 scope。** 扎赉特旗的 `152223107` 在民政版对应图牧吉镇，历史版对应好力保镇。跨库合并时还需去掉重复的自治区与盟市上级，并保留版本和来源。

| 字段 | 用法 |
| --- | --- |
| `scope`、`code`、`parent_code` | 前两列为联合主键。上级代码只在同一范围内使用 |
| `level`、`kind` | 级别和类型。历史上级没有单独分类时类型为空 |
| `name`、`source_name`、`committee_name` | 依次为名称或检索名、底表原称、可识别出的委员会原称。机械生产队只保留底表原称 |
| `mn`、`mn_form` | 蒙古文和用途。区划用项目选用稿，村居区分含通名、专名、分场名和社区名。缺失为 SQL NULL。专名不能直接当作机构全称 |
| `mn_provider`、`mn_url`、`mn_date`、`mn_checked`、`mn_note` | 蒙古文主要依据、链接、发布日或上游修改时间、查阅日、取舍说明。原资料缺时间时留空，项目内部审阅材料可能没有链接 |
| `meta(key, value)` | 版本、地区、中文上游地址、名录时点、项目复核日、许可和署名。项目复核日期不能当作资料发布日期 |

完整多来源资料见[乡级以上逐项来源](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/blob/main/data/full.json)和[村级证据与取舍](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/blob/main/VILLAGES.md)。分包保留主要出处，未打包全部复查稿、地图候选或待审写法。

## 已有旧库时，只下载变化的记录

查看[下载清单](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/offline/index.json)的 `previous` 和 `version`。增量只用于同一地区、指定前版到本版。跨多个版本时，按发布顺序逐版更新或重新下载整库。地名记录未变的地区只更新版本等元数据。

以五原县为例。保留旧版文件 `150821-old.sqlite`，关闭使用它的程序。下载目标版的 `index.json` 和 `150821.delta.json` 到 `offline/` 文件夹，使用目标版的 [tools/offline.py](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/blob/main/tools/offline.py)。脚本仅需 Python 3.10 以上版本和标准库。完整 ZIP 内已含脚本和上述文件。

```sh
python3 tools/offline.py apply 150821-old.sqlite offline/150821.delta.json 150821-new.sqlite
python3 tools/offline.py verify 150821-new.sqlite offline/index.json
```

如果前版只提供 JSON，先将对应标签的仓库源码解压到 `../previous/`，用其中的 `data/manifest.json`、`data/full.json` 和 `data/villages.json` 建旧库，然后执行上面的命令。

```sh
python3 tools/offline.py bootstrap ../previous 150821 150821-old.sqlite
```

升级会核对地区、旧版本、原库内容、增量摘要与整包逻辑摘要。在临时目录写入并检查完整性后，才创建新的输出文件。文件系统需要支持硬链接。目标同名文件已存在、源库有待处理的日志、下载不完整或版本校验失败时，保留原库并报错。核验新库通过后再切换应用。请把业务数据单独保存，避免本地改动导致无法升级。

### 开发者接口

- `offline/index.json` 按六位地区代码索引。全库文件为 `offline/150821.sqlite`，增量为 `offline/150821.delta.json`。仓库源码中三者均位于 `docs/` 下。下载清单列有前后版源数据摘要、字段顺序、地区记录数和文件大小。
- `put` 为新增或修改的完整行，列顺序见清单的 `fields`。`remove` 仅列要移除的 `[scope, code]`。更新时同时替换 `meta`。`changes.mnFilled` 是已有记录补入蒙古文的行数，含在 `changes.modified` 内。增删行数描述分包变化，不能推断行政建制发生调整。
- `sha256`、`deltaSha256` 校验原始下载文件。`contentSha256` 校验按 `scope, code` 排序的全表和元数据，具体编码见脚本的 `encode` 与 `digest`。SQLite 库版本可能使文件头不同，跨系统重建以逻辑摘要为准。请从可信的同版发布渠道取得清单。

## 维护者复现

在新版本工作目录中，使用前一个已发布标签的源码目录生成基线。存入 `source/history/offline-base.json.gz` 的是前版分包字段和输入摘要。生成使用真实前版，切勿用改动中的数据代替。各地区增量在构建时逐一回放，单测还会逐库创建并升级旧版 SQLite。

```sh
python3 tools/offline.py baseline ../previous
python3 tools/build.py
python3 tools/build.py --check
python3 -m unittest discover -s tools -p test_offline.py
node tools/test-offline-viewer.mjs docs/offline.html
```

最后一项浏览器测试需要 Playwright 和 Chromium，可用 `CHROME_PATH` 指定浏览器。构建检查对提交的 SQLite 文件核验表结构、完整性、外键、元数据和全部记录，内容一致时保留原始文件头。另核对 ZIP 与单包字节及清单摘要。

许可见包内 LICENSE 和 LICENSE-MIT。地名库汇编按 ODbL 1.0 提供。© OpenStreetMap contributors，Wikidata（CC0），第三方原文及链接各依其来源。
