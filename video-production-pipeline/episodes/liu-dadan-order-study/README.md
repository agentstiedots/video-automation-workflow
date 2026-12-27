# 一张订单 · 制作记录

[下期工作方法](../../docs/liu-dadan-film.md) · [权限段交接](权限预案/剪辑交接.md)

> 本案例提供源码、分镜和拟音。重建需另备有权使用的课程原片、旁白和字幕，路径见各计划的 `sources` 和下方命令。若要直接试跑，请用[第 81 个人](../liu-dadan-work-habits/README.md)。

这是 SAP V4 一个段落的制作试验。仅保留本实验使用的原片对照区间，从原片 37.875 秒起，审片页以截取后第 0 秒为起点。两版样片使用同一组自建机位、按键姿态、原件与混音素材。其他期的工作目录默认由 Git 忽略。要搬工程，连同素材和归档一起复制，不能只取 Git 中的脚本。

## 顺序与证据

- [plan.json](plan.json) 对应原片 24 fps 的 [909,1519) 帧。输入 WAV 是项目原有 MiniMax 1.10 倍 48 kHz 单声道，同名 SRT 取重叠区间。整段原声 1,220,000 个采样，未变速。对白和新拟音在混音前分开。混合 WAV 扣除拟音后与原声的均方根误差约 1.07×10⁻⁸。最终 AAC 混音折为单声道后，与原声相关系数约 0.9974，包括了拟音和有损编码的影响。
- [story.json](story.json) 由 [short.py](short.py) 生成。相对上段取画面 [247,365)、[15,230)、[394,610)，尾帧再留 10 帧。同期人声分别取 [247,351)、[29,230)、[394,610)，切口用 5 毫秒淡化。把节奏和画面对应到实际发音。短片不能拿同一偏移对照原版。
- [console.py](console.py) 生成两台 Blender 模型、正视与微距机位、静止与按下姿态及屏幕投影坐标。[film.py](film.py) 用按键区域合成、透视映射、纸张和镜头运动装配成片。示意非 SAP 设备或界面。单号沿用课程原件，开头重新排版。实录位于原素材 learning.mp4 第 234 秒，左边的 PDF 来自原图 (1288,289)–(1459,336)，右边的系统字段来自同一画面的 (518,817)–(689,864)。没有在证据图片上重写数字。
- 模型屏幕、键帽和自制拟音按同一帧表触发。新拟音分别来自计划中的 keys、latch。原始音乐生成服务未返回可用素材，两个版本都未配乐。
- [权限查询](权限预案/plan.json) 是另一个代理从本地资料独立完成的 12 镜预案。完成文件和时轴检查，未渲染。第 4 点全片 [2652,3234) 对应预案内 [0,582)。

## 看报告

| 交付 | 帧数 / 秒 | 字幕 | 响度 / 真峰值 |
|---|---|---|---|
| 短片 · 净画 · 核验 | 559 / 23.2917 | 11 | −15.2 LUFS / −1.9 dBTP |
| 连续同声 · 净画 · 核验 | 610 / 25.4167 | 13 | −15.1 LUFS / −1.8 dBTP |

两版均为 1920×1080、24 fps、H.264 + AAC。净画指去掉解说字幕，保留必要的画内文字和原声。四个文件均经过 FFmpeg 解码和计划核验。报告中的运动提示并非零。短片第 154、303 帧与同声第 51、200 帧是数字点亮，第 480–516 帧与同声第 541–577 帧是原件留读，短片第 535、539 帧及同声第 596、600 帧是按下和回弹。短片约 4.66–5.50 秒及片尾 22.64 秒后的低电平是口播间隙和留尾。

## 重建步骤

从「视频剪辑」根目录运行。本机使用 Python 3.11.2、NumPy 2.3.5、OpenCV 5.0.0、Pillow 12.2.0、SoundFile 0.14.0、FFmpeg / ffprobe 8.0.1、Blender 5.3.0。字体为 ~/Library/Fonts/SourceHanSansCN-Bold.otf 和 SourceHanSansCN-Medium.otf。先运行计划检查并确认原声同名 SRT 也在。复跑渲染会重写本实验同名文件，修改版先留副本或另开目录。检查命令可单独运行。

```sh
P=video-production-pipeline/episodes/liu-dadan-order-study
S=video-production-pipeline/scripts
O=output/liu-dadan-order-study
D=output/liu-dadan-order-study-archive
B=output/liu-dadan-order-study-archive/03-proof
python3 "$S/film.py" plan "$P/plan.json"
python3 "$S/film.py" plan "$P/权限预案/plan.json"
```

已有 04-motion 中的 PNG 和投影 JSON 时，跳过 Blender。若需要改变机位，所有对应姿态均须重渲。脚本在独立的后台 Blender 进程里初始化场景，不能直接在用户有未保存内容的会话里执行。

```sh
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
for side in A B; do
  "$BLENDER" -b --factory-startup --python-exit-code 1 -P "$P/console.py" -- "$side" idle 3 2 1 4 5 6 确认
done
"$BLENDER" -b --factory-startup --python-exit-code 1 -P "$P/console.py" -- A macro idle 3
"$BLENDER" -b --factory-startup --python-exit-code 1 -P "$P/console.py" -- B macro idle 确认
```

按顺序先生成独立拟音与同声片，再剪短片。最后两条命令生成供用户直接打开的页面，路径保持相对。影片的动作和拟音由本期代码决定，修改计划说明不会自动重做镜头。

```sh
python3 "$P/film.py" render
python3 "$P/short.py" render
python3 "$S/film.py" plan "$P/story.json"
python3 "$S/film-review.py" "$O/两次录入.mp4" --plan "$P/plan.json" --out "$O/同声对照.html" \
  --before "$B/订单对照-原字幕.mp4" --offset 0
python3 "$S/film-review.py" "$O/一张订单.mp4" --plan "$P/story.json" --out "$O/动作拆解.html"
```

每次复核先创建独立轮次，检验净画、带字幕版和交接时轴。静音小屏在各自轮次目录下。声音以实际编码文件为准。

```sh
R=$(mktemp -d "$D/06-review/重验.XXXXXX")
python3 "$S/film.py" review "$P/plan.json" "$O/净画.mp4" --srt "$O/订单.srt" --out "$R/同声" \
  --before "$B/订单对照-净画.mp4" --offset 0
python3 "$S/film.py" review "$P/story.json" "$O/一张订单-净画.mp4" --srt "$O/一张订单.srt" --out "$R/短片"
python3 "$S/film-check.py" "$O/两次录入.mp4" --plan "$P/plan.json" --srt "$O/订单.srt" --report "$R/同声核验.json"
python3 "$S/film-check.py" "$O/一张订单.mp4" --plan "$P/story.json" --srt "$O/一张订单.srt" --report "$R/短片核验.json"
python3 "$S/test-film-check.py" -v
```
