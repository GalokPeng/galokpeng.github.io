<a href="https://galok.cn/"><img src="home/brand/galok.svg" width="72" height="72" alt="Galok Logo"></a>

# Galok's Index

> 放弃对技术的执着，改向对知识的着迷

Galok's Index 是 Galok 的个人主页。这里收录我做的网站、写下的文章、日常使用的 Skills 和开源项目。首页用真实页面截图做预览，点进卡片就能访问对应项目。你可以在海景房里漫游，读一篇训练实验笔记，也可以带走一套做离线报告的工具。

[访问首页](https://galok.cn/) · [阅读文章](https://galok.cn/articles/) · [浏览个人 Skills](https://galok.cn/skills/) · [查看引用 Skills](https://galok.cn/skills/referenced/) · [浏览开源项目](https://galok.cn/open-source/)

[![Galok 首页的亚麻布染印 Logo，以及 World 和 Sea 的站点预览](docs/images/index.webp)](https://galok.cn/)

首页、文章、Skills 和开源页共用全屏颗粒背景。蓝色微粒沿着 [Galok 标志](home/brand/galok.svg) 的轮廓聚拢。首页宽屏布局把标志放在标题上方，窄屏布局将它移到标题右侧。鼠标经过或手指轻点时，附近的颗粒会旋开，再缓缓归位。标志随标题一起滚动，正文处的颗粒更淡。背景跟随明暗主题切换，启用「减少动态效果」时保持静止。

首页的两滴蓝色染料在水面上交锋，最后印在亚麻布上，洇成 Galok 的标志。网页用 HTML `picture` 静音循环播放第十三版，保留 13 秒原片，片尾用 0.6 秒从布面淡回开头。加载时先显示轻量水面图。启用「减少动态效果」时直接显示布面定帧，也可以用图上的「静态图」切换。

动画 AVIF 按 60 fps 导出。视口 ≤ 600 px 时使用 512 px 版（约 329 KB），更宽的触屏设备及 ≤ 900 px 的窗口使用 640 px 版。桌面按像素密度选择 960 或 1280 px 版。不支持 AVIF 时使用动画 WebP。有声原片仅存放在仓库中，首页不会下载 MP4。

[网页动画素材](home/ink/) · [第十三版有声原片（1080p / 60 fps，13 秒）](_masters/galok-ink-v13.mp4)

## 从哪里开始

| 入口 | 可以做什么 |
| --- | --- |
| [Galok's World](https://galok.cn/world/) | 以第一人称走进海景房，推窗看海，也可以出门驾船环岛。 |
| [Galok's Sea](https://galok.cn/sea/) | 在海上浮岛之间探索，看海水、昼夜、雷雨与星河变化。 |
| [文章](https://galok.cn/articles/) | 按日期阅读技术笔记。长文带章节目录，交互指南可在正文里查看图表、调整参数和下载案例数据。 |
| [AI 日报](https://galok.cn/ai-daily-report/) | 阅读中英文 AI 新闻、Agnes AI 补充的背景和每条新闻的原文。 |
| [Skills](https://galok.cn/skills/) | 在个人库下载可复用的 Skill 及配套文件，点「使用说明」查看用法。引用库另列收录工具及其来源。 |
| [开源](https://galok.cn/open-source/) | 从实景预览认识断层回声、LoveShare 和轻块桌面，进入源码仓库、部署指南、试玩或下载。 |

首页、文章、Skills 和开源项目共用中英文导航与深浅主题，支持手机、平板和桌面阅读。文章正文保留原稿语言。

## 中英文网址

原有中文网址保持不变，英文页面在原路径前加 `/en`，例如 [English homepage](https://galok.cn/en/) 和 [AI Daily Report](https://galok.cn/en/ai-daily-report/)。语言切换保留章节锚点。旧的 `?lang=en` 和 `#skills` 书签仍然可用。两种语言共用模板，Jekyll 构建时分别生成各自的正文、标题、摘要和规范网址，并在页面和站点地图互相标注语言版本。仅有中文正文的文章和体验页保留单一网址。

工作流根据同一份 `_daily/YYYY-MM-DD.md` 创建英文入口 `en/ai-daily-report/YYYY-MM-DD/index.html`。两版共用新闻来源、配图和编号。修订日报只需修改原稿。技能排行榜的基础数据在 `_data/ranking.json`，英文说明在 `_data/ranking_en.json`，网页版与离线版使用同一份数据。

## AI 日报

GitHub Pages 构建时根据 `_daily` 生成首页最新一期、相邻日报链接、[双语 RSS](https://galok.cn/ai-daily-report/feed.xml)（最近 30 期）和[站点地图](https://galok.cn/sitemap.xml)。首页和日报目录的更新时间随最新一期变化。实质性修订旧稿时，在文件头填写 `updated: "YYYY-MM-DD"`，保留原来的 `issue`。发布后工作流会核对线上链接、站点地图、RSS 和结构化数据。Google 实际收录情况以 Search Console 网址检查为准。

初次发布时若有至少两条已核实的报道，Agnes AI 会尝试为「今日看点」比较两到三条新闻。每篇都需匹配原文片段并通过双语复核。只有明确属于同一事件的新进展才链接最近两期中的相关报道。缺少证据或接口超时时，保留已核实的报道，略过看点。补稿保留已发布的看点与编号。

[AI Daily Report](.github/workflows/ai-daily-report.yml) 使用北京时间（Asia/Shanghai）。每天计划在 08:17 首次运行，至 10:47 每半小时检查一次，之后从 11:17 至 22:17 每小时检查一次。GitHub 可能延迟或跳过定时任务。每次检查读取 `main` 的最新内容，当天稿件和配图已齐全时不会再次调用 AI。也可以在 GitHub Actions 手动运行。仓库的 Actions Secrets 使用 `FREEAI_API_KEY` 和 `AGNES_API_KEY`。更新密钥时只需修改对应的 Secret。

- 每期目标为 5 条不同的 AI 新闻，每家媒体最多 1 条。[选稿脚本](_automation/sources.py) 从 38 家媒体和高校新闻机构的官方订阅源筛选近 48 小时的报道，排除最近七期已收录的链接。订阅摘要过短时，从同一机构的原文页面提取公开段落。优先检查不同来源，每批最多核对 4 篇，并对照最近两期的标题排查重复事件。
- [生成脚本](_automation/daily.py) 优先调用 Agnes AI 撰写中英文摘要、补充背景并复核两种语言的内容。程序核对原文片段，并检查每条报道的原文链接。自动核对可能遗漏错误，读者可从媒体链接查看原文。
- 撰写和复核请求失败时可使用 FreeAI 备用线路，先用 `auto/coding:free`，再用 `auto/chat:free`。补充内容始终由 Agnes AI 生成。未通过核对的内容不会交给备用模型重新判定。
- 每天最多发布一期，保存在 `_daily/YYYY-MM-DD.md`。不足 5 条时继续分批核对候选报道。候选用尽、核对时间到或接口中断时，先发布已通过核对的稿件。没有合格稿件时不会创建空白日报。当天后续检查会继续补充不足 5 条的日报，保留已有正文、编号和配图。达到目标后保留最后一批通过核对的全部报道，只重试缺失的配图。需要更正时直接修改对应的 Markdown，标题也要同步更新文件头的 `stories`。
- [配图脚本](_automation/illustrate.py) 用 Agnes Image 2.5 Flash 为每条新闻生成一张无字插画。配图只在单期日报正文显示，适配桌面和手机，中英文共用同一张图。日报列表只显示文字。ImageMagick 导出 1152 × 648 的 WebP，Tesseract 检查中英文和数字。检测到疑似文字时用另一种尺寸复查。两次都识别出相同字符时重新生成，否则交给 Agnes 视觉模型复核。每轮最多尝试三次，缺图时保留报道，下次运行只补缺图。自动检查可能漏掉细小或变形的字符。
- GitHub Pages 从 `main` 分支构建。工作流将当期 Markdown 与 `ai-daily-report/images/YYYY-MM-DD/` 下的配图一起提交，主动请求构建并检查新页面。更新本地分支前可运行 `git pull --ff-only` 接收自动提交。

在仓库根目录运行 `python3 -m unittest discover -s _automation` 即可离线测试选稿与生成规则，无需 API 密钥。

| [Ladder 实验指南](https://galok.cn/articles/ladder-experiments/) | [HTML 报告仪表盘](https://galok.cn/skills/html-report-dashboard.zip) |
| --- | --- |
| [![文章中的目录和五档模型分差图](docs/images/reader.webp)](https://galok.cn/articles/ladder-experiments/) | [![个人 Skill 卡片上的报告示例、ZIP 下载和使用说明](docs/images/report-skill.webp)](https://galok.cn/skills/) |

## Skill 列表

### 个人 Skill

点击名称可阅读使用说明，ZIP 包含完整的 Skill 和配套文件。

| Skill | 用途 | 下载 |
| --- | --- | --- |
| [Windows 桌面操作](skills/_sources/desktop-computer-use/SKILL.md) | 在已授权的 Windows 应用间切换、批量填写表单并核对结果。ZIP 内含 Desktop MCP 0.5.0 服务、驱动、Skill 和中文接入说明。 | [ZIP](https://galok.cn/skills/desktop-computer-use.zip) |
| [Cloudflare 卡密文件领取](skills/_sources/cloudflare-file-claims/SKILL.md) | 在自有域名发放小文件。一次性卡密兑换后可复制直链，每个文件独立设置下载次数。 | [ZIP](https://galok.cn/skills/cloudflare-file-claims.zip) |
| [移动应用交付](skills/_sources/mobile-app-delivery/SKILL.md) | 构建 Android APK 或 iOS IPA，核对签名、升级兼容性和设备安装结果。 | [ZIP](https://galok.cn/skills/mobile-app-delivery.zip) |
| [网页数据采集](skills/_sources/web-data-collection/SKILL.md) | 从网页、API 和存档采集带来源的数据，按月去重抽样并检查缺口。 | [ZIP](https://galok.cn/skills/web-data-collection.zip) |
| [动画创作工坊](skills/_sources/craft-animation/SKILL.md) | 从分镜、动作和声音同步到逐帧调整，导出可在网页循环播放的动画。 | [ZIP](https://galok.cn/skills/craft-animation.zip) |
| [网页交互桌面](skills/_sources/build-browser-desktop/SKILL.md) | 把桌面软件做成可在浏览器试用的交互演示，附色卡画板示例。 | [ZIP](https://galok.cn/skills/build-browser-desktop.zip) |
| [软件产品全链路交付](skills/_sources/ship-software-product/SKILL.md) | 规划开发、测试、打包和上线，核对发布附件、安装包与商店送审材料。 | [ZIP](https://galok.cn/skills/ship-software-product.zip) |
| [HTML 报告仪表盘](skills/_sources/html-report-dashboard/SKILL.md) | 制作可离线阅读的交互报告，从汇总图表下钻到原始记录。 | [ZIP](https://galok.cn/skills/html-report-dashboard.zip) |

### 引用 Skill

以下条目均来自 OpenAI。名称链接到上游源码或官方说明，收录了下载包的条目另附 ZIP。

| Skill | 用途 | 下载 |
| --- | --- | --- |
| [Skill Creator](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431/skills/.system/skill-creator) | 创建 Skill 目录、生成界面信息并校验格式。 | [ZIP](https://galok.cn/skills/skill-creator.zip) |
| [文档编辑](https://help.openai.com/en/articles/20001278-creating-and-editing-documents-spreadsheets-and-presentations-with-chatgpt-work) | 起草、修订 Word 文档并逐页检查排版。 | — |
| [PDF 工具](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/pdf) | 提取文本和表格、填表、渲染页面。 | [ZIP](https://galok.cn/skills/pdf.zip) |
| [演示文稿](https://help.openai.com/en/articles/20001605-creating-and-collaborating-on-slides-in-chatgpt) | 制作可编辑幻灯片，检查图表、备注和导出版式。 | [ZIP](https://galok.cn/skills/presentations.zip) |
| [电子表格](https://help.openai.com/en/articles/20001278-creating-and-editing-documents-spreadsheets-and-presentations-with-chatgpt-work) | 创建工作簿、公式和图表，交付到 Excel 或 Google 表格。 | [ZIP](https://galok.cn/skills/spreadsheets.zip) |
| [Excel 实时编辑](https://help.openai.com/en/articles/20001063-chatgpt-for-excel-and-google-sheets) | 通过加载项编辑已打开的工作簿。 | [ZIP](https://galok.cn/skills/excel-live-control.zip) |
| [图像生成](https://github.com/openai/codex/tree/a1604a8c0554c09c1be45e5a121bb1889b4d9a50/codex-rs/skills/src/assets/samples/imagegen) | 根据描述或参考图生成、编辑位图。 | [ZIP](https://galok.cn/skills/imagegen.zip) |
| [交互可视化](https://learn.chatgpt.com/docs/visualizations) | 通过交互图表、地图和模拟比较数据。 | — |
| [模板创建](https://help.openai.com/en/articles/20001278-creating-and-editing-documents-spreadsheets-and-presentations-with-chatgpt-work) | 从文档、工作簿或幻灯片中提取可复用模板。 | — |
| [Windows 桌面操作](https://help.openai.com/en/articles/20001510-manage-browser-and-computer-use-in-your-enterprise-workspace) | 读取 Windows 窗口，操作获准使用的应用。 | — |

## 给站点添加内容

仓库中的维护 Skills 放在 `.agents/skills/`。在这个仓库里使用 Agent 时，可以直接提供网址、文档或压缩包，并点名对应的 Skill。

增删或改名时，同步更新 [Skills 页面清单](skills/catalog.json) 和上面的 [Skill 列表](#skill-列表)。

| 要做的事 | 调用示例 | 维护位置 |
| --- | --- | --- |
| 首页添加站点 | 「用 `$add-index-site` 把这个网址加到首页，并制作预览。」 | `_includes/home.html` 中的站点卡和 `home/previews/`。[站点上架流程](.agents/skills/add-index-site/SKILL.md) |
| 个人库添加或更新 Skill | 「用 `$add-personal-skill` 上架这个 ZIP，附中英文简介和使用说明。」 | `skills/catalog.json`、下载包、封面和 `skills/_sources/`。[个人 Skill 上架流程](.agents/skills/add-personal-skill/SKILL.md) |
| 发布完整 HTML 文章 | 「用 `$import-html-article` 完整迁入这份报告，核对全文、图表和交互。」 | `_posts/` 和文章专属资源。[HTML 文章迁移流程](.agents/skills/import-html-article/SKILL.md) |
| 维护引用 Skill | 「用 `$maintain-galok-content` 收录这个上游 Skill，并标注来源。」 | [站点维护说明](.agents/skills/maintain-galok-content/SKILL.md)与[下载清单字段](skills/README.md) |
| 收录开源项目 | 「用 `$maintain-galok-content` 把这个仓库添加到开源页。」 | [项目清单](_data/open_source.yml)和[新增示例](#添加开源项目) |

### 添加开源项目

在 [`_data/open_source.yml`](_data/open_source.yml) 末尾追加一项。页面按清单顺序显示，最小条目只需项目名、双语简介和仓库地址。中英文项目名相同时可以省略 `name_en`。

```yaml
- name: 示例工具
  name_en: Example Tool
  description: 把一份书签导出为可搜索的网页。
  description_en: Export bookmarks as a searchable web page.
  repository: https://github.com/OWNER/REPO
```

需要预览时，将项目实景截图放进 [`open-source/previews/`](open-source/previews/)，在同一条目下加上以下可选字段。两行分类、技术栈、图片和操作入口都可以独立省略。用了其他项目的图片时，在[预览素材说明](open-source/previews/NOTICE.txt)记录来源和授权。

```yaml
  category: 书签工具
  category_en: Bookmark tool
  preview: example-tool.webp
  stack: [TypeScript, SQLite]
  action:
    url: https://github.com/OWNER/REPO/releases
    label: 下载应用
    label_en: Download app
```

将想重点展示的项目移到清单首位并设为 `featured: true`，它会在宽屏占据整行。提交前在本地打开 `/open-source/`，切到英文，点一次源码和操作入口。

### 发布 Markdown 文章

在 `_posts/` 新建 `YYYY-MM-DD-short-title.md`。文件名末段会成为稳定地址 `/articles/short-title/`。

```markdown
---
title: "文章标题"
description: "一两句介绍文章内容。"
---

正文从这里开始。

## 第一节

这里可以使用列表、表格、链接和围栏代码块。
```

英文界面的标题和摘要用 `title_en`、`description_en`。英文正文可加 `language: en`。需要列表封面时，把图片放在 `articles/`，在文件头填写 `cover: /articles/文件名.webp`。发布后 Jekyll 会更新正文页、文章列表、首页最近三篇和站点地图，两节及以上的普通文章会从二级标题生成目录。

### 文章首屏动画

从文章列表打开 [Ladder 实验指南](https://galok.cn/articles/ladder-experiments/) 或 [LoRA / SFT 训练实战](https://galok.cn/articles/lora-sft-training/)，首屏会按段播放 HTML Canvas 动画、中文语音和短字幕。取消「连续播放」后，每段结束会停留在最后一帧。下滑阅读原文时自动暂停，也可以从「阅读本段原文」跳到对应章节。浏览器限制声音时点扬声器开启解说。启用「减少动态效果」后由读者手动开始，并按句切换定帧。

在文章头部设置 `lesson: ladder` 这样的标识，会加载 [播放器模板](_includes/lesson.html) 和 [对应的分镜与音轨](articles/lessons/)。以 Ladder 为例，`ladder.js` 负责绘制，`ladder.mp3` 是本地合成的中文解说，`ladder-cues.js` 记录每段的绘图函数名、正文锚点、标题，以及每句结束时的累计秒数和字幕。普通 Markdown 的 `section` 也可以填写从 1 开始的二级标题序号。改动原文时应一并核对分镜、配音和时间点。没有配置动画的文章沿用文字阅读页。

## 全站访问统计

页脚显示总浏览量和估算访客数。首页、文章、Skills、开源、World 和 Sea 共用同一组数据。两个沉浸场景只计数，画面里不增加页脚。其他子域名和外部站点单独管理。

- **总浏览量**按在前台打开的页面计数。刷新会增加一次，切换语言、主题、页内跳转和从浏览器往返缓存恢复页面不会增加。
- **访客数**按浏览器估算。浏览器在本地保存 `galok.index.counted` 标记，清除站点数据、换浏览器或设备都可能重复计数。禁用本地存储时只计浏览量。启用 DNT 或 GPC 时只读取汇总值。
- [统计脚本](home/traffic.js) 仅在 `https://galok.cn` 顶层页面启用。请求不带 Cookie、页面路径或查询参数。统计服务只保存两个累计数字，不保存访客明细。网络异常时页脚隐藏数字。

[Cloudflare Worker](_traffic/worker.js) 仅处理 [统计接口](https://galok.cn/api/site-totals)，使用一个 SQLite Durable Object 持久化计数。GET 只读。GitHub Pages 发布前端，修改统计后端需单独部署，沿用现有 Worker 名称、对象类和实例名以保留累计数据。

在仓库根目录运行 `npx wrangler dev --local --config _traffic/wrangler.toml --port 8974`，另开终端执行 `node --test _traffic/test.mjs`。测试只写本地数据。部署后端使用 `npx wrangler deploy --config _traffic/wrangler.toml`。

## 本地预览与部署

项目使用 Jekyll、原生 HTML/CSS/JavaScript 和 GitHub Pages。安装 Ruby 和 Bundler 后，在仓库根目录运行：

```sh
bundle install
bundle exec jekyll serve
```

打开 [本地预览](http://localhost:4000/)。共用导航在 `_layouts/index-shell.html`，文章模板在 `_layouts/reading.html`。推送到 `main` 后，GitHub Pages 从仓库根目录构建并发布到 [galok.cn](https://galok.cn/)。

海景房源码在 `villa/`，生成的静态文件在 `world/`。修改住宅后，在 `villa/` 运行 `npm ci`、`npm run build:pages`，并提交源码与构建产物。[住宅开发说明](villa/README.md) · [海上浮岛开发说明](sea/README.md)
