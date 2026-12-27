#!/usr/bin/env node
/**
 * 开一个「登录用」的浏览器窗口，登录态存在本地 profile 里，之后所有脚本共用。
 *
 * 为什么不用临时 context：抖音的登录靠 cookie，进程一关 cookie 就没了。
 * 用 launchPersistentContext + 固定的 userDataDir，登录一次能一直用。
 *
 * 用法：
 *   node scripts/login-browser.mjs            # 默认开抖音
 *   node scripts/login-browser.mjs <url>
 *
 * 登录成功后脚本会打印 LOGIN_OK 并继续挂着（窗口别关），
 * 之后用 scripts/watch-video.mjs --profile .cache/dy-profile 复用这套登录态。
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const repo = path.resolve(import.meta.dirname, '..');
const profile = path.join(repo, '.cache', 'dy-profile');
fs.mkdirSync(profile, { recursive: true });

const url = process.argv.find((a) => a.startsWith('http')) ?? 'https://www.douyin.com';
const browseOnly = process.argv.includes('--browse');

let ctx;
try {
  ctx = await chromium.launchPersistentContext(profile, {
    channel: 'chrome',
    headless: false,
    viewport: { width: 1440, height: 940 },
    args: ['--no-default-browser-check', '--disable-blink-features=AutomationControlled'],
  });
  console.log('浏览器：系统 Chrome');
} catch (e) {
  ctx = await chromium.launchPersistentContext(profile, {
    headless: false,
    viewport: { width: 1440, height: 940 },
    args: ['--no-default-browser-check', '--disable-blink-features=AutomationControlled'],
  });
  console.log('浏览器：Playwright 自带 Chromium（没找到系统 Chrome）');
}

const page = ctx.pages()[0] ?? (await ctx.newPage());
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
await page.bringToFront();

console.log('已打开：', page.url());
console.log('请在这个窗口里扫码登录。登录成功后我会自动识别。\n');

// 只认 cookie：页面文字会骗人（首屏还没渲染完时「登录」两个字就不在正文里）
// 只认「登录后才会有」的那几个。passport_assist_user 这种匿名就有，不能算。
const SESSION_COOKIES = ['sessionid', 'sessionid_ss', 'sid_tt', 'uid_tt', 'uid_tt_ss'];
const isLoggedIn = async () => {
  const cookies = await ctx.cookies('https://www.douyin.com');
  const hit = cookies.filter((c) => SESSION_COOKIES.includes(c.name) && c.value && c.value.length > 8);
  if (hit.length) console.log('  命中登录 cookie：', hit.map((c) => c.name).join(', '));
  return hit.length > 0;
};

let ok = false;
for (let i = 0; i < (browseOnly ? 100000 : 600); i++) {
  // 每 10 秒存一张截图，方便我确认窗口里到底是什么（有没有验证码、是不是空壳）
  if (i % 3 === 0) {
    await page.screenshot({ path: path.join(repo, '.cache', 'dy-shot.png') }).catch(() => {});
  }
  await new Promise((r) => setTimeout(r, 3000));
  if (!browseOnly && (await isLoggedIn())) {
    ok = true;
    const all = await ctx.cookies('https://www.douyin.com');
    fs.writeFileSync(path.join(repo, '.cache', 'dy-login.ok'), JSON.stringify({ at: new Date().toISOString(), cookies: all.map((c) => c.name) }, null, 2));
    console.log(`LOGIN_OK ${new Date().toISOString()}  （登录态已存到 .cache/dy-profile）`);
    console.log('窗口先别关，我接下来直接用这套 session 抽帧。');
    break;
  }
  if (browseOnly && i % 5 === 4) {
    console.log(`  [browse] ${await page.title()} · ${page.url()}`);
  }
  if (!browseOnly && i % 10 === 9) {
    const cookies = await ctx.cookies('https://www.douyin.com');
    console.log(`  等待登录… ${(i + 1) * 3}s · 当前 cookie ${cookies.length} 条，标题「${await page.title()}」`);
  }
}

if (!ok) console.log('超时未检测到登录（10 分钟）。窗口留着，你也可以手动跑一次。');

// 挂着不退出：窗口关掉时进程自然结束
await new Promise(() => {});
