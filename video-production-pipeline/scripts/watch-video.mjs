#!/usr/bin/env node
/**
 * 让 agent「看」一段网页里的视频：打开页面，把 <video> 拖到 N 个时间点，
 * 每个点截一帧，拼成一张联络表 + 一份时间戳清单。
 *
 * 为什么需要它：B 站可以 yt-dlp 直接下，抖音/小红书这类站点拿不到稳定直链，
 * 只能在你**已登录的真实浏览器**里看。这条路径不下载视频，只截页面。
 *
 * 用法：
 *   node scripts/watch-video.mjs --url <视频页> --out out/watch/xxx.png [--n 12]
 *   node scripts/watch-video.mjs --url ... --headful        # 想自己登录时
 *   node scripts/watch-video.mjs --file <本地 mp4> --out ... # 本地文件走 ffmpeg，不用浏览器
 *
 * 注意：抖音这类站点风控严，headless 常被拦。真要用，走 `--headful` 自己登录一次，
 * 或者用 kimi-webbridge 操控你正在用的那个浏览器窗口。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
};
const flag = (name) => process.argv.includes(`--${name}`);

const url = arg('url');
const file = arg('file');
const out = arg('out', path.join('out', 'watch', `watch-${Date.now()}.png`));
const N = Number(arg('n', 12));
const W = Number(arg('width', 1280));
const H = Number(arg('height', 720));

fs.mkdirSync(path.dirname(out), { recursive: true });
const frameDir = out.replace(/\.png$/, '-frames');
fs.rmSync(frameDir, { recursive: true, force: true });
fs.mkdirSync(frameDir, { recursive: true });

const tile = (dir, cols) => {
  execFileSync('ffmpeg', [
    '-v', 'error', '-y',
    '-pattern_type', 'glob', '-i', path.join(dir, '*.png'),
    '-vf', `scale=480:-1,tile=${cols}x${Math.ceil(N / cols)}`,
    '-frames:v', '1', out,
  ]);
};

// 默认只截播放器那一块（干净、分辨率高）；--clip page 截整页（想连弹幕/侧栏一起看时用）
const shot = async (page, i, box) => {
  await page.screenshot({
    path: path.join(frameDir, `${String(i).padStart(2, '0')}.png`),
    ...(flag('clip') && arg('clip') === 'page' ? {} : { clip: box }),
  });
};

const dur = (file ? Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }).trim()) : 0);

if (file) {
  // 本地文件：ffmpeg 直接取帧，最快也最稳
  for (let i = 0; i < N; i++) {
    const t = (dur * (i + 0.5)) / N;
    execFileSync('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', file, '-frames:v', '1', '-vf', `scale=${W}:-1`, path.join(frameDir, `${String(i).padStart(2, '0')}.png`)]);
  }
  tile(frameDir, 4);
  console.log(`✓ ${out}  （${N} 帧 / ${dur.toFixed(1)}s）`);
  process.exit(0);
}

if (!url) {
  console.error('要给 --url 或 --file');
  process.exit(1);
}

// --profile <dir>：复用登录态（抖音这类要登录的站点必须给）
const profile = arg('profile');
const headless = !flag('headful');
let ctx;
let page;
if (profile) {
  ctx = await chromium.launchPersistentContext(path.resolve(profile), {
    channel: 'chrome',
    headless,
    viewport: { width: W, height: H },
    args: ['--disable-blink-features=AutomationControlled'],
  }).catch(() =>
    chromium.launchPersistentContext(path.resolve(profile), { headless, viewport: { width: W, height: H } }),
  );
  page = ctx.pages()[0] ?? (await ctx.newPage());
} else {
  ctx = await chromium.launch({ headless });
  page = await ctx.newPage({ viewport: { width: W, height: H } });
}
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

// --page-shot：只截整页，不抽帧（找视频、看搜索结果时用）
const pageShot = arg('page-shot');
if (pageShot) {
  await page.waitForTimeout(Number(arg('settle', 3000)));
  fs.mkdirSync(path.dirname(pageShot), { recursive: true });
  await page.screenshot({ path: pageShot, fullPage: flag('full') });
  console.log('✓', pageShot, '·', await page.title());
  await ctx.close();
  process.exit(0);
}

// 有的站点 video 在 iframe 里
let target = page;
try {
  await page.waitForSelector('video', { timeout: 20000 });
} catch {
  const frames = page.frames().filter((f) => f !== page.mainFrame());
  for (const f of frames) {
    try {
      await f.waitForSelector('video', { timeout: 8000 });
      target = f;
      break;
    } catch { /* 下一个 */ }
  }
}

const info = await target.$eval('video', (v) => ({ duration: v.duration, w: v.videoWidth, h: v.videoHeight }));
const total = info.duration;
console.log(`时长 ${total?.toFixed(1)}s  画面 ${info.w}×${info.h}`);

// 关掉声音和控件，截图才干净
await target.$eval('video', (v) => { v.muted = true; v.pause(); v.controls = false; });

const box = await target.$eval('video', (v) => {
  const r = v.getBoundingClientRect();
  return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.min(r.width, innerWidth - Math.max(0, r.x)), height: Math.min(r.height, innerHeight - Math.max(0, r.y)) };
});

const times = [];
for (let i = 0; i < N; i++) {
  const t = (total * (i + 0.5)) / N;
  times.push(t);
  // 关键：等 seeked 事件 + 至少能画一帧，否则会截到「正在缓冲」
  await target.evaluate(async (tt) => {
    const v = document.querySelector('video');
    await new Promise((res) => {
      const done = () => { v.removeEventListener('seeked', done); res(); };
      v.addEventListener('seeked', done);
      v.currentTime = tt;
      setTimeout(done, 2500);
    });
    if (v.readyState < 2) await new Promise((r) => setTimeout(r, 300));
  }, t);
  await page.waitForTimeout(180);
  await shot(page, i, box);
  process.stdout.write(`  ${(i + 1)}/${N} @${t.toFixed(1)}s\n`);
}

// 时间戳清单：告诉 agent 每一帧对应哪一秒
fs.writeFileSync(
  out.replace(/\.png$/, '.json'),
  JSON.stringify({ url, duration: total, videoSize: [info.w, info.h], frames: times.map((t, i) => ({ i, t: +t.toFixed(2), file: `${String(i).padStart(2, '0')}.png` })) }, null, 2),
);

tile(frameDir, 4);
await ctx.close();
console.log(`✓ ${out}  （${N} 帧 / 抽帧清单在同名 .json）`);
