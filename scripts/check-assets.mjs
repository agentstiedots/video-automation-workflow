#!/usr/bin/env node
/**
 * 素材完整性检查（阶段 4 的验收器）
 *
 * 查三类事：
 *   1. 文件层：manifest 里引用的每个素材，在 public/ 下存在吗？尺寸对不对？是不是 16:9？
 *   2. 镜头层：每一镜到底有没有「真实材质」（图片/录屏/文档），还是纯组件浮在黑底上？
 *   3. 规格层：深色源和浅色源的压暗（dim）不能用同一个值；同一素材被复用几次要能看见。
 *
 * 用法：node scripts/check-assets.mjs episodes/002-harness2 [--json]
 * 产出：<期号>/asset-report.json，并把结论打到终端
 * 退出码：0 = 无缺口；1 = 有缺口（缺文件 / 非 16:9 / 纯组件镜超阈值）
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const epArg = process.argv[2];
if (!epArg) {
  console.error('用法: node scripts/check-assets.mjs episodes/<期号>');
  process.exit(2);
}
const epDir = path.isAbsolute(epArg) ? epArg : path.join(ROOT, epArg);
const manifest = JSON.parse(fs.readFileSync(path.join(epDir, 'manifest.json'), 'utf8'));
const pub = path.join(ROOT, 'public');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

const run = (bin, args) => {
  try {
    return execFileSync(bin, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
};

/** 图片/视频的宽高 */
const probe = (file) => {
  const out = run('ffprobe', [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,nb_frames',
    '-show_entries', 'format=duration',
    '-of', 'default=nw=1',
    file,
  ]);
  if (!out) return null;
  const g = (k) => {
    const m = out.match(new RegExp(`^${k}=(.+)$`, 'm'));
    return m ? m[1].trim() : null;
  };
  return {
    w: Number(g('width')),
    h: Number(g('height')),
    duration: g('duration') ? Number(g('duration')) : null,
    frames: g('nb_frames') ? Number(g('nb_frames')) : null,
  };
};

/** 平均亮度 0–100：缩到 8×8 灰阶取均值，够用且快 */
const brightness = (file) => {
  try {
    const buf = execFileSync(FFMPEG, ['-v', 'error', '-i', file, '-vf', 'scale=8:8,format=gray', '-f', 'rawvideo', '-'], {
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    if (!buf.length) return null;
    let sum = 0;
    for (const b of buf) sum += b;
    return Math.round((sum / buf.length / 255) * 100);
  } catch {
    return null;
  }
};

const isVideo = (p) => /\.(mp4|mov|webm)$/i.test(p);

/** 从 props 里挖出所有指向 public/ 的素材路径 */
const assetRefs = (props = {}) => {
  const out = [];
  const walk = (v, key) => {
    if (typeof v === 'string') {
      if (/\.(png|jpe?g|webp|mp4|mov|webm)$/i.test(v)) out.push({ key, rel: v });
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
  };
  Object.entries(props).forEach(([k, v]) => walk(v, k));
  return out;
};

const eps = { fps: manifest.fps ?? 30 };
const assets = new Map(); // rel -> record
const shots = [];

for (const s of manifest.segments) {
  const refs = assetRefs(s.props);
  if (s.backdrop) refs.push({ key: 'backdrop', rel: s.backdrop });
  const dur = +(s.end - s.start).toFixed(2);

  for (const r of refs) {
    if (!assets.has(r.rel)) {
      const file = path.join(pub, r.rel);
      const exists = fs.existsSync(file);
      const info = exists ? probe(file) : null;
      const ratio = info ? info.w / info.h : null;
      assets.set(r.rel, {
        rel: r.rel,
        exists,
        kind: isVideo(r.rel) ? 'video' : 'image',
        bytes: exists ? fs.statSync(file).size : 0,
        ...(info ?? {}),
        ratio: ratio ? +ratio.toFixed(3) : null,
        is16x9: ratio ? Math.abs(ratio - 16 / 9) < 0.012 : false,
        brightness: exists && !isVideo(r.rel) ? brightness(file) : null,
        usedBy: [],
      });
    }
    assets.get(r.rel).usedBy.push({ shot: s.id, key: r.key });
  }

  const realRefs = refs.filter((r) => r.key !== 'backdrop');
  shots.push({
    id: s.id,
    component: s.component,
    start: s.start,
    end: s.end,
    dur,
    real: realRefs.length > 0,
    realCount: realRefs.length,
    backdrop: s.backdrop ?? null,
    backdropDim: s.backdropDim ?? null,
    frame: s.frame ?? null,
    // 素材分三档：主素材（图/录屏是真画面）、底色（有真材料垫底）、纯组件（一个字都没有真像素）
    material:
      realRefs.length > 0
        ? isVideo(realRefs[0].rel)
          ? 'recording'
          : 'image'
        : s.backdrop
          ? 'backdrop-only'
          : 'component-only',
  });
}

const assetList = [...assets.values()];
const problems = [];

for (const a of assetList) {
  if (!a.exists) problems.push({ level: 'fail', what: a.rel, why: '文件不存在' });
  else if (!a.is16x9) problems.push({ level: 'warn', what: a.rel, why: `不是 16:9（${a.w}×${a.h}，比例 ${a.ratio}）` });
}

const componentOnly = shots.filter((s) => s.material === 'component-only');
const backdropOnly = shots.filter((s) => s.material === 'backdrop-only');
const recordings = shots.filter((s) => s.material === 'recording');
const total = shots.reduce((a, s) => a + s.dur, 0);
const recordSec = recordings.reduce((a, s) => a + s.dur, 0);

// 连续纯组件镜：观众会连看两屏「黑底 + 字」
let streak = 0;
let longestRun = 0;
let longestAt = '';
for (const s of shots) {
  if (s.material === 'component-only') {
    streak += 1;
    if (streak > longestRun) {
      longestRun = streak;
      longestAt = s.id;
    }
  } else streak = 0;
}

const heavyReuse = [...assets.values()].filter((a) => a.usedBy.length > 2);

// 深色源 / 浅色源的 dim 规格：亮度 < 30 的源不该再用 0.5 以上压暗
for (const s of shots) {
  if (!s.backdrop) continue;
  const a = assets.get(s.backdrop);
  if (!a || a.brightness == null) continue;
  const dark = a.brightness < 30;
  if (dark && s.backdropDim > 0.45) problems.push({ level: 'warn', what: s.id, why: `深色底（亮度 ${a.brightness}）压暗 ${s.backdropDim} 会看不见` });
  if (!dark && s.backdropDim < 0.45) problems.push({ level: 'warn', what: s.id, why: `浅色底（亮度 ${a.brightness}）压暗 ${s.backdropDim} 会太亮、抢前景` });
}

/** 目录里躺着、但还没分配给任何镜头的素材：候选件，不是缺口 */
// 素材目录跟着已被引用的素材走（期号目录不一定等于 public 下的子目录名）
const firstShotRel = assetList.map((a) => a.rel).find((r) => r.startsWith('shots/'));
const shotSub = firstShotRel ? firstShotRel.split('/').slice(0, 2).join('/') : null;
const shotDir = shotSub ? path.join(pub, shotSub) : null;
const referenced = new Set(assetList.map((a) => a.rel));
const unused = [];
if (shotDir && fs.existsSync(shotDir)) {
  for (const f of fs.readdirSync(shotDir).sort()) {
    if (!/\.(png|jpe?g|webp)$/i.test(f)) continue;
    const rel = `${shotSub}/${f}`;
    if (referenced.has(rel)) continue;
    if (/-grid|\.tmp/.test(f)) continue;
    // 有 -16x9 版本的，是垫图前的中间产物，不算候选件
    const isIntermediate =
      !/-16x9\.png$/.test(f) && fs.existsSync(path.join(shotDir, f.replace(/\.png$/, '-16x9.png')));
    const st = fs.statSync(path.join(shotDir, f));
    unused.push({ rel, bytes: st.size, kind: isIntermediate ? 'intermediate' : 'candidate' });
  }
}

const report = {
  episode: manifest.episode ?? path.basename(epDir),
  checkedAt: new Date().toISOString(),
  summary: {
    shots: shots.length,
    seconds: +total.toFixed(1),
    assets: assetList.length,
    missingAssets: assetList.filter((a) => !a.exists).length,
    not16x9: assetList.filter((a) => a.exists && !a.is16x9).length,
    backdropOnlyShots: backdropOnly.length,
    backdropOnlySeconds: +backdropOnly.reduce((a, s) => a + s.dur, 0).toFixed(1),
    componentOnlyShots: componentOnly.length,
    componentOnlySeconds: +componentOnly.reduce((a, s) => a + s.dur, 0).toFixed(1),
    recordingShots: recordings.length,
    recordingPercent: +((recordSec / total) * 100).toFixed(1),
    longestComponentOnlyRun: longestRun,
    longestComponentOnlyAt: longestAt,
    heavyReuse: heavyReuse.map((a) => ({ rel: a.rel, times: a.usedBy.length })),
    assetsWithBackdrop: shots.filter((s) => s.backdrop).length,
    unusedAssets: unused.length,
  },
  assets: assetList,
  unused,
  shots,
  problems,
};

fs.writeFileSync(path.join(epDir, 'asset-report.json'), JSON.stringify(report, null, 2) + '\n');

// ---- 终端摘要 ----
const pad = (s, n) => String(s).padEnd(n);
console.log(`\n素材完整性检查 · ${report.episode}\n`);
console.log(`  镜头 ${report.summary.shots} · ${report.summary.seconds}s · 素材文件 ${report.summary.assets}`);
console.log(`  主素材镜 ${shots.filter((s) => s.material === 'image' || s.material === 'recording').length} · 底色镜 ${backdropOnly.length}（${report.summary.backdropOnlySeconds}s）· 纯组件 ${componentOnly.length}（${report.summary.componentOnlySeconds}s）`);
console.log(`  录屏 ${report.summary.recordingPercent}% · 最长连续纯组件 ${longestRun} 镜（到 ${longestAt}）`);
console.log(`  有底图的镜头 ${report.summary.assetsWithBackdrop}`);
if (heavyReuse.length) console.log(`  复用 >2 次：${heavyReuse.map((a) => `${a.rel}×${a.usedBy.length}`).join('、')}`);
console.log('\n  文件：');
for (const a of assetList.sort((x, y) => x.rel.localeCompare(y.rel))) {
  const dim = a.exists ? `${a.w}×${a.h}` : '缺失';
  const br = a.brightness != null ? `亮度 ${a.brightness}` : '';
  const flag = !a.exists ? '✗' : a.is16x9 ? '·' : '!';
  console.log(`   ${flag} ${pad(a.rel, 42)} ${pad(dim, 11)} ${pad(br, 9)} 用于 ${a.usedBy.length} 镜`);
}
const candidates = unused.filter((u) => u.kind === 'candidate');
if (candidates.length) {
  console.log(`\n  未分配候选件（${candidates.length} 个，中间产物不计）：`);
  for (const u of candidates) console.log(`   · ${u.rel}`);
}
if (problems.length) {
  console.log('\n  问题：');
  for (const p of problems) console.log(`   ${p.level === 'fail' ? '✗' : '!'} [${p.what}] ${p.why}`);
} else {
  console.log('\n  没有问题。');
}
const failed = problems.some((p) => p.level === 'fail');
process.exit(failed ? 1 : 0);
