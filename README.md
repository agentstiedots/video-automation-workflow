# 刘大胆 · AI 视频剪辑工作流

[剪辑台](01-工作流/README.md) · [Codex 技能](.agents/skills/liu-dadan-film/SKILL.md) · [制作与审片指南](video-production-pipeline/docs/liu-dadan-film.md) · [资产库](03-资产库/README.md)

从一个有原件可查的问题出发，先试剪最容易让人看错的动作，再做整片。新项目请从仓库根目录打开 Codex。交付和发布分开处理，工具只准备发布文件。

## 第一次使用

使用支持符号链接的 Git 工作区。以下命令在仓库根目录执行。先准备 Node.js 22.12+、Python 3.11+、FFmpeg 和 ffprobe。基础审片只需 NumPy。要跑下方完整示例，再安装 Pillow 和 SoundFile。

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install numpy Pillow soundfile
npm ci --prefix video-production-pipeline
node video-production-pipeline/scripts/find.mjs --all
python3 video-production-pipeline/scripts/test-film-check.py -v
```

找到 4 个精选镜头并通过 8 项测试后，可在本机打开 [镜头库.html](03-资产库/03-模型与镜头/精选组件/镜头库.html) 循环查看。GitHub 网页只显示源码。用 `--legacy --all` 可查历史组件。

**先跑一条片子**　按[第 81 个人](video-production-pipeline/episodes/liu-dadan-work-habits/README.md)的命令，从年会预算交互页开始，抓取页面、渲染 10 镜竖片、生成审片页和静音小屏版。示例在 macOS 上使用桌面 Chrome 和 `~/Library/Fonts/SourceHanSansCN-{Bold,Medium,Heavy}.otf`，附带本地拟音，无需 API 密钥。重跑会覆盖同名示例输出。

**开自己的项目**　把 `my-episode` 换成新片名。

```sh
P=video-production-pipeline/episodes/my-episode
S=video-production-pipeline/scripts
python3 "$S/film.py" new "$P/plan.json"
node "$S/find.mjs" "前景遮挡换机位"
```

填写分镜计划，给每项来源写明文件、时码和可证范围。帧从 0 开始，出帧不计入本镜。用 `python3 "$S/film.py" plan "$P/plan.json"` 检查时间线与原件。试剪后按[审片命令](video-production-pipeline/docs/liu-dadan-film.md)核验音画、字幕和动作。技术核验通过后仍需原速复看和独立审片。

## 工具和案例

| 制作环节 | 入口 |
| --- | --- |
| 选题、证据和分镜 | [选题与分镜工作页](video-production-pipeline/templates/企业软件拆解/选题与分镜.md) · [企业软件拆解](video-production-pipeline/templates/企业软件拆解/README.md) |
| 口播、跟读和分段拼接 | [大胆口播](大胆口播/使用说明.md) 附 Apple Silicon Mac 源码、测试和 14 段示例稿 · [配音工具](voice/) |
| 录屏和镜头 | [Playwright 录屏](video-production-pipeline/scripts/record.mjs) · [Blender、Three.js、OpenCV 与 Remotion 四种动作](03-资产库/03-模型与镜头/精选组件/README.md) |
| 渲染、字幕和混音 | [引擎](video-production-pipeline/README.md) · [按帧拼接多段](video-production-pipeline/scripts/assemble-sections.mjs) · [字幕](video-production-pipeline/scripts/build-subtitles.mjs) · [调整音乐分轨](video-production-pipeline/templates/企业软件拆解/mix.py) |
| 试剪和复盘 | [一张订单](video-production-pipeline/episodes/liu-dadan-order-study/README.md) 提供计划与源码，原片和旁白需自备 · [审片表](03-资产库/01-规则与模板/审片检查表.xlsx) · [历史复盘](03-资产库/06-案例与复盘/) |
| 交付 | [三种比例封面](video-production-pipeline/templates/企业软件拆解/cover.cjs) · [发布文案](video-production-pipeline/scripts/publish.mjs) · [更新本地作品目录](01-工作流/制作工具/更新作品目录.py) |

Remotion 预览用 `npm run studio --prefix video-production-pipeline`，组件工作台用 `npm run studio:library --prefix video-production-pipeline`。封面脚本另需 Puppeteer、本机 Chrome 和思源黑体 Heavy。不同镜头按需准备 Blender、OpenCV 或专用字体。

## 文件边界

- 每期制作源放在 `video-production-pipeline/episodes/<期名>/`，过程文件放在 `output/<期名>-archive/`，交付放在 `output/<期名>/`。本地作品目录按需生成。
- 仓库保留程序、模板、案例源码、自制拟音和精选镜头需要的演示素材。个人录音、声纹与声线配置、浏览器登录态、待审稿、整期成片、授权配乐、第三方原片、字体和大型场景工程留在本机。历史笔记中的原始路径只用来追溯。
- 使用外部配音时，按需将 [配置样例](video-production-pipeline/.env.example) 复制为同目录的 `.env`，只填写所用服务。旧配音脚本会清空引擎的 `out/voice/`，先保留已选音轨。未经确认不发布、不清理原件。
- 根目录的 `package.json`、`scripts/`、`skills/`、`rules/` 和 `workflows/` 供旧项目复现。当前引擎已包含组件源码，无需执行旧版 `npm run libraries`。旧版用法见[上一版说明](https://github.com/agentstiedots/video-automation-workflow/tree/7f9fb143464a1de51d7312d0e61edc7ec6e60385)。
