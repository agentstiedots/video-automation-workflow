#!/usr/bin/env node
/**
 * 生成「场」——底纹 / 纹理 / 抽象空镜 / 示意图轮廓。
 *
 * 定位（用户定的）：只做垫在真实截图下面的底层，不当证据、不生成界面、不生成中文。
 *
 * 用法：
 *   node scripts/gen-image.mjs --list                 # 看预设
 *   node scripts/gen-image.mjs field papers           # 生成某个预设
 *   node scripts/gen-image.mjs --prompt "..." --name x --size 1536x1024 --quality medium
 *
 * 产出：public/textures/<name>.png + out/image-log.json（记成本与参数）
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

function loadEnv() {
  const f = path.join(ROOT, '.env');
  if (!fs.existsSync(f)) return {};
  const out = {};
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
  }
  return out;
}
const KEY = process.env.OPENAI_API_KEY || loadEnv().OPENAI_API_KEY;
if (!KEY) {
  console.error('✗ 缺 OPENAI_API_KEY');
  process.exit(1);
}

/** 预设：全部是「场」，没有一张带文字或界面 */
const PRESETS = {
  'paper-warm': {
    why: '论文镜头垫底：暖白纸纤维，压暗后当纸的「厚度」',
    prompt:
      'Extreme macro photograph of cold-press watercolor paper, warm off-white, visible cotton fibers, raking side light, very subtle grain, flat scan, no text, no objects, fills the frame',
  },
  'paper-cool': {
    why: '冷白哑面纸，给「官方文档」那一层用',
    prompt:
      'Extreme macro photograph of matte white cartridge paper, cool neutral tone, faint fiber texture, soft even light, flat scan, no text, no objects',
  },
  'grid-blueprint': {
    why: '终端/架构镜头垫底：深色蓝图格线，让画面有「坐标」',
    prompt:
      'Dark charcoal technical drawing paper, faint blueprint grid of thin lighter-grey lines, subtle paper fiber, very low contrast, evenly lit flat scan, no text, no numbers, no objects',
  },
  'grain-dark': {
    why: '深色镜头垫底：35mm 胶片颗粒，消掉纯色的「塑料感」',
    prompt:
      'Underexposed 35mm film scan, near-black surface, fine silver-halide grain, faint dust specks, no subject, no text, fills the frame',
  },
  'halftone': {
    why: '过渡段：半调网点，印厂感，用来做遮罩/转场',
    prompt:
      'Abstract halftone dot pattern on warm white paper, fine 45-degree print screen, black dots varying in size, visible ink texture, no text, no objects',
  },
  'ink-network': {
    why: '示意图轮廓：手绘墨线节点网络，给「流程」当背景',
    prompt:
      'Loose hand-drawn thin ink contour lines forming an abstract network of nodes on off-white paper, single dark-grey ink, technical sketch style, lots of empty space, no text, no labels',
  },
  'vignette-warm': {
    why: '通用暗角：把注意力收到画面中下',
    prompt:
      'Soft radial falloff of warm light over matte neutral paper, brighter center, darkening edges, extremely subtle surface grain, no subject, no text',
  },
  'schematic-lines': {
    why: '示意图轮廓：等距网格上的细线轮廓，给「两层结构」当底',
    prompt:
      'Minimal isometric technical line drawing, thin grey strokes on off-white, abstract boxes and connecting lines suggesting a layered system, no text, no labels, generous negative space',
  },
};

const args = process.argv.slice(2);
const pick = (f, d) => (args.includes(f) ? args[args.indexOf(f) + 1] : d);

if (args.includes('--list') || args.length === 0) {
  console.log('\n预设：\n');
  for (const [k, v] of Object.entries(PRESETS)) console.log(`  ${k.padEnd(16)} ${v.why}`);
  console.log('\n用法：node scripts/gen-image.mjs field paper-warm ink-network\n');
  process.exit(0);
}

const jobs = [];
if (args[0] === '--prompt') {
  jobs.push({ name: pick('--name', `gen-${Date.now()}`), prompt: pick('--prompt') });
} else {
  for (const k of args.filter((a) => !a.startsWith('--'))) {
    if (!PRESETS[k]) {
      console.error(`✗ 没有预设 ${k}（--list 看列表）`);
      process.exit(1);
    }
    jobs.push({ name: k, prompt: PRESETS[k].prompt });
  }
}

const size = pick('--size', '1536x1024');
const quality = pick('--quality', 'low');
const complexity = pick('--complexity', 'low'); // 纹理不需要模型「想」太多
const model = pick('--model', 'gpt-image-2.6-flare');

const outDir = path.join(ROOT, 'public', 'textures');
fs.mkdirSync(outDir, { recursive: true });
const logPath = path.join(ROOT, 'out', 'image-log.json');
const log = fs.existsSync(logPath) ? JSON.parse(fs.readFileSync(logPath, 'utf8')) : [];

for (const job of jobs) {
  const t0 = Date.now();
  process.stdout.write(`→ ${job.name} … `);
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt: job.prompt, size, quality, complexity, n: 1 }),
  });
  const j = await res.json();
  if (!res.ok) {
    console.log(`✗ HTTP ${res.status} ${(j?.error?.message ?? '').slice(0, 200)}`);
    continue;
  }
  const b64 = j?.data?.[0]?.b64_json;
  if (!b64) {
    console.log('✗ 没有拿到图片', JSON.stringify(j).slice(0, 200));
    continue;
  }
  const file = path.join(outDir, `${job.name}.png`);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  const usage = j?.usage ?? {};
  log.push({
    name: job.name, model, size, quality, complexity, prompt: job.prompt,
    file: path.relative(ROOT, file), usage, ms: Date.now() - t0, at: new Date().toISOString(),
  });
  console.log(`✓ ${path.relative(ROOT, file)}  ${((Date.now() - t0) / 1000).toFixed(1)}s  tokens=${JSON.stringify(usage.output_tokens ?? usage)}`);
}

fs.mkdirSync(path.dirname(logPath), { recursive: true });
fs.writeFileSync(logPath, JSON.stringify(log, null, 2));
