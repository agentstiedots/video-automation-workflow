# 看板（本地服务）

四个页面，对应流水线上四个「人要看」的时刻：

| 页 | 地址 | 看什么 |
| --- | --- | --- |
| 素材库 | `#/library` | 107 个 Remotion 组件，做片之前先在这里挑镜头，不要在脑子里想 |
| 验收台 | `#/review` | 七步流程，每步点通过 / 打回，结论写进 `episodes/<期号>/review.json` |
| 完整稿 | `#/doc` | `episodes/<期号>/script.md` 原样渲染，通读用 |
| 分镜稿 | `#/shots` | `episodes/<期号>/shots.md`，**含真实素材缩略图** |
| 素材预案 | `#/assets` | `assets.md`：素材验收单，逐镜覆盖 + 缺口 |
| 动效规格 | `#/motion` | `motion.md`：每镜的因→果、转场表 |
| **素材预览** | `#/materials` | **看图**：16 个文件缩略图 + 27 镜覆盖，点开看原图/放视频 |

文稿几页都直读文件，改完刷新就生效，不经过构建——`script.md` / `shots.md` / `assets.md` / `motion.md` 是唯一真源。
`素材预览` 读的是 `asset-report.json`（`node scripts/check-assets.mjs episodes/<期号>` 生成），所以永远和检查结果一致。

## 跑起来

```bash
npm run studio:library
# → http://127.0.0.1:5180
```

## 能干什么

- **搜**：按 id / 名字 / 描述 / 用途搜（例：「终端」「对比」「recording」）
- **按标签筛**：标签按使用频次排序，`recording 6` 表示有 6 个组件的 `use` 里带 recording
- **悬停播放**：卡片默认停在第 45 帧，鼠标移上去才开始播（避免 107 个播放器同时跑）
- **点开看大图**：右边是 props JSON 编辑器，改完点「应用」立刻重渲
- 组件的说明和用途直接来自 `src/catalog.ts`，一份数据两处用

## 为什么需要它

这一期踩的坑：分镜表里写「T126」，脑子里以为知道它长什么样，渲出来才发现推错了地方、拍到了空状态。
**看一眼比想十分钟便宜。**

## 示例数据是怎么来的

107 个组件里绝大多数 required props 是数组/对象，不给值直接崩（`T06Cards` 读 `items.map` 抛 TypeError）。
所以有个生成器从 `Props` 类型签名推默认值：

```bash
node studio/scripts/gen-samples.mjs   # 重新生成 studio/src/samples.ts
```

规则：`string` → 占位文案（按字段名猜语义，`title`/`label`/`command` 各不相同）、`string[]` → 三项、
`{...}[]` → 两个对象、元组数组 `[A,B][]` → 两个元组、`'a' | 'b'` → 取第一个字面量。

**加新组件后要重跑一次**，否则新组件在库里是空的。

## 分镜稿里的图

`shots.md` 里可以写 `![说明](/shots/002/xxx.png)`，渲染成带说明的图，路径相对 `public/`。
素材统一由 `scripts/pad-shots.mjs` 垫成 1920×1080——Remotion 里图片组件都是 `objectFit: cover`，不垫会裁掉宽图两端。

## 结构

```
studio/
  vite.config.ts          root=studio，publicDir 指回 ../public（组件用 staticFile 取图）
  index.html              字体 @font-face（Noto Sans SC 四个字重）
  src/App.tsx             搜索 / 标签 / 懒加载卡片 / 详情弹窗
  src/samples.ts          生成物，勿手改
  scripts/gen-samples.mjs 从 Props 类型生成示例
```

依赖装在主仓库的 `node_modules` 里（`@remotion/player` 必须与 `remotion` 同版本 4.0.544），
`studio/` 自己不装包——两份 remotion 会让 `useCurrentFrame` 读不到 Player 的 context。
