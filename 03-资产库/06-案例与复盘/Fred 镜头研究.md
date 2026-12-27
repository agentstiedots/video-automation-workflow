# FredTalk 原片动效拆解

从 FredTalk 的 10 条抖音原片按时间取样，共 1,093 帧。全片速览用定距采样，代表段落另外做了 29 组连续帧，每组间隔 0.25 秒，覆盖约 4 秒。取样覆盖财经、教程、产品测评、新闻和机制讲解。原片帧用于内部分析，成片和组件示例使用本地项目素材。

[每个采样时点、原片地址和图片清单](sources.json)

| 原片 | 连续帧 | 画面动作和剪辑判断 |
| --- | --- | --- |
| [本月 GitHub 九大新神级项目](https://www.douyin.com/video/7710439121986014514) | [19 秒](frames/github-motion-19.jpg) · [44 秒](frames/github-motion-44.jpg) · [50 秒](frames/github-motion-50.jpg) | 19 秒先让原文占视线，约 21 秒切到 “87” 和实际页面同屏。44 秒后列表锚在原位，当前行一条一条变亮。F041、F017、F069。 |
| [本周 AI 大事](https://www.douyin.com/video/7710643939136539904) | [9 秒](frames/weekly-motion-9.jpg) · [42 秒](frames/weekly-motion-42.jpg) | 世界模型实景先全幅，按键提示稍后进入，观众先看懂环境再看操作。42 秒段落保留主界面，在右侧替换当前任务状态。F002、F074、F075。 |
| [GPT6.2 做视频，这次到底行不行](https://www.douyin.com/video/7709379547157826851) | [11 秒](frames/model-test-motion-11.jpg) · [40 秒](frames/model-test-motion-40.jpg) · [144 秒](frames/model-test-motion-144.jpg) | 三列保持固定宽度，内容更新时位置不换。40 秒段落章节在左，相关原证据在右连续换。144 秒先给真实样片，再把耗时和静帧比例贴近来源。F038、F062、F048。 |
| [400 万播放的财经视频，全是 AI 剪的](https://www.douyin.com/video/7706884040703495451) | [7 秒](frames/finance-edit-motion-7.jpg) · [59 秒](frames/finance-edit-motion-59.jpg) · [145 秒](frames/finance-edit-motion-145.jpg) | 7 秒段落从地图、带纹理的柱图切到实景，再切人物关系。145 秒先展示曲线路径，再把它退到灰层，紫色短路径随后画出，两种路线最后共存。F044、F074、F053。 |
| [AI 一个月剪了 90 条视频](https://www.douyin.com/video/7707934332022787343) | [12 秒](frames/90-videos-motion-12.jpg) · [46 秒](frames/90-videos-motion-46.jpg) · [102 秒](frames/90-videos-motion-102.jpg) | 缩略图和数字一起累积，保留原样本证明数量。切选题时，上部流程不动，内容面板换成候选，随后才点选一行。F050、F061、F064。 |
| [Fred 自动剪辑 Skill 又升级了](https://www.douyin.com/video/7698024335008632106) | [12 秒](frames/component-update-motion-12.jpg) · [54 秒](frames/component-update-motion-54.jpg) · [112 秒](frames/component-update-motion-112.jpg) | 12 秒先把渲染结果放到代码旁，再把编号和示例一起切大。54 秒、112 秒把当前模板从全索引里提出来，其他模板退到上下文。F067、F070、F096。 |
| [Codex 超全教程](https://www.douyin.com/video/7704954966380743951) | [64 秒](frames/codex-guide-motion-64.jpg) · [147 秒](frames/codex-guide-motion-147.jpg) · [281 秒](frames/codex-guide-motion-281.jpg) | 菜单先在原位出现再挂局部注释。147 秒先让输入框可读，切回全界面时保持观众看过的操作区域。281 秒段落大部分时间稳定，只变相关行的标注。F013、F016、F019、F094。 |
| [市面上的 AI 工具到底分几类](https://www.douyin.com/video/7710035392921111842) | [16 秒](frames/ai-map-motion-16.jpg) · [85 秒](frames/ai-map-motion-85.jpg) · [170 秒](frames/ai-map-motion-170.jpg) | 先用全层级建立参照，随后只点亮对应层。输入句出现后，模型的预测条填入同一窗口。170 秒段落先让其他实例保持暗层，再拉出当前实例。F060、F043、F035。 |
| [黄仁勋热点一出，AI 两小时剪完深度分析](https://www.douyin.com/video/7708208439909961023) | [10 秒](frames/news-workflow-motion-10.jpg) · [47 秒](frames/news-workflow-motion-47.jpg) · [91 秒](frames/news-workflow-motion-91.jpg) | 时间戳跨镜延续，镜头由素材墙切到对话或工作进度。91 秒段落先给主样本和量，换重点时再把原样本降低对比。F035、F051、F091。 |
| [Anthropic IPO 账本拆解](https://www.douyin.com/video/7710041445779934464) | [12 秒](frames/ipo-motion-12.jpg) · [54 秒](frames/ipo-motion-54.jpg) · [114 秒](frames/ipo-motion-114.jpg) | 12 秒从文件切到共用坐标的收入和亏损柱，两条分时显现。54 秒数值落定后换到来源缩略图。114 秒用实物和文件交代交易，再交给两路关系。F043、F081、F054。 |

## 剪辑时先决定什么

- 先决定观众要读的是实物、界面上的一步操作、原文的一行，还是一个算出来的量。主素材占主面积，附注、数字和路径贴着它的信息位置。
- 先建立位置，再只改一件事。产品界面的背景固定，光标、选行、局部裁片或旁边的读数按旁白点动。动作完了留读。只有新内容进入画面或观察尺度发生变化时才切。
- 连接两个镜头时，锚定同一文件、同一数值、同一选中项或同一时间标记。前镜建立过的对象在后镜保持可辨，主体只有在换话题时才整体换。
- 图表给单位、来源和基准。机制图明确标为示意。需要验证时，回到真实录屏的回显原句。

[组件库与装配方法](../../../../video-production-pipeline/docs/fred-motion-library.md)

## Harness² 试剪

[15.2 秒试剪](../harness2-v7-fred-motion-handoff.mp4) · [六镜画面](handoff-contact.jpg) · [100 个模板的分组预览](remotion-previews/README.md)

| 镜头 | 模板 | 实物与画面变化 |
| --- | --- | --- |
| 1 | F004 | 本机终端分辨率内取横幅，保留经验文件的真实回显。 |
| 2 | F041 | 第二份账实录与原脚本金额 35.50 同屏，原始读数可回查。 |
| 3 | F052 | 把第一份账的原句裁片作为交接物件，移到第二份账的编辑输入。 |
| 4 | F024 | 归档内容和编辑输入在同一位置画出同一句，补一行中文释义。 |
| 5 | F030 | `harness2/demo.py` 的两条预设规则逐拍出现，左侧原表达式、右侧业务含义。 |
| 6 | F090 | 回到原实录，`cmp` 回显出现后才落下“一致”。 |

三段操作取自[本机终端录屏](../material/native-terminal/mac-terminal-window.mov)，时轴对齐加快版旁白 29.6667–44.8667 秒，直接沿用同区间的 8 条字幕。
