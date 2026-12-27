# 第 81 个人 · 制作记录

[仓库安装说明](../../../README.md)　·　[交互页源码](report.html)　·　[10 镜计划](plan.json)　·　[渲染脚本](pilot.py)

## 复现

在「视频剪辑」根目录执行，以下是本期已有的本地环境。使用 Python 3、Pillow、NumPy、soundfile、ffmpeg、项目 Playwright、Chrome 和本机中文字体。仓库内含两份所需拟音。字体脚本从 `~/Library/Fonts/` 加载思源黑体，字重见 `pilot.py`。不需要云端接口。重新制作会覆盖本期同名产物，保留过的版本请另存。只体验页直接双击成品 HTML。

```sh
P=video-production-pipeline/episodes/liu-dadan-work-habits
D=output/liu-dadan-work-habits-archive
O=output/liu-dadan-work-habits
S=video-production-pipeline/scripts
mkdir -p "$D/06-review"
python3 "$P/build.py"
node "$P/test.cjs"
node "$P/capture.cjs"
python3 "$P/pilot.py" strip alternate
python3 "$S/film.py" plan "$P/plan.json"
python3 "$P/pilot.py" render
python3 "$S/film.py" review "$P/plan.json" "$O/01-第81个人.mp4" --out "$D/06-review/复审-$(date +%Y%m%d%H%M%S)"
```

## 原项目复盘

**交互来源**　[koaning/vangle](https://github.com/koaning/vangle)，版本按 tangle.js 文件头 0.4.0 记录。MIT 许可随成品内嵌。项目源码来自 main，按 Git blob 核对。tangle.js 为 6d8df406254a1569571a27397e25487d4b215582，tangle.css 为 8a2c7a7a37734101902f4cb3509344c2360fa8df，LICENSE 为 8048bb14337298fe891e11518586b053bedc65eb。座位图、计算规则、调整项和本地导出写在 report.html。录屏素材是实际操作后抓取的页面状态，剪辑中重建了鼠标、裁切和切换时机。导出画面用真实 TXT 重排。手写复现提示词不代表其他模型能一次生成完全相同的文件。

**页面检查**　构建复跑得到相同文件。离线 Chrome 在 1240、390、320 像素视口核对无横向溢出，未观察到 HTTP 请求或页面异常。两种默认餐标各测 1–90 人，对照人数、开桌数、总价与差额。另测加减边界、还原、键盘、拖动、调价、改场地费和预算、恰好用完预算、81 人 TXT 导出。未做微信内置浏览器或实体手机兼容性测试。练习包仅含 HTML 和说明，更新后需重新打包并核对。

**样片复看**　分镜缩图 和 开头 B。保留 A，观众能先猜一次。B 直接说差价，留作对照。这个取舍未经观众测试。

技术结果 通过。1080 × 1920，24 帧，768 帧，音画各 32 秒。离线 Chrome 390 × 844 视口静音播放到结束，报告零掉帧。复看提示帧，382 帧对应按下 1,600 元菜单后选中项、总额和余款同步变化。分段听完全片。用纸声和点击拟音点动作，保留无声读题的间隔。字幕试剪无配音、无配乐。未做独立观众盲测。

**正式录制前**　找没看过脚本的人先看一遍，别解释答案。问「多花的钱从哪里来」「换菜单牺牲了什么」「下次做汇报会改哪一步」。如果只记住算餐费，提早放入「我回去算一下」那句和本人反应。若加口播，按录音重排时间并重新混音和复核。
