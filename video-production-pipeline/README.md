# 刘大胆剪辑引擎

[从根目录开始](../README.md) · [审片命令](docs/liu-dadan-film.md) · [可运行示例](episodes/liu-dadan-work-habits/README.md)

## 目录

```
src/
  components/      画面组件（一个文件一种画面，共 100+ 个）
  kit.ts           设计常量：颜色、字号、间距、缓动。改风格只改这里
  catalog.ts       历史组件索引。分镜先用 node scripts/find.mjs --all 查精选动作
  Episode.tsx      装配：把镜头按 manifest 串成一条片子
  Root.tsx         注册（由 gen-registry.mjs 生成，不要手改）
scripts/
  radar.mjs            选题雷达：抓 GitHub 趋势
  record.mjs           录屏：Playwright 录制真实界面
  shoot.mjs            截图：抓取真实页面
  tts*.mjs             语音合成
  voice-episode.mjs    一期节目的配音编排
  build-subtitles.mjs  时间轴 → SRT / ASS
  mix-audio.mjs        配音 + 配乐混音
  gen-registry.mjs     扫描组件，生成注册表和索引
  render-episode.mjs   渲染成片（支持 --only 单镜渲染）
  publish.mjs          发布文案生成（不自动发布）
docs/               补充文档
```

## 快速开始

```bash
npm ci
npm run studio        # 打开 Remotion 预览
```

### 单镜渲染

以下 `t3code` 为本机项目名示例，需先准备 manifest 和音画素材。改一个镜可以单独渲染。

```bash
node scripts/render-episode.mjs episodes/t3code --only s02
```

输出到 `episodes/<期号>/segments/s02.mp4`，音频自动从这一镜在全片里的起点切。

## 素材说明

下列资源需要在本机准备。精选镜头的无声预览另存于根目录的资产库。

- **字体**：思源黑体 / Noto Sans SC 四个字重，放到 `public/fonts/`
- **配乐**：放到 `public/music/`
- **录屏**：用 `scripts/record.mjs` 自己录

## 踩过的坑

- **Playwright 的 `recordVideo` + `deviceScaleFactor` 不能叠加**：会把界面挤到左上角，其余是灰块。要高清就用大 viewport（如 3200×2000）
- **Remotion 里视频用 `transform: scale` 放大，超出部分会被裁掉**：换窗口尺寸或 `objectPosition`
- **`gen-registry.mjs` 会重写 `Root.tsx`**：要改 Root 的模板，去改脚本里的字符串
- **`amix` 的 `normalize` 参数**：老 ffmpeg 不认，混完掉 9 dB
- **`TransitionSeries` 会缩短总时长**：音轨不要跟着裁，末尾留静音

## 许可

内部工具，按需取用。
