#!/usr/bin/env node
/**
 * 把新配音接进一条片子：重对齐 → 重建字幕 → 挂上音轨
 *
 * 用法：node scripts/voice-apply.mjs episodes/<期号>
 *
 * 前置：已经跑过 voice-episode.mjs（产出 out/voice/{full.mp3,timeline.json}）
 *
 * 做四件事：
 *   1. retime        按句子把每个镜头的起止重新映射到新音频
 *   2. 时间轴归档      out/voice/timeline.json → episodes/<期号>/audio/timeline.json
 *   3. build-subtitles 用真实时长重算字幕
 *   4. 挂音轨         out/voice/full.mp3 → public/voice/full.mp3，写进 manifest.audio
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const epArg = process.argv[2];
if (!epArg) {
  console.error('用法: node scripts/voice-apply.mjs episodes/<期号>');
  process.exit(1);
}
const epDir = path.isAbsolute(epArg) ? epArg : path.join(ROOT, epArg);
const rel = path.relative(ROOT, epDir);

const src = path.join(ROOT, 'out', 'voice');
if (!fs.existsSync(path.join(src, 'full.mp3')) || !fs.existsSync(path.join(src, 'timeline.json'))) {
  console.error('✗ 缺 out/voice/full.mp3 或 timeline.json，先跑 voice-episode.mjs');
  process.exit(1);
}

const run = (label, args) => {
  process.stdout.write(`\n▸ ${label}\n`);
  const r = spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`✗ ${label} 失败（退出码 ${r.status}）`);
    process.exit(1);
  }
};

// 1. 重对齐镜头
// 分镜本来就是「一镜一句」时，直接按句 1:1 落时间；retime 的按比例映射反而会错位
// （实测会出现 41 个字挤在 2.8 秒里的鬼结果）。只有镜数≠句数时才退回 retime。
const tl = JSON.parse(fs.readFileSync(path.join(src, 'timeline.json'), 'utf8'));
const mfPath = path.join(epDir, 'manifest.json');
const mf = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
if (Array.isArray(tl.parts) && tl.parts.length === mf.segments.length) {
  mf.segments.forEach((s, i) => {
    s.start = Number(tl.parts[i].start.toFixed(2));
    s.end = Number(tl.parts[i].end.toFixed(2));
  });
  fs.writeFileSync(mfPath, JSON.stringify(mf, null, 2), 'utf8');
  console.log(`\n✓ 一镜一句，直接 1:1 对齐（跳过 retime）`);
} else {
  run('重对齐镜头到新音频（镜数≠句数，走比例映射）', ['scripts/retime.mjs', rel]);
}

// 2. 时间轴归档
fs.mkdirSync(path.join(epDir, 'audio'), { recursive: true });
fs.copyFileSync(path.join(src, 'timeline.json'), path.join(epDir, 'audio', 'timeline.json'));
console.log(`\n✓ 时间轴 → ${rel}/audio/timeline.json`);

// 3. 字幕重建
run('按真实时长重建字幕', ['scripts/build-subtitles.mjs', rel]);

// 4. 挂音轨
fs.mkdirSync(path.join(ROOT, 'public', 'voice'), { recursive: true });
fs.copyFileSync(path.join(src, 'full.mp3'), path.join(ROOT, 'public', 'voice', 'full.mp3'));
const manifestPath = path.join(epDir, 'manifest.json');
const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
m.audio = 'voice/full.mp3';
fs.writeFileSync(manifestPath, JSON.stringify(m, null, 2), 'utf8');

const total = m.segments[m.segments.length - 1].end;
console.log(`\n✓ 音轨 → public/voice/full.mp3，manifest.audio 已写入`);
console.log(`✓ 全片 ${total.toFixed(1)}s · ${m.segments.length} 镜 · ${(m.subtitles ?? []).length} 条字幕`);
console.log(`\n下一步：node scripts/render-episode.mjs ${rel}\n`);
