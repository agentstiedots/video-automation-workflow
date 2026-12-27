const {once} = require('node:events');
const {spawn} = require('node:child_process');
const {mkdir, writeFile} = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('playwright');

const FPS = 24;
const FRAMES = 204;

async function main() {
  const [, , localUrl, destination, mode] = process.argv;
  const browser = await chromium.launch({channel: 'chrome', headless: true, args: ['--use-angle=metal']});
  try {
    const page = await browser.newPage({viewport: {width: 1920, height: 1080}});
    page.on('pageerror', error => console.error(error));
    await page.goto(`${localUrl}?capture`);
    await page.waitForFunction(() => typeof window.renderFactoryFrame === 'function');
    const jpeg = async (second) => Buffer.from(await page.evaluate((time) => {
      window.renderFactoryFrame(time);
      return document.querySelector('canvas').toDataURL('image/jpeg', .97).split(',')[1];
    }, second), 'base64');

    if (mode === 'stills') {
      await mkdir(destination, {recursive: true});
      for (const t of [.28, .79, 2.3, 2.94, 3.64, 4.60, 4.96, 5.48, 6.60, 7.36, 8.25]) {
        await writeFile(path.join(destination, `frame-${t.toFixed(2)}.jpg`), await jpeg(t));
      }
      return;
    }

    const ffmpeg = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(FPS),
      '-f', 'image2pipe', '-vcodec', 'mjpeg', '-i', '-', '-vf', 'scale=out_color_matrix=bt709,format=yuv420p',
      '-c:v', 'libx264', '-threads', '4', '-crf', '15', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-colorspace', 'bt709', '-movflags', '+faststart', destination], {stdio:['pipe','inherit','inherit']});
    const encoderFinished = once(ffmpeg, 'exit');
    try {
      for (let frame = 0; frame < FRAMES; frame++) {
        if (!ffmpeg.stdin.write(await jpeg(frame / FPS))) await once(ffmpeg.stdin, 'drain');
        if ((frame + 1) % 48 === 0) console.log(`Rendered ${frame + 1}/${FRAMES}`);
      }
    } finally {
      ffmpeg.stdin.end();
    }
    const [code] = await encoderFinished;
    if (code !== 0) throw new Error(`FFmpeg exited with ${code}`);
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
