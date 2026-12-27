/**
 * 把真实产物渲成「底图」——给纯组件镜头垫一层真东西。
 *
 * 为什么要这一步：表格和数字浮在纯黑底上，观众读到的就是一张 PPT。
 * 而这些数字本来来自一份真文件（experiments/deepseek-report.json）。
 * 把那份文件本身铺在底下，数字就有了出处，画面也有了信息密度。
 *
 * 产出（都垫成 1920×1080，再交给 pad-shots 统一处理）：
 *   public/shots/002/bg-report.png     deepseek-report.json 在编辑器里（真实内容，行号 + 语法色）
 *   public/shots/002/bg-tasks.png      eval-tasks.json 的题面部分
 *   public/shots/002/bg-eval-src.png   deepseek-eval.mjs 的循环主体
 *
 * 用法：node scripts/gen-bg-shots.mjs && node scripts/pad-shots.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const repo = path.resolve(import.meta.dirname, '..');
const outDir = path.join(repo, 'public', 'shots', '002');
fs.mkdirSync(outDir, { recursive: true });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** 极简 JSON 语法着色：键、字符串、数字、布尔分开 */
const jsonLine = (line) => {
  const e = esc(line);
  return e
    .replace(/(&quot;[^&]*?&quot;)(\s*:)/g, '<span class="k">$1</span>$2')
    .replace(/:\s*(&quot;.*?&quot;)/g, ': <span class="s">$1</span>')
    .replace(/:\s*(-?\d+(?:\.\d+)?)/g, ': <span class="n">$1</span>')
    .replace(/:\s*(null|true|false)/g, ': <span class="b">$1</span>');
};

function editorHtml({ file, code, startLine = 1, title }) {
  const lines = code.split('\n');
  const rows = lines
    .map(
      (l, i) =>
        `<div class="row"><span class="ln">${String(startLine + i).padStart(3, ' ')}</span><span class="cd">${jsonLine(l) || ' '}</span></div>`,
    )
    .join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:1920px;height:1080px;background:#0B0B0E;font-family:ui-monospace,"JetBrains Mono","PingFang SC",monospace}
  .bar{height:52px;display:flex;align-items:center;gap:10px;padding:0 26px;background:#14141A;border-bottom:1px solid rgba(255,255,255,.08)}
  .dot{width:11px;height:11px;border-radius:6px}
  .name{margin-left:14px;font-size:18px;color:rgba(242,242,245,.5);letter-spacing:.02em}
  .body{padding:18px 0 0 0}
  .row{display:flex;font-size:19px;line-height:1.52;white-space:pre}
  .ln{width:74px;text-align:right;padding-right:20px;color:rgba(242,242,245,.20);flex:none}
  .cd{color:rgba(242,242,245,.66)}
  .k{color:#8C86FF}.s{color:#8FD3B6}.n{color:#FFB86C}.b{color:#FF8080}
  </style></head><body>
  <div class="bar">
    <span class="dot" style="background:#FF5F57"></span>
    <span class="dot" style="background:#FEBC2E"></span>
    <span class="dot" style="background:#28C840"></span>
    <span class="name">${esc(title ?? file)}</span>
  </div>
  <div class="body">${rows}</div>
  </body></html>`;
}

const jobs = [];

// 1) 报告文件本身（数字的出处）
{
  const raw = fs.readFileSync(path.join(repo, 'experiments', 'deepseek-report.json'), 'utf8');
  const lines = raw.split('\n');
  jobs.push({
    file: 'bg-report.png',
    html: editorHtml({ file: 'deepseek-report.json', code: lines.slice(0, 46).join('\n'), title: 'experiments/deepseek-report.json', startLine: 1 }),
  });
}

// 2) 题库（五道题的出处）
{
  const raw = fs.readFileSync(path.join(repo, 'experiments', 'eval-tasks.json'), 'utf8');
  const lines = raw.split('\n');
  jobs.push({
    file: 'bg-tasks.png',
    html: editorHtml({ file: 'eval-tasks.json', code: lines.slice(0, 46).join('\n'), title: 'experiments/eval-tasks.json', startLine: 1 }),
  });
}

// 3) 跑批脚本的循环主体（「提候选 → 逐条试跑 → 留规则」在代码里长什么样）
{
  const src = fs.readFileSync(path.join(repo, 'experiments', 'deepseek-eval.mjs'), 'utf8').split('\n');
  // 从「若基线全对」那一段开始截 44 行
  const at = src.findIndex((l) => l.includes('若基线全对'));
  const from = at > 0 ? at - 8 : 100;
  jobs.push({
    file: 'bg-loop.png',
    html: editorHtml({ file: 'deepseek-eval.mjs', code: src.slice(from, from + 44).join('\n'), title: 'experiments/deepseek-eval.mjs', startLine: from + 1 }),
  });
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
for (const job of jobs) {
  await page.setContent(job.html, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(outDir, job.file) });
  console.log(`${job.file}  1920×1080`);
}
await browser.close();
