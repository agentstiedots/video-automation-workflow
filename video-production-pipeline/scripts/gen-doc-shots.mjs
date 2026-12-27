/**
 * 生成「真实文件截图」——把模型实际读到的原文渲染成一张可直接进画面的文档图。
 *
 * 为什么不用真实录屏：这两份合同是纯文本输入，模型看到的就是这些字符。
 * 渲染成文档是为了让「第十一条」这种条款能在 1080p 里被看见，不改变任何原文。
 *
 * 产出：
 *   public/shots/002/contract-a.png  第 002 期 T6 题面（第十一条 自动顺延，没写日期）
 *   public/shots/002/contract-b.png  experiments/002-contract-renewal.txt（第八条 写了日期）
 *
 * 原文来源：
 *   A: experiments/eval-tasks.json → T6-decoy-long.task（逐字，含题干与输出要求）
 *   B: experiments/002-contract-renewal.txt
 *
 * 用法：node scripts/gen-doc-shots.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const repo = path.resolve(import.meta.dirname, '..');
const outDir = path.join(repo, 'public', 'shots', '002');
fs.mkdirSync(outDir, { recursive: true });

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** 把纯文本按行渲染；命中 highlight 的行加底色和左侧竖条 */
function render(title, lines, highlight) {
  const body = lines
    .map((raw) => {
      const line = raw.trimEnd();
      if (!line) return '<div class="gap"></div>';
      const hit = highlight.test(line);
      return `<div class="row${hit ? ' hit' : ''}">${esc(line)}</div>`;
    })
    .join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:1360px;background:#F5F4F1;font-family:"PingFang SC",system-ui,sans-serif}
  .doc{width:1360px;background:#FFFFFF;padding:56px 64px 64px;border:1px solid rgba(0,0,0,0.10)}
  .kicker{font-size:22px;letter-spacing:.14em;color:rgba(10,10,12,.42);text-transform:uppercase;margin-bottom:10px}
  h1{font-size:30px;font-weight:620;color:#0A0A0C;letter-spacing:.01em;margin-bottom:30px}
  .row{font-size:25px;line-height:1.72;color:rgba(10,10,12,.86);padding:2px 0 2px 14px;border-left:3px solid transparent}
  .row.hit{background:rgba(99,91,255,.10);border-left-color:#635BFF;color:#0A0A0C;font-weight:520}
  .gap{height:14px}
  </style></head><body><div class="doc">
  <div class="kicker">${esc(title.kicker)}</div>
  <h1>${esc(title.name)}</h1>
  ${body}
  </div></body></html>`;
}

const tasks = JSON.parse(fs.readFileSync(path.join(repo, 'experiments', 'eval-tasks.json'), 'utf8'));
const t6 = tasks.find((t) => t.id === 'T6-decoy-long');
if (!t6) throw new Error('找不到 T6-decoy-long');

const jobA = {
  file: 'contract-a.png',
  html: render(
    { kicker: 'input · T6 题面原文', name: '实验用合同（无续约日期）' },
    t6.task.split('\n'),
    /第十一条/,
  ),
};

const jobB = {
  file: 'contract-b.png',
  html: render(
    { kicker: 'input · 正样本', name: '换了写明续约日期的合同' },
    fs.readFileSync(path.join(repo, 'experiments', '002-contract-renewal.txt'), 'utf8').split('\n'),
    /第八条/,
  ),
};

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 1440, height: 2200 } });
for (const job of [jobA, jobB]) {
  await page.setContent(job.html, { waitUntil: 'load' });
  const el = await page.$('.doc');
  const box = await el.boundingBox();

  // 整份文档
  await el.screenshot({ path: path.join(outDir, job.file) });

  // 局部：从高亮条款的上一行裁到文档末尾——1080p 里整份文档的字太小，
  // 真正要观众读的只有这一条和它下面那问句。
  const hit = await page.$('.row.hit');
  const hb = await hit.boundingBox();
  const top = Math.max(box.y, hb.y - 132);
  await page.screenshot({
    path: path.join(outDir, job.file.replace('.png', '-focus.png')),
    clip: { x: box.x, y: top, width: box.width, height: box.y + box.height - top },
  });
  console.log(`${job.file}  ${Math.round(box.width)}×${Math.round(box.height)}  @2x  （+ focus 版）`);
}
await browser.close();
