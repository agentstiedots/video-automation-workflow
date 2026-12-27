/**
 * 把「真的跑了一遍官方 demo」的产物做成素材。
 *
 * 为什么值得做：`harness2-demo` 是官方仓库自带的确定性 demo，不需要任何凭证。
 * 它跑完会在磁盘上写出一整棵目录：base/（harness 的五个组件）、library/（每次选中的
 * harness 全量存下来 + EXPERIENCE.md）、executions/。这棵树本身就是这一期最好的证据——
 * 尤其 EXPERIENCE.md 里的 `cue` 字段，就是我们说的「什么情况下该试哪种改法」。
 *
 * 输入：/tmp/h2-demo-live（真实运行产物）、data/h2-demo-run.jsonl（真实 stdout + 时间戳）
 * 产出：public/shots/002/h2-*.png
 *
 * 用法：node scripts/gen-h2-shots.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const repo = path.resolve(import.meta.dirname, '..');
const outDir = path.join(repo, 'public', 'shots', '002');
const run = process.env.H2_RUN ?? '/tmp/h2-demo-live';
const jsonl = path.join(repo, 'data', 'h2-demo-run.jsonl');
fs.mkdirSync(outDir, { recursive: true });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const shell = (title, body, { accent = false } = {}) => `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
body{width:1920px;height:1080px;background:#0B0B0E;font-family:ui-monospace,"JetBrains Mono",monospace}
.bar{height:52px;display:flex;align-items:center;gap:10px;padding:0 24px;background:#14141A;border-bottom:1px solid rgba(255,255,255,.08)}
.dot{width:11px;height:11px;border-radius:6px}
.name{margin-left:14px;font-size:18px;color:rgba(242,242,245,.48)}
.body{padding:26px 34px;font-size:21px;line-height:1.62;color:rgba(242,242,245,.82);white-space:pre-wrap}
.hi{color:#8C86FF}.dim{color:rgba(242,242,245,.42)}.ok{color:#3DDC97}
.ln{color:rgba(242,242,245,.22);display:inline-block;width:46px}
</style></head><body>
<div class="bar"><span class="dot" style="background:#FF5F57"></span><span class="dot" style="background:#FEBC2E"></span><span class="dot" style="background:#28C840"></span>
<span class="name">${esc(title)}</span></div>
<div class="body">${body}</div></body></html>`;

/** 1) 真实 stdout（带原始时间戳，用来做逐字回放） */
const rows = fs
  .readFileSync(jsonl, 'utf8')
  .trim()
  .split('\n')
  .map((l) => JSON.parse(l));
const termLines = rows
  .map((r) => `<span class="ln">${(r.ms / 1000).toFixed(1)}s</span><span class="hi">${esc(r.text.replace(/\n$/, ''))}</span>`)
  .join('\n');

/** 2) 真实目录树：从磁盘读，不手写 */
function tree(dir, prefix = '', depth = 0) {
  const items = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => !d.name.startsWith('.'));
  items.sort((a, b) => (b.isDirectory() ? 1 : 0) - (a.isDirectory() ? 1 : 0) || a.name.localeCompare(b.name));
  const lines = [];
  items.forEach((d, i) => {
    if (depth > 3) return;
    const last = i === items.length - 1;
    lines.push(`${prefix}${last ? '└─ ' : '├─ '}${d.name}${d.isDirectory() ? '/' : ''}`);
    if (d.isDirectory()) lines.push(...tree(path.join(dir, d.name), prefix + (last ? '   ' : '│  '), depth + 1));
  });
  return lines;
}
const treeText = tree(run).slice(0, 26).join('\n');

/** 3) EXPERIENCE.md：官方 demo 自己写的「为什么选它 / 每条改动干了什么 / 可迁移经验」 */
const expPath = path.join(run, 'library/k2/agg/accounting/harnesses/ledger-2/EXPERIENCE.md');
const expText = fs.readFileSync(expPath, 'utf8');
const expHi = esc(expText)
  .replace(/^(## .*)$/gm, '<span class="hi">$1</span>')
  .replace(/(\*\*cue\*\*:.*)$/gm, '<span class="hi">$1</span>')
  .replace(/(\*\*lesson\*\*:.*)$/gm, '<span class="ok">$1</span>');

/** 4) demo.json 的汇总数字（真实：28 次执行 / 32 次改 harness） */
const demo = JSON.parse(fs.readFileSync(path.join(run, 'demo.json'), 'utf8'));

const jobs = [
  {
    file: 'h2-demo-term.png',
    html: shell('harness2-demo --mode both', `<span class="dim">$</span> ${esc('harness2-demo --mode both')}\n\n${termLines}`),
  },
  { file: 'h2-demo-tree.png', html: shell(`tree ${run}`, esc(treeText)) },
  { file: 'h2-experience.png', html: shell('library/k2/agg/accounting/harnesses/ledger-2/EXPERIENCE.md', expHi) },
  {
    file: 'h2-demo-counts.png',
    html: shell(
      'demo.json',
      `<span class="dim">// 官方 demo 跑完之后写的汇总</span>\n\n` +
        `<span class="hi">n_tasks</span>         ${demo.n_tasks}\n` +
        `<span class="hi">done / failed</span>   ${demo.done} / ${demo.failed}\n` +
        `<span class="hi">execution_count</span> ${demo.execution_count}\n` +
        `<span class="hi">editor_calls</span>    ${demo.editor_calls}`,
    ),
  },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
for (const j of jobs) {
  await page.setContent(j.html, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(outDir, j.file) });
  console.log(`${j.file}  1920×1080`);
}
await browser.close();
