import {readFile, stat} from 'node:fs/promises';
import {extname, resolve} from 'node:path';
import {chromium} from 'playwright';

const [art, output, firstLine, secondLine, layout, extra] = process.argv.slice(2);
if (!art || !output || !firstLine || !secondLine || (layout && layout !== '--share') || extra) {
  throw new Error('用法 node scripts/render-portrait-cover.mjs <竖图.png> <封面.png> <首行标题> <强调行> [--share]');
}
if (extname(art).toLowerCase() !== '.png' || extname(output).toLowerCase() !== '.png') {
  throw new Error('底图与成品请使用 PNG');
}
if (await stat(output).then(() => true, () => false)) throw new Error('成品文件已存在，请使用新文件名');

const ink = '#fff9ec';
const highlight = '#ffe349';
const share = layout === '--share';
const viewport = share ? {width: 1440, height: 1080} : {width: 1080, height: 1440};
const browser = await chromium.launch({channel: 'chrome'});
try {
  const page = await browser.newPage({viewport, deviceScaleFactor: 1});
  const src = `data:image/png;base64,${(await readFile(art)).toString('base64')}`;
  await page.setContent(`
    <meta charset="utf-8">
    <style>
      html, body { margin: 0; background: #271911; }
      .cover { position: relative; width: ${viewport.width}px; height: ${viewport.height}px; overflow: hidden; }
      img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
        object-position: center ${share ? '31%' : '50%'}; }
      h1 { position: absolute; top: ${share ? 32 : 66}px; inset-inline: 60px; margin: 0; text-align: center;
        color: ${ink}; font: 900 ${share ? 139 : 178}px/0.98 "PingFang SC", "Hiragino Sans GB", sans-serif;
        letter-spacing: -5px; text-shadow: 0 6px 10px #14090180; }
      .line { display: block; white-space: nowrap; }
      .accent { color: ${highlight}; font-size: ${share ? 176 : 207}px; }
    </style>
    <main class="cover">
      <img src="${src}" alt="">
      <h1><span class="line"></span><span class="line accent"></span></h1>
    </main>`);
  await page.evaluate(async (lines) => {
    await document.querySelector('img').decode();
    await document.fonts.ready;
    [...document.querySelectorAll('.line')].forEach((line, index) => {
      line.textContent = lines[index];
      const measured = document.createRange();
      measured.selectNodeContents(line);
      const largest = parseFloat(getComputedStyle(line).fontSize);
      const width = measured.getBoundingClientRect().width;
      if (width > line.clientWidth) line.style.fontSize = `${Math.floor(largest * line.clientWidth / width)}px`;
    });
  }, [firstLine, secondLine]);
  await page.locator('.cover').screenshot({path: resolve(output)});
} finally {
  await browser.close();
}
