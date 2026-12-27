#!/usr/bin/env python3
"""生成可直接打开的审片页。视频保留为相对链接，时间轴为从 0 开始的整帧半开区间。"""

import argparse
import json
import math
import os
from pathlib import Path
from urllib.parse import quote


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("video", type=Path, help="新版视频")
    cli.add_argument("--plan", required=True, type=Path, help="含 title、fps、frames、beats 的 JSON")
    cli.add_argument("--out", required=True, type=Path, help="审片页 .html")
    cli.add_argument("--before", type=Path, help="可选的原片")
    cli.add_argument("--offset", type=float, default=0, help="原片对应新版首帧的秒数")
    args = cli.parse_args()
    if not math.isfinite(args.offset) or args.offset < 0 or (args.offset and not args.before):
        cli.error("--offset 需要原片和非负秒数")
    if args.out.suffix.lower() not in (".htm", ".html"):
        cli.error("--out 须为 HTML 文件")

    def link(path):
        if not path.is_file() or path.resolve() == args.out.resolve():
            cli.error(f"输入文件不存在或与输出相同 {path}")
        return quote(os.path.relpath(path, args.out.parent))

    link(args.plan)
    try:
        plan = json.loads(args.plan.read_text(encoding="utf-8-sig"))
    except (OSError, ValueError) as exc:
        cli.error(str(exc))
    if not isinstance(plan, dict) or not isinstance(plan.get("beats"), list):
        cli.error("计划缺少 beats 数组")
    fps, frames = plan.get("fps"), plan.get("frames")
    if not all(type(v) is int and v > 0 for v in (fps, frames)):
        cli.error("fps 和 frames 应为正整数")
    beats, cursor = [], 0
    for i, beat in enumerate(plan["beats"], 1):
        if (
            not isinstance(beat, dict)
            or type(beat.get("start")) is not int
            or beat["start"] != cursor
            or type(beat.get("end")) is not int
            or beat["end"] <= cursor
            or not isinstance(beat.get("name"), str)
            or not beat["name"].strip()
        ):
            cli.error(f"第 {i} 镜应从第 {cursor} 帧开始，并有有效的结束帧和名称")
        cursor = beat["end"]
        beats.append({k: beat[k] for k in ("start", "end", "name", "action", "sound") if k in beat})
    if cursor != frames:
        cli.error("镜头未完整覆盖或超出总帧数")
    data = dict(
        title=plan.get("title") or args.video.stem,
        fps=fps,
        frames=frames,
        beats=beats,
        video=link(args.video),
        before=link(args.before) if args.before else None,
        offset=args.offset,
    )
    page = PAGE.replace("__DATA__", json.dumps(data, ensure_ascii=False).replace("<", r"\u003c"))
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(page, encoding="utf-8")
    print(args.out)


PAGE = r"""<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>刘大胆审片室</title>
<style>
:root{color-scheme:dark;--ink:#f2f4f8;--muted:#b6c4d3;--line:#36414e;--gold:#f4c17d;--blue:#9dd6e5}
*{box-sizing:border-box}
body{background:#191e25;color:var(--ink);font:15px/1.55 "PingFang SC","Microsoft YaHei",sans-serif;margin:auto;max-width:1620px;padding:0 clamp(14px,3vw,54px) 24px}
header,.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
header{padding:19px 0;gap:16px}
h1{font-size:20px;font-weight:600;margin:0 auto 0 0;overflow-wrap:anywhere}
small,p{font-size:13px;color:var(--muted)}
main{display:grid;grid-template-columns:minmax(0,1fr) clamp(280px,24vw,365px);gap:clamp(16px,2vw,36px)}
button,textarea,select{font:inherit;color:inherit;border:0;border-radius:6px;background:#2b3643;padding:7px 12px}
button,select,input{cursor:pointer}
button:hover:enabled{background:#425367}
button:disabled{opacity:.45;cursor:default}
button:focus-visible,select:focus-visible,textarea:focus-visible,input:focus-visible{outline:2px solid var(--blue)}
button[aria-pressed=true],#play{background:var(--gold);color:#191e25;font-weight:600}
#play:hover,#switches button[aria-pressed=true]:hover{background:#ffd89f}
#screen{display:flex;justify-content:center;background:#0a0d11}
#stage{position:relative;width:100%;max-width:calc(64vh * var(--ratio,1.7778));cursor:crosshair;touch-action:none;user-select:none}
video{display:block;width:100%;aspect-ratio:var(--ratio,16/9);pointer-events:none}
#rect{position:absolute;border:3px solid #ffbb51;box-shadow:0 0 0 1px #281d0f,inset 0 0 0 1px #281d0f;pointer-events:none}
#scrub{width:100%;margin:9px 0;accent-color:var(--gold);display:block;height:22px}
time,#frame{font:14px Menlo,Consolas,monospace;white-space:nowrap;color:var(--gold)}
#frame{color:var(--muted);font-size:12px;margin-right:auto}
#shots{display:flex;flex-wrap:wrap;gap:5px;margin-top:19px}
#shots button{font-size:13px;text-align:left;background:transparent;border-top:3px solid var(--line);border-radius:0;padding:7px;flex:auto;color:var(--muted);overflow-wrap:anywhere}
#shots button:hover{border-color:var(--muted)}
#shots button[aria-current=true]{border-color:var(--blue);color:var(--blue)}
aside{min-width:0}
h2{font-size:16px;font-weight:600;margin:0 auto 0 0}
#target{color:var(--blue);overflow-wrap:anywhere;margin:10px 0}
#intent{border-top:1px solid var(--line);margin-top:15px;padding-top:12px;overflow-wrap:anywhere}
#intent summary{cursor:pointer;color:var(--blue)}
#loop{font-size:13px;margin-left:auto}
textarea{display:block;width:100%;resize:vertical;min-height:85px;margin:10px 0}
#save{margin-left:auto;color:var(--blue)}
#list{max-height:40vh;overflow:auto;margin-top:12px}
#list div{display:flex;align-items:center;border-top:1px solid var(--line)}
#list button{background:transparent;white-space:pre-wrap;overflow-wrap:anywhere;text-align:left;padding:12px 4px}
#list button:first-child{flex:1}
#list button:hover{color:var(--blue)}
#list button:last-child{font-size:13px;color:var(--muted);padding:12px}
#warning{color:var(--gold)}
@media(max-width:900px){
  main{grid-template-columns:minmax(0,1fr)}
  header{gap:10px;padding:12px 0}h1{font-size:17px}
  #shots{flex-wrap:nowrap;overflow:auto;margin-top:12px}#shots button{flex:none}
  #list{max-height:none}button,select{padding:7px 10px}
}
@media(max-width:550px){
  h1{width:100%}header small,.keys{display:none}#switches{margin-left:auto}
  section .row{display:grid;grid-template-columns:repeat(3,1fr) auto}
  #tc{grid-column:1/3}#frame{grid-column:3/5;justify-self:end;margin:0}
}
</style>
<header><h1></h1><small id="spec"></small><div id="switches"><button id="old">A 原片</button> <button id="new">B 新版</button></div></header>
<main>
<section>
<div id="screen"><div id="stage"><video id="movie" preload="auto" playsinline></video><div id="rect" hidden></div></div></div>
<p id="warning" role="alert" hidden></p>
<input id="scrub" type="range" min="0" step="1" value="0" aria-label="按帧定位">
<div class="row">
<time id="tc"></time><span id="frame"></span>
<button id="prev">上一帧</button><button id="play">播放</button><button id="next">下一帧</button>
<select id="speed" aria-label="播放速度"><option value="1">原速</option><option value=".5">0.5×</option><option value=".25">0.25×</option></select>
</div>
<nav id="shots" aria-label="跳到镜头"></nav>
<p class="keys">空格播放或暂停，左右键逐帧查看。帧号从 0 开始。<span id="compare"></span></p>
</section>
<aside>
<div class="row"><h2>审片意见</h2><button id="download" disabled>导出 JSON</button></div>
<p id="target"></p>
<small>暂停后可在画面上拖框，标出要修改的位置。</small>
<textarea id="note" rows="3" aria-label="修改意见" placeholder="哪里需要改？希望观众看到什么？"></textarea>
<div class="row"><button id="clear" disabled>清除框选</button><button id="save">添加意见</button></div>
<p id="status" role="status">意见仅保存在本页，关闭或刷新前请导出。</p>
<div class="row"><button id="loop" aria-pressed="false">循环本镜</button></div>
<details id="intent"><summary>查看新版的动作与声音设计</summary><p id="action"></p><p id="sound"></p></details>
<div id="list"></div>
</aside>
</main>
<script>
const data = __DATA__;
const {title,fps,frames,beats,before,video,offset} = data;
const $ = id => document.getElementById(id);
const movie = $('movie'), stage = $('stage'), notes = [];
let frame = 0, version = 'B', shot = -1, rect = null, anchor = null, dirty = false, timer;
const base = () => version === 'A' ? offset : 0;
const clamp = f => Math.max(0, Math.min(frames - 1, f));
const pad = n => String(n).padStart(2,'0');
const tc = f => [Math.floor(f/fps/3600), Math.floor(f/fps/60)%60, Math.floor(f/fps)%60, f%fps].map(pad).join(':');
const label = () => !before ? '新版' : version === 'A' ? 'A 原片' : 'B 新版';
document.title = title + ' · 刘大胆审片室';
document.querySelector('h1').textContent = title;
$('spec').textContent = fps + ' fps　' + frames + ' 帧';
$('switches').hidden = !before;
if (before) $('compare').textContent = 'A / B 等时切换，原片从 ' + offset + ' 秒起算。';
$('scrub').max = frames - 1;
for (const [i,beat] of beats.entries()) {
  const btn = document.createElement('button');
  btn.textContent = pad(i+1) + '　' + beat.name;
  btn.title = tc(beat.start);
  btn.onclick = () => seek(beat.start);
  $('shots').append(btn);
}
function draw(box) {
  rect = box;
  $('rect').hidden = $('clear').disabled = !box;
  if (box) {
    const {x,y,w,h} = box;
    Object.assign($('rect').style, {left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
  }
}
function update(f) {
  frame = clamp(f);
  const i = beats.findIndex(b => frame < b.end);
  if (shot !== i) {
    shot = i;
    const {action,sound} = beats[i];
    $('intent').hidden = !action && !sound;
    $('action').textContent = action ? '画面　'+action : '';
    $('sound').textContent = sound ? '声音　'+sound : '';
    for (const [j,b] of [...$('shots').children].entries()) b.setAttribute('aria-current', i===j);
    const nav = $('shots');
    if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft = nav.children[i].offsetLeft - nav.offsetLeft;
  }
  $('scrub').value = frame;
  $('tc').textContent = tc(frame);
  $('frame').textContent = 'F' + frame;
  $('target').textContent = label() + '　' + beats[shot].name + '　' + tc(frame);
  $('prev').disabled = frame === 0;
  $('next').disabled = frame === frames-1;
}
function position() {
  // Seek just inside the frame to avoid rounding down at a frame boundary.
  if (movie.readyState) movie.currentTime = base() + (frame + .02)/fps;
}
function seek(f) {
  movie.pause();
  draw(null);
  update(f);
  position();
}
function pause() {
  if (!movie.paused && !movie.seeking && movie.readyState >= 2) update(currentFrame());
  movie.pause();
}
function switchTo(v) {
  const resume = !movie.paused;
  pause();
  draw(null);
  version = v;
  $('old').setAttribute('aria-pressed',v==='A');
  $('new').setAttribute('aria-pressed',v==='B');
  $('warning').hidden = true;
  movie.src = v==='A' ? before : video;
  movie.playbackRate = +$('speed').value;
  update(frame);
  if (resume) play();
}
function warn(message) {
  $('warning').textContent = message;
  $('warning').hidden = false;
}
movie.onloadedmetadata = () => {
  stage.style.setProperty('--ratio',movie.videoWidth/movie.videoHeight);
  if (movie.duration + .5/fps < base()+frames/fps) warn('视频长度不足，超出部分没有对应画面。请检查起点和计划时长。');
  position();
};
movie.onerror = () => warn('视频无法打开。请检查文件位置和浏览器支持的格式。');
function play() {
  draw(null);
  if (frame === frames-1) seek(looping() ? beats[shot].start : 0);
  movie.play().catch(e => {if (e.name !== 'AbortError') warn('播放失败。请检查文件或重新点播放。')});
}
function currentFrame() {
  return Math.floor((movie.currentTime-base())*fps + 1e-5);
}
const looping = () => $('loop').getAttribute('aria-pressed') === 'true';
$('loop').onclick = () => {
  const active = !looping();
  $('loop').setAttribute('aria-pressed',active);
  if (active) {
    seek(beats[shot].start);
    play();
  }
};
function tick() {
  if (movie.paused) return;
  timer = requestAnimationFrame(tick);
  // Changing the source briefly resets currentTime before loadedmetadata restores it.
  if (movie.readyState < 2 || movie.seeking) return;
  const f = currentFrame();
  if (looping() && f >= beats[shot].end) {
    update(beats[shot].start);
    position();
    return;
  }
  if (f >= frames) return seek(frames-1);
  if (f !== frame) update(f);
}
movie.onplay = () => {$('play').textContent='暂停'; cancelAnimationFrame(timer); tick()};
movie.onpause = () => {$('play').textContent='播放'};
movie.onended = () => {
  if (looping()) {
    seek(beats[shot].start);
    play();
  } else update(Math.floor((movie.duration-base())*fps - .01));
};
$('old').onclick = () => switchTo('A');
$('new').onclick = () => switchTo('B');
$('speed').onchange = e => movie.playbackRate = +e.target.value;
$('play').onclick = () => movie.paused ? play() : pause();
$('prev').onclick = () => seek(frame-1);
$('next').onclick = () => seek(frame+1);
$('scrub').oninput = e => seek(+e.target.value);
document.onkeydown = e => {
  if (e.target.matches('textarea,input,select') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Space') $('play').click();
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') seek(frame+(e.key==='ArrowLeft'?-1:1));
  else if (before && ['a','b'].includes(e.key.toLowerCase())) switchTo(e.key.toUpperCase());
  else return;
  e.preventDefault();
};
function point(e) {
  const b = stage.getBoundingClientRect(), unit = n => Math.max(0,Math.min(1,n));
  return [unit((e.clientX-b.left)/b.width), unit((e.clientY-b.top)/b.height)];
}
stage.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0) return;
  pause();
  stage.setPointerCapture(e.pointerId);
  anchor = point(e);
  draw(null);
};
stage.onpointermove = e => {
  if (!anchor || !e.isPrimary) return;
  const [a,b]=anchor, [x,y]=point(e);
  draw({x:Math.min(a,x),y:Math.min(b,y),w:Math.abs(a-x),h:Math.abs(b-y)});
};
stage.onlostpointercapture = () => {
  anchor = null;
  if (rect && (rect.w < .005 || rect.h < .005)) draw(null);
};
$('clear').onclick = () => draw(null);
$('note').onfocus = pause;
function refresh() {
  dirty = notes.length > 0;
  $('download').disabled = !dirty;
  $('status').textContent = notes.length + ' 条意见。关闭或刷新前请导出。';
  $('list').replaceChildren();
  for (const [i,n] of notes.entries()) {
    const row = document.createElement('div'), jump = document.createElement('button'), del = document.createElement('button');
    jump.textContent = n.version+'　'+n.timecode+'　'+n.beat+'\n'+n.text;
    jump.onclick = () => {if (version!==n.version) switchTo(n.version); seek(n.frame); draw(n.rect)};
    del.textContent = '删除';
    del.onclick = () => {notes.splice(i,1); refresh()};
    row.append(jump,del);
    $('list').append(row);
  }
}
$('save').onclick = () => {
  pause();
  const text = $('note').value.trim();
  if (!text) return $('note').focus();
  if (movie.readyState < 2 || movie.seeking || base()+frame/fps >= movie.duration) return warn('请等到对应画面加载完成再添加意见。');
  notes.unshift({version,frame,timecode:tc(frame),sourceSeconds:base()+frame/fps,beat:beats[shot].name,rect,text});
  $('note').value = '';
  draw(null);
  refresh();
};
$('download').onclick = () => {
  const result = {title,fps,frames,versions:{A:before,B:video},offset,coordinates:'normalized xywh from top left',notes};
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
  link.download = title+'-审片意见.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  dirty = false;
  $('status').textContent = '已请求导出 '+notes.length+' 条意见，请检查下载文件。';
};
window.onbeforeunload = e => {if (dirty || $('note').value.trim()) {e.preventDefault(); e.returnValue=''}};
switchTo('B');
</script>
</html>"""


if __name__ == "__main__":
    main()
