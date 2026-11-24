# 视频自动化工作流

提供从 GitHub 项目、论文或关键词到视频交付的制作技能、脚本和验收记录。[Harness² 03–05 为当前视觉基准](workflows/visual-reference.md)。核心形象从独立角色库按版本取用。 [像素角色母版](https://github.com/l17396917969-cell/video-pixel-mascot) · [动效、组件与素材](https://github.com/l17396917969-cell/video-motion-library)

| 步骤 | 可复用入口 |
| --- | --- |
| 骨架 | [选题与写稿技能](skills/02-script.md) · [骨架经验](workflows/bone-experience.md) |
| 视觉预案与素材 | [段落视觉工作流](workflows/visual-production.md) · [制作提示词](skills/visual-production-prompt.md) |
| 配音、字幕 | `scripts/voice-episode.mjs` 接 MiniMax。已有确认的配音可以和时间轴一起复用 |
| 装配、验收 | `scripts/pipeline.mjs` 运行素材检查、字幕、渲染和门禁 |
| 视频盲评 | [本机检查与外部评审](workflows/external-review.md) 支持 GPT‑6.2 Sol High，记录用量、耗时和估算成本 |
| 发布准备 | `scripts/publish.mjs` 生成平台文案，发布由创作者控制 |

## 本地运行

准备 Node 22+、FFmpeg 和三个私有仓库的访问权限。运行 `npm ci`、`npm run libraries`、`npm run smoke`。验证示例使用合成合同和本地生成的测试音频，输出到 `out/smoke/out.mp4`。`libraries.lock.json` 锁定实际来源，后续按已审片的版本更新。

新一期在 `episodes/<期号>/` 放入 `script.md`、`manifest.json`、`audio/timeline.json` 与引用的本地素材。运行 `npm run pipeline -- episodes/<期号>`。从首次命令生成的日志定位失败步骤，可指定 `--from <步骤>` 继续。选题调研、逐字稿、素材取证与角色编排由技能驱动。渲染脚本从已经确认的逐字稿、配音与画面清单开始。

使用 MiniMax 或 API 评审时按 `.env.example` 配置本机凭证。有已确认的声线时按配音技能复用已有 voice ID 与音轨。实际声线、语音文件、工作区密钥和创作者参考视频在本机管理。

## 混合渲染段落

用 Remotion 或 HyperFrames 将各段渲成同尺寸、同帧率的 MP4。HyperFrames 可使用 `npx --package=hyperframes@0.9.84 hyperframes render <项目目录> --fps 60 --output <片段.mp4>`。准备一份 JSON 清单并运行 `node scripts/assemble-sections.mjs <清单.json> <新成片.mp4>`。字幕由各画面源保留，音轨统一从原母带映射。脚本核对每段帧范围、输出帧数和解码。

清单使用 `{"fps":60,"width":1920,"height":1080,"audio":"voice.m4a","clips":[{"path":"opening.mp4","endFrame":886},{"path":"verified.mp4"},{"path":"tickets.mp4","startFrame":1196},{"path":"ending.mp4"}]}`。路径相对清单，右端点为开区间。已有 AAC 主音轨时直接复用码流。
