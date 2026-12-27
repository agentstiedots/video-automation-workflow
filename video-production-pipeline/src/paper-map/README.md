# 刘大胆 · 纸地图动效组件库

[打开可播放组件目录](preview.html)。按物件或动作筛选，播放、拖进度或在下方替换数据与动作时点。组件参数和样例统一维护在 [catalog.cjs](catalog.cjs)。

本库从两期正式发布用的本地定稿提炼，保留真实的叙事动作和 v17 的暖纸、角色与线条。组件预览是可改参数的重组演示。两期的完整画面、声音与证据素材留在各自档案中。 [本体与 README 定稿](../../../../output/ontology-vs-readme/README.md) · [Harness² 定稿](../../../../output/harness2/README.md) · [系列视觉规范](../../../video-automation-workflow/design.md)

## 按问题选画面

| 镜头要做的事 | 组件 | 更换内容时准备什么 |
| --- | --- | --- |
| 让观众第一眼认出两个方法 | `PaperTitleReveal` | 主题标题、书或说明材料名称、对照图的节点与边 |
| 展示记录粒度，解释为什么不能数行 | `PaperLedgerFold` | 同一个编号、2–5 行明细、原件核对出的计数 |
| 逐跳查证、调用函数、看执行结果 | `PaperGraphTrace` → `PaperActionReceipt` | 实际经过的关系及方向、函数名、真实回执 |
| 两组跑同一件事，再比较量值 | `PaperParallelRuns` → `PaperSharedRulers` | 同题条件、两组运行与结果、同单位的实测量值。确有共用函数时才传 `sharedAction` |
| 跟进两条实体路径，拉回揭晓交汇点 | `PaperRouteConvergence` | 起点、两个中转节点、共同地点和证据。要展示中断时提供观察到的后果 |
| 让观众看清真实截图或录屏的证据字段 | `PaperEvidenceFocus` | 本机原素材、它的裁切坐标和可读区。预览中的文字是排版示例 |
| 看目录扩大时什么改变、什么保持不变 | `PaperArchiveExpand` | 目录首尾规模和保持不变的证据。纸叠表示规模变化，精确数量读标签 |
| 看清原文和模型错答的冲突 | `PaperEvidenceCorrection` | 原文短引、模型实际回填和可核对的结论 |
| 区分接收与生效，再把规则交给下一步 | `PaperVerifiedHandoff` | 1–3 条真实或注明模拟的回执、选中编号、规则与核验结果 |
| 让资料的最后一次动作接签章片尾 | `PaperEnvelopeSignoff` | 1–3 张正在交付的纸、签章文字、署名和尾句 |

## 接入一段 OpenMotion 动画

1. 用 `node scripts/find.mjs "回执" --family=paper-map` 检索。先试 [预览页](preview.html) 中的样例，换成本期的证据，保留选用的 ID 和改动。
2. 按次序将 `stage.js`、`ontology.js`、`world.js`、`route-convergence.js`、`components.js` 放进 OpenMotion 工程的素材目录。HTML 用普通 `script` 加载；样例数据可从 `catalog.cjs` 复制到段落脚本。
3. 在 1280 × 720 逻辑画布上初始化一次 `createPaperMapMotion(canvas)`。用主合成的局部秒数画每一帧。工程仍可输出 1920 × 1080，画布以同一比例缩放。配音、字幕、拟音和渲染由当期工程时间轴负责。

```js
const motion = createPaperMapMotion(document.querySelector('#stage'));
const props = {
  title: '每次查询的平均输入',
  subtitle: '同一套测试题',
  unit: 'Token',
  values: [{label: '方案 A', value: 480}, {label: '方案 B', value: 360}],
};
const cues = {
  extend: [0.4, 1.9],
  values: [1.9, 2.2],
  difference: [2.6, 3.1],
};
function drawFrame(localSeconds) {
  motion.draw('PaperSharedRulers', props, localSeconds, {cues});
}
```

在 OpenMotion 的现有 paused GSAP timeline 中，用线性进度更新 `drawFrame` 所接收的局部时间。留出真实的旁白重音和证据停读区。输出前先无声连续看，再核对声音。工作台渲染的是可取帧的画面，播放按钮只负责本地预览时间。

### 几个接口约定

- `cues` 的值是局部秒数 `[开始, 结束]`，等时点表示立即触发。典型时序为账页 `unfold / gather / result`、图谱 `edge1 / edge2… / action`、回执 `arrive / contact / result`、并行执行 `run1 / run2 / result`、片尾 `fold / release / transfer / land / seal`。未提供时按源码里的样例时序。
- `PaperRouteConvergence` 沿用 v17 第 10 段的空间运动。设 `cues.route: [[新时点, 原时点], …]` 对齐过弯、落地和拉回等节拍，两个轴都按先后排列。普通路况省略 `impact`。有 `impact` 时才演出共同地点停运和双路中断。
- 图谱的 `from`、`to` 指向对象的 `id`。同类对象用同一 `type`，无关边传 `active: false` 保持灰色。可用 `labelAt: [x,y]` 移开重叠的标签。
- 实录焦点用已加载的本地 `HTMLVideoElement` 或 `HTMLImageElement`，`crop` 为原始像素 `[左, 上, 宽, 高]`。视频的播放、取帧和停留由主时间轴驱动。浏览器里的 JSON 试参用于数据与动作时点。
- 纸地图舞台的 `actor`、`graph`、`cut` 和纸道具可独立调用。常规组件可传 `background: false` 叠到现有画布，路线和签章保留自己的完整场景。

## 素材来源

- [stage.js](stage.js)、[world.js](world.js)、[ontology.js](ontology.js)来自 v17 的共用 Canvas 素材。保留刘大胆的二维像素和脚底投影。 [v17 工程说明](../../../../output/ontology-vs-readme/04-motion/v17-封面与片尾/TEMPLATE.md)
- [route-convergence.js](route-convergence.js)沿用已定稿的第 10 段摄影与支撑关系，把出发地、中转、工厂、回执和故障做成输入。[v17 实渲参考](../../../video-automation-workflow/docs/paper-map/ontology-v17-style-frames.jpg)
- Harness² 的两种证据动作按已发布版的合同错答和工单回执重组为纸地图版本。[Harness² 制作复盘](../../../../output/harness2/制作复盘.md)
