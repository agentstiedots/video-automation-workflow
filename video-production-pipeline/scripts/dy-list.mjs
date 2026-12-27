#!/usr/bin/env node
/**
 * 列出抖音搜索结果里的视频（标题 + 时长 + 链接），用已登录的 profile。
 * 用法：node scripts/dy-list.mjs "fredtalk" [--headful]
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const repo = path.resolve(import.meta.dirname, '..');
const q = process.argv[2] ?? 'fredtalk';
const headless = !process.argv.includes('--headful');
const profile = path.join(repo, '.cache', 'dy-profile');

const ctx = await chromium.launchPersistentContext(profile, {
  channel: 'chrome', headless,
  viewport: { width: 1440, height: 940 },
  args: ['--disable-blink-features=AutomationControlled'],
});
const page = ctx.pages()[0] ?? (await ctx.newPage());
await page.goto(`https://www.douyin.com/search/${encodeURIComponent(q)}?type=video`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(5000);

const title = await page.title();
if (/验证码/.test(title)) console.log('⚠ 遇到验证码页，试试 --headful 手动过一次');

const items = await page.$$eval('a[href*="/video/"]', (as) =>
  as.map((a) => {
    const t = (a.closest('li,div')?.innerText ?? a.innerText ?? '').replace(/\s+/g, ' ').trim();
    return { href: a.href, text: t.slice(0, 90) };
  }),
);
const seen = new Set();
const uniq = items.filter((i) => (seen.has(i.href) ? false : (seen.add(i.href), true)));
console.log(`标题：${title} · 命中 ${uniq.length} 条\n`);
uniq.slice(0, 20).forEach((v, i) => console.log(`[${i}] ${v.text}\n     ${v.href}`));
fs.mkdirSync(path.join(repo, 'out', 'watch'), { recursive: true });
fs.writeFileSync(path.join(repo, 'out', 'watch', 'dy-videos.json'), JSON.stringify(uniq.slice(0, 20), null, 2));
await ctx.close();
