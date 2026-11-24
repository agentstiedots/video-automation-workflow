# 从原件到画面

素材、动效和剪辑的制作单位是一个完整叙事段。Harness² 的第 05 段讲清「群里说已关，后台为什么只认 R7」。在同一段里决定证据、视线和读屏时间。镜号留给制作定位。

[直接可用的制作提示词](../video-production-pipeline/skills/visual-production-prompt.md) · [素材 Skill](../video-production-pipeline/skills/03-material.md) · [装配 Skill](../video-production-pipeline/skills/05-assemble.md)

## 1. 用原件做粗剪

- 每段先写一句观众看完能回答的问题。定位能当场核实的原件、关键位置、前后状态和适用条件。从未裁切录屏、合同整页、日志原行、原始试验及实测旁白开始。
- 先用能拿到的原件剪粗剪。配音前用临时读稿估读屏时间，干声到位后锁定原旁白。看不懂因果时先修证据、取景和动作。能用原件直接讲清的段落，就有了一条可以检验后续动效的基线。
- GitHub 和 vibe coding 题材从本机录屏、官网、原始截图、输入和运行产物取证。缺拍摄角度时补录或裁切，原件之间不可见的交接和状态变化交给动画。
- 补实际可用的素材。网上找原图、视频和有出处的材质，本地补录或自制道具、界面和工作图。台账留下文件、原始定位、用途、使用依据和改动。区分实录、原件截取、按事实重建和氛围素材。若可能混淆，在实际画面内标明重建。 [BBC Accuracy](https://downloads.bbc.co.uk/guidelines/editorialguidelines/pdfs/Section_03_Accuracy.pdf)

## 2. 按对象找参考，按视线剪

查本地候选，再查创作者发布的完整作品。 找到关键动作后按 [取片与 10 fps 拆解](reference-video.md) 对照触发、停留和接点。用时间码记录前态、动作、后态、构图和出入点。以「气泡从发送者一侧出现」「点击失败格打开单次作答」「纸签被归档袋遮住」去找可借鉴的动作。基础模板能帮助试动作，本期原件试渲达到目标才采用；需要一整段连续动作时，用 Remotion 自制场景，源文件随短样归档。

先做关键构图，核对手机上第一眼看到的对象、字阶、材质、层次和邻段色调。每个主动作写清前态、触发、后态、阅读停留和下段接收。镜头优先让观众看到证据因何变化，动的幅度取决于要揭示的内容。切点依据读屏、旁白和下个视线落点，复核前、中、后帧。大标题配缩小录屏、独立说明卡、只换字或只推拉来撑场的画面直接退回取材。短标签、数据对照和原文停留要有明确用途。 [Murch 的剪辑优先级](https://bpb-us-w2.wpmucdn.com/portfolio.newschool.edu/dist/2/14941/files/2017/06/Murch-Walter-in-the-blink-of-an-eye-RULEofSIX-1tly3uz.pdf) · [Google 动效设计案例](https://design.google/library/making-motion-meaningful)

## 3. 实现并比较

- 用 Playwright 或系统录屏复现真实操作。核对原页、原始字段及数据。Remotion 用 Studio 检查全段，以 `useCurrentFrame`、`Sequence`、`interpolate` 或 `spring` 按帧控制画面。已有 HyperFrames 场景沿用可定位的 GSAP 时间轴并实测导入。音轨和字幕对同一实测时间轴，导出切点统一换算帧数。 [Remotion 逐帧确定性](https://www.remotion.dev/docs/flickering) · [Remotion Sequence](https://www.remotion.dev/docs/terminology/sequence)
- 先对关键失败点做一个可播放对照。A 用旧版或原件直剪，B 改一个影响理解的决策。锁定旁白、论点、证据、画幅和观看条件。阅读停留若正是待检变量，记下时长差异。用目标手机显示尺寸连看上段末尾、本段动作和下段首帧。当前版本已经解决的问题可直接复核。

## 4. 用脚本和外部 Agent 评审

两个完整段落准备好后，用[评审脚本](external-review.md)机检并生成匿名对照。脚本复核解码、原始干声、画幅帧率、片长，以及可重跑的事实。外部 Agent 用独立会话读取成品画面，按构图、动效、表达给版本选择、可见依据与时间码。抽帧只能验证可见状态与阅读层级，需连续播放或声音才能判断的项标证据不足。保留模型及答卷，机检、可复核事实、模型选择和剩余缺口正面列出。

美术看主次、字阶、色彩和材质，动效看对象状态和焦点怎么交接，表达看画面与原证据连得上，以及是否容易误读。把旧版失败、试改、实渲、评审实际结果和可复用边界回写[动效经验库](motion-experience.md)。需要定位抖动、音量或字幕对齐时，沿用相应脚本与可直接播放的证据。 [The Motion Awards 评审](https://2025.motionawards.com/faq/#judging) · [Google 动效原则](https://design.google/library/making-motion-meaningful)

**Harness² 第 05 段评审问题**　群里说了什么？后台哪条只收件，哪条实际生效？画面依据在哪里？答案回到原件核对，R8 是申请收件，R7 是状态生效。 [原始工单](../output/harness2/01-bones/v7/evidence/ticket-cases.json) · [审片记录](../output/harness2/06-review/scene-review/05-07-investigation-review.md)
