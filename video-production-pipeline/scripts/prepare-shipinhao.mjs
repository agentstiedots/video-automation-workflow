import {execFileSync} from 'node:child_process';
import {readFileSync, statSync} from 'node:fs';
import {homedir} from 'node:os';
import {basename, dirname, join, resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';

const origin = 'https://channels.weixin.qq.com';
const createPath = '/platform/post/create';
const session = 'shipinhao-creator';
const profile = join(homedir(), 'Library', 'Application Support', 'Video Pipeline', 'shipinhao');

function probe(filename) {
  return JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries',
    'stream=codec_type,codec_name,width,height:format=duration', '-of', 'json', filename], {encoding: 'utf8'}));
}

function preflight(manifestPath) {
  const {video, cover, account, shortTitle, description, tags = []} = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (typeof shortTitle !== 'string' || !shortTitle.trim() || Array.from(shortTitle).length > 30) {
    throw new Error('shortTitle 需要填写，项目当前采用 30 字以内的短标题');
  }
  if (!Array.isArray(tags) || tags.length > 3 || tags.some((tag) => typeof tag !== 'string' || !/^[\p{L}\p{N}_]+$/u.test(tag))) {
    throw new Error('tags 最多 3 项，请填写不带井号或空格的话题名称');
  }
  const text = [description, tags.map((tag) => `#${tag}`).join(' ')].filter(Boolean).join('\n\n');
  if (typeof description !== 'string' || !description.trim() || Array.from(text).length > 1000) {
    throw new Error('description 需要填写，和话题合计不得超过项目采用的 1000 字');
  }
  const locate = (name, ext, label) => {
    if (typeof name !== 'string' || !ext.test(name)) throw new Error(`${label}格式不符`);
    const file = resolve(dirname(manifestPath), name);
    if (!statSync(file).isFile()) throw new Error(`${label}必须是本地文件`);
    return file;
  };
  const videoPath = locate(video, /\.mp4$/i, '视频');
  const coverPath = locate(cover, /\.(png|jpe?g)$/i, '封面');
  const movie = probe(videoPath);
  const picture = probe(coverPath).streams.find((stream) => stream.codec_type === 'video');
  const image = movie.streams.find((stream) => stream.codec_type === 'video');
  const seconds = Number(movie.format.duration);
  if (!image || !movie.streams.some((stream) => stream.codec_type === 'audio') || !Number.isFinite(seconds) || seconds <= 0) {
    throw new Error('需要时长有效的成片，以及一条视频轨和一条音轨');
  }
  if (!picture?.width || !picture.height) throw new Error('无法读取封面尺寸');
  return {
    videoPath, coverPath, account, shortTitle, text,
    summary: {video, cover, account, shortTitle, tags, seconds, resolution: `${image.width}×${image.height}`,
      coverResolution: `${picture.width}×${picture.height}`},
  };
}

function browserCommand(args) {
  return execFileSync('agent-browser', args, {encoding: 'utf8', timeout: 35000}).trim();
}

async function waitForUnique(page, lookup, name, timeout = 20000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    const match = lookup(page);
    if (await match.count() === 1) return match;
    await delay(400);
  }
  throw new Error(`找不到唯一的${name}，请在视频号助手核对当前页面`);
}

const titleField = (frame) => frame.locator('input[placeholder*="短标题"]:visible');
const descriptionField = (frame) => frame.locator('[contenteditable][data-placeholder*="描述"]:visible, .post-desc-box [contenteditable]:visible');
const videoField = (frame) => frame.locator('input[type="file"][accept*="video" i], input[type="file"][accept*=".mp4" i]');
const coverField = (frame) => frame.locator('input[type="file"][accept*="image" i], input[type="file"][accept*=".png" i], input[type="file"][accept*=".jpg" i]');
const normalize = (text) => text.replace(/\s+/g, ' ').trim();

async function stage(page, plan) {
  if (!plan.account || !await page.getByText(plan.account, {exact: true}).filter({visible: true}).count()) {
    throw new Error('请在发布清单填写 account，并登录到该视频号');
  }
  const title = await waitForUnique(page, titleField, '短标题');
  const description = await waitForUnique(page, descriptionField, '视频描述');
  if (await title.inputValue() || normalize(await description.innerText())
    || await page.getByText('封面预览', {exact: true}).filter({visible: true}).count()) {
    throw new Error('发表页已有内容，保留现场，请先检查现有草稿');
  }
  const video = await waitForUnique(page, videoField, '视频上传控件');
  if (await video.evaluate((input) => input.files.length)) throw new Error('发表页已经选择了视频，请检查现有草稿');
  await video.setInputFiles(plan.videoPath);
  console.log(`已向页面选择视频 ${basename(plan.videoPath)}，正在等待编辑区`);
  await title.fill(plan.shortTitle);
  await description.click();
  await page.keyboard.insertText(plan.text);
  await description.blur();
  if (await title.inputValue() !== plan.shortTitle || normalize(await description.innerText()) !== normalize(plan.text)) {
    throw new Error('页面文案回读不一致，请核对当前输入');
  }

  const editCover = await waitForUnique(page, (frame) =>
    frame.locator('.vertical-cover-wrap').getByText('编辑', {exact: true}), '个人主页 3:4 封面编辑入口', 120000);
  await editCover.click();
  const cover = await waitForUnique(page, coverField, '图片上传控件');
  await cover.setInputFiles(plan.coverPath);
  console.log(`已向封面编辑器选择 ${basename(plan.coverPath)}。请在页面核对裁切与保存封面，再确认视频处理状态和发布设置。`);
  console.log('短标题和描述已回读核对。');
}

async function openOrAttach() {
  let endpoint;
  try {
    endpoint = browserCommand(['--session', session, 'get', 'cdp-url']);
  } catch {
    browserCommand(['--headed', '--session', session, '--profile', profile, 'open', `${origin}${createPath}`]);
    endpoint = browserCommand(['--session', session, 'get', 'cdp-url']);
  }
  const browser = await chromium.connectOverCDP(endpoint);
  const pages = browser.contexts().flatMap((context) => context.pages())
    .filter((page) => page.url().startsWith(`${origin}/`));
  if (pages.length !== 1) {
    await browser.close();
    throw new Error('请在专用浏览器会话保留一个视频号助手标签页');
  }
  return {browser, page: pages[0]};
}

try {
  const {values, positionals} = parseArgs({allowPositionals: true, options: {stage: {type: 'boolean'}}});
  if (positionals.length !== 1) throw new Error('用法 node scripts/prepare-shipinhao.mjs <视频号发布.json> [--stage]');
  const plan = preflight(resolve(positionals[0]));
  console.log(JSON.stringify(plan.summary, null, 2));
  if (values.stage) {
    const {browser, page} = await openOrAttach();
    try {
      if (!new URL(page.url()).pathname.startsWith('/login') && new URL(page.url()).pathname !== createPath) {
        await page.goto(`${origin}${createPath}`, {waitUntil: 'domcontentloaded'});
      }
      await page.bringToFront();
      if (new URL(page.url()).pathname.startsWith('/login')) throw new Error('请先在视频号助手扫码登录并选定账号');
      if (new URL(page.url()).pathname !== createPath) throw new Error('请打开目标账号的发表视频页');
      await stage(page, plan);
    } finally {
      await browser.close();
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
