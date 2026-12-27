/**
 * 把截图素材统一垫成 1920×1080 白底。
 *
 * 为什么必须垫：Remotion 里所有图片组件都用 objectFit: 'cover'。
 * 一张 2432×785 的宽图塞进 16:9 会被裁掉左右各 20%，图两端的标签直接消失。
 * 垫成 16:9 之后 cover = 原样铺满，一像素都不裁。
 *
 * 用法：node scripts/pad-shots.mjs
 * 产出：public/shots/002/*-16x9.png
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const repo = path.resolve(import.meta.dirname, '..');
const dir = path.join(repo, 'public', 'shots', '002');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';

const W = 1920;
const H = 1080;
/** 内容占画布的比例。0.90 给字幕区留出余量。 */
const FIT = 0.9;

const jobs = [
  'paper-pipeline.png',
  'paper-components.png',
  'paper-fig9.png',
  'paper-fig9-left.png',
  'paper-fig9-task.png',
  'paper-fig9-fail.png',
  'paper-fig9-mid.png',
  'paper-fig9-right.png',
  'paper-fig14-wbcode.png',
  'paper-fig14-lab.png',
  'contract-a-focus.png',
  'contract-b-focus.png',
];

for (const name of jobs) {
  const src = path.join(dir, name);
  if (!fs.existsSync(src)) {
    console.log(`跳过（不存在）：${name}`);
    continue;
  }
  const out = src.replace(/\.png$/, '-16x9.png');
  const vf = [
    `scale=${Math.round(W * FIT)}:${Math.round(H * FIT)}:force_original_aspect_ratio=decrease:flags=lanczos`,
    `pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=white`,
  ].join(',');
  execFileSync(ffmpeg, ['-v', 'error', '-y', '-i', src, '-vf', vf, out]);
  console.log(`${name} → ${path.basename(out)}`);
}
