# 蒙汉地名标牌

[打开标牌工具](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/signs.html) · [试排永星村](https://tsogdelgerbalnuud.github.io/inner-mongolia-divisions/signs.html#code=150821402204) · [离线单文件](https://github.com/TsogdelgerBalnuud/inner-mongolia-divisions/releases/download/v3.0.0/signs.html)

给编辑、设计师和核对地名的人做排版样稿。页面可离线检索和导出，无需登录。外部资料链接需要联网。制作实物前请向当地有关部门确认现行名称、蒙古文用字及安装规格。

## 操作

1. 输入中文、传统蒙古文或代码。可输入“**五原县 永星村**”分开查找所属地区和村名。重名时点选相应的上级和代码。
2. 查看名称下的来源链接，展开“查看出处与用字说明”。确认是所需地区、年份、地名和通名。资料中有“嘎查村”、机构名等不同范围的写法时尤其要核对。
3. 选择松青、象牙白或靛蓝，可取消边框。提供 240 × 450 毫米竖牌、180 × 500 毫米长牌和 210 × 297 毫米 A4 打样。
4. 下载 **SVG** 后可在矢量软件中编辑轮廓，也可下载 **PDF** 实际尺寸打印。两者共用预览中的轮廓，印刷端无需安装字体。改名请回到页面重新选择。PDF 使用 RGB 颜色，未预留裁切出血。批量制作前可先打样。

## 哪些名称能生成

| 数据来源 | 允许排版的范围 |
| --- | --- |
| [乡级以上名录](data/full.json) | 中文截至 2026-06-30。蒙古文按项目选用稿，主要依据须有公开链接，排除仅内部参考或缺公开全称的名称。来源原字不同的，在说明中另列。 |
| [村居历史资料](data/villages.json) | 2023-06-30 统计归属，蒙古文用例按各自日期。仅用有公开链接的“含通名”参考，中文取该参考里的地名。排除带“村委会社区”“嘎查社区”等范围不符的用称。 |

本版共可排版 1,688 项，其中乡级以上 1,131 项、村居 557 项。另有 7 条含通名参考因用字或历史归属待复核而暂停导出，数据中标有 `signHold` 或 `imeReason`。

仅有专名、分场名、社区名参考或没有蒙古文的条目保留查询，说明暂不可排版的原因。不会补译村委会等机构名称。统计代码与最新归属须分别确认。例如，永星村样稿保留统计上级供追溯，不能据此推断荣丰办事处的现状。资料取舍见[乡级以上来源](SOURCES.md)、[村居核对](VILLAGES.md)。

## 文字和许可

传统蒙古文取自项目收录的 Unicode 字符串。检索时可以忽略变体选择符和空白，排版使用原串。HarfBuzz 按蒙古文脚本整串排形，连写和变体选择在转为路径前完成。字形随整行旋转，自上而下阅读。长名根据可用高度在普通词间空格处分为两栏，从左向右读，保留词内分隔符及窄不换行空格。汉字直立排列。

| 字形 | 上游、版本与许可 |
| --- | --- |
| 蒙古文 | [Noto Sans Mongolian](assets/README.md) 3.002，随项目附带字体和 [SIL OFL 1.1](assets/OFL.txt) |
| 中文 | [Noto Sans CJK SC Medium 2.004](https://github.com/notofonts/noto-cjk/blob/Sans2.004/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Medium.otf) · [上游许可](https://github.com/notofonts/noto-cjk/blob/Sans2.004/LICENSE) · [版权与许可](assets/OFL-CJK.txt) |

字形表仅保留排版所需轮廓，按 SIL OFL 1.1 提供。导出文件的描述字段保留地名、代码、用例来源和项目版本。数据、代码与第三方内容按各自的[许可](LICENSE)使用。

## 维护

日常构建、离线使用和持续集成只读取已提交的 [字形表](assets/sign-outlines.json)，无需联网或安装字体软件。增加新的可排版文字时，缺字检查会报告首个代码。刷新脚本直接读取 `source/15*.json`、`source/references/local-mn.json` 和 `source/references/village-mn.json`。源数据调整后请先更新字形表，再运行完整构建。

以下命令只在需要更新轮廓时运行。重建参考版本为 HarfBuzz 12.3.0 的 `hb-shape` 和 Python fontTools 4.63.0。请将中文 OTF 保存在仓库之外。脚本核对 SHA-256，期望值为 `ca094f6b0001fb048ca39ddd797a0cdb0179e1e55c6561e111c49c3e6a61d7b7`。

```sh
curl -fL https://raw.githubusercontent.com/notofonts/noto-cjk/Sans2.004/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Medium.otf -o /tmp/NotoSansCJKsc-Medium.otf
python3 tools/sign-outlines.py /tmp/NotoSansCJKsc-Medium.otf
python3 tools/build.py
python3 tools/build.py --check
python3 -m unittest discover -s tools
node tools/test-signs.cjs
```

可选浏览器测试使用 Playwright，检查离线检索、手机布局、歧义拦截和实际下载。

```sh
node tools/test-signs-viewer.mjs docs/signs.html /tmp/sign-samples
```
