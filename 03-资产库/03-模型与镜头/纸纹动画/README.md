# 刘大胆试纸纹 · Pixelcore 全片工程

[新版片头与封面](../../07-publish/Pixelcore-v9交接.md) · [全片 v8](../../05-cut/刘大胆试纸纹-Pixelcore-全片-v8.mp4) · [画面决定](DECISIONS.md) · [表意与导出复核](../../06-review/全片-v8-Pixelcore复核.md)

原画面 480×270，由 Pixelcore 0.2.0 WebGL2 运行时按帧出图，以整数倍率放大到 1920×1080。顶部语群和物件标签由 1080p 平面排版生成，使用 v7 的 43 条时间码及已确认的口播。新画面和原音轨在同一 24 fps 时间轴上装配。场景、像素角色、纸材、刷胶和双拱与[已确认试片](../pixelcore-study/README.md)共享代码。[引擎许可](../../../liu-dadan-pixelcore/04-motion/source/PIXELCORE-LICENSE.txt) · [Pixelcore Skill](https://github.com/xikhar/pixelcore/blob/d6ed15e496217985402e6ef0f6c37bb6d35d7b42/skills/pixelcore/SKILL.md)

## 本地复跑

先从工作区根目录执行 `python3 -m http.server 8781 --bind 127.0.0.1`。在另一终端执行：

```sh
project=output/bookbinding-paper-grain
source_dir="$project/source/pixelcore-film"
stage_dir=$(mktemp -d /tmp/paper-grain-pixel-rebuild.XXXXXX)
url=http://127.0.0.1:8781/output/bookbinding-paper-grain/source/pixelcore-film/
base="$project/05-cut/刘大胆试纸纹-纸雕科普-全片-v7.mp4"
node "$source_dir/capture.cjs" "$url" "$stage_dir/part1.mp4" render 0 690
node "$source_dir/capture.cjs" "$url" "$stage_dir/part2.mp4" render 690 1470
node "$source_dir/capture.cjs" "$url" "$stage_dir/part3.mp4" render 1470 2438
printf "file '%s/%s'\n" "$stage_dir" part1.mp4 "$stage_dir" part2.mp4 "$stage_dir" part3.mp4 > "$stage_dir/picture.concat"
ffmpeg -n -f concat -safe 0 -i "$stage_dir/picture.concat" -i "$base" \
  -map 0:v:0 -map 1:a:0 -c copy -movflags +faststart "$stage_dir/刘大胆试纸纹-Pixelcore-v8.mp4"
node "$source_dir/capture.cjs" "${url}?clean" "$stage_dir/stills" stills 3.80
python3 "$source_dir/cover.py" "$stage_dir/stills/shot-3.80.png" "$stage_dir"
```

帧区间为前闭后开。定帧命令接收秒数。用 URL 参数 `clean` 可关闭中文叠字，查看样品、色标和测量线是否独立可读。

## v9 片头与封面

使用同一服务器和上面的 `project`、`source_dir`、`stage_dir`、`url`。`hook` 参数只作用于开场 154 帧。第 154 帧回到 v8 的正文，第 250 帧是可直接拼接的下一个关键帧。

```sh
original="$project/05-cut/刘大胆试纸纹-Pixelcore-全片-v8.mp4"
node "$source_dir/capture.cjs" "${url}?hook" "$stage_dir/hook.mp4" render 0 154
ffmpeg -n -i "$original" -an -vf 'trim=start_frame=154:end_frame=250,setpts=PTS-STARTPTS' \
  -c:v libx264 -crf 10 -preset veryfast -threads 3 "$stage_dir/body-bridge.mp4"
ffmpeg -n -i "$original" -map 0:v:0 -an -c copy -f segment -segment_times 10.416667 \
  -reset_timestamps 1 "$stage_dir/v8-%d.mp4"
cat > "$stage_dir/v9.ffconcat" <<'EOF'
ffconcat version 1.0
file hook.mp4
duration 6.416667
file body-bridge.mp4
duration 4.000000
file v8-1.mp4
EOF
ffmpeg -n -f concat -safe 1 -i "$stage_dir/v9.ffconcat" -i "$original" \
  -map 0:v:0 -map 1:a:0 -c copy -movflags +faststart "$stage_dir/刘大胆试纸纹-Pixelcore-v9.mp4"
node "$source_dir/capture.cjs" "${url}?clean" "$stage_dir/stills" stills 3.8
python3 "$source_dir/opening-cover.py" "$stage_dir/stills/shot-3.8.png" "$stage_dir"
```
