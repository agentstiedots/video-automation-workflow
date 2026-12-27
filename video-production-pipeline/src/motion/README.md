# Remotion 段内动效库

在 `video-production-pipeline` 运行 `npm run studio`，预览左栏的 `MotionStudies`。用 `node scripts/find.mjs --legacy 路径` 或 `node scripts/find.mjs --legacy --family=motion` 检索。动作直接用于段落的 Remotion 源码，单独的预览值不会进入整片 manifest。

| Studio 预览 | 可复用动作 | 参考与边界 |
| --- | --- | --- |
| `MotionContactTrace` | `ContactTrace` 从 SVG 路径长出笔迹，笔尖跟随同一进度。`pointOnTrace` 用同一套坐标把物件送到笔画的终点。 | 陈与小金《如何更有野心》1:44–1:47。适用于连接、加工或打开通路。 |
| `MotionSourceFocus` | `SourceFocus` 从真实录屏裁出可读字段，在遮罩揭开后停读。段落可以把整个取景移到前景。 | 陈与小金的固定原文与 FredTalk 的对照切焦。可给不同录屏设置原始尺寸、裁切矩形、时间点。 |
| `MotionMetricTurn` | `MetricTurn` 在同一坐标翻出两个实测状态。 | FredTalk 的数字和来源同框。传入前后真实值与逐帧进度，适合结果切换。 |
| `MotionEvidenceDock` | `EvidenceDock` 从接收物边缘展开回执，写清核对双方和实际判定。可把 `SourceFocus` 或原件截图作为证据插入。 | Harness² 04 槽位回执。适用于主动作之后补充可定位的证据。若操作过程本身作证，保留实录主镜头。 |

[原片定位与三种动效在 04 中的使用](../../../output/harness2-archive/04-motion/04-path-handoff/README.md)

## 动效组合 · 交接、改变和核验

| 画面发生的事 | 可直接使用的组件 | 随题更换的输入 |
| --- | --- | --- |
| 交接物进入下一步，接触后出现新的通路。 | 用 `ContactTrace` 将笔尖与路径绑定。 | 新的物件、接触时间、路径坐标、笔尖或工具。 |
| 受影响物件沿着已画出的路径走到目标，目标状态随后改变。 | 用 `pointOnTrace` 算物件的位置，走完后用 `MetricTurn` 在原坐标切换实测值。 | 物件、行进起止帧、真实前后值。 |
| 动作落稳后，接收物旁出现真实核验回执。 | 用 `EvidenceDock` 从相邻边缘揭开。通过 `evidence` 放入 `SourceFocus` 等证据。 | 核对对象、限定范围的判定、接收物边缘、回显素材与留读时长。 |

母场景负责构图、回执宽度和出现时机。`operands` 按来源、接收对象传入，接收对象显示在 `anchor` 指定的一边。`progress` 从 0 到 1。`evidence` 可放原始截屏或回显，原始素材和画面短译各自留在对应层。`SourceFocus` 的裁切用原视频像素，起止帧按当前合成帧率换算。以下为 30 fps 示例的完整回执，`progress` 用该段的逐帧进度。

```tsx
<EvidenceDock
  operands={['第一份账归档', '第二题试改输入']}
  finding="文件一致"
  anchor="right"
  progress={progress}
  evidence={<SourceFocus
    src={staticFile('episodes/harness2/fred-full/native-verify.mp4')}
    crop={{sourceWidth: 1060, sourceHeight: 168, left: 14, top: 109, width: 559, height: 55}}
    startFrame={57} holdFrame={0} reveal={1}
  />}
/>
```

`MotionEvidenceDock` 的默认预览使用 04 的真实回显。也可为预览传入不同的 `operands`、`finding`、`object`、`anchor`，以 `showRecording: false` 做无实录的布局试渲。
