// Typeset a series cover from an existing centered 16:9 studio plate and the host artwork.
const fs = require('node:fs');
const path = require('node:path');
const {homedir} = require('node:os');
const puppeteer = require('puppeteer');

const [plate, prefix, row1, row2, row3, label = '刘大胆　/　企业软件拆解',
  host = '03-资产库/02-人物与封面/刘大胆人物母版.png'] = process.argv.slice(2);
if (!row3) throw new Error('需要主视觉、输出文件前缀、三行标题。另可指定栏目名和人物图片。');
const preset = {
  '16x9': {w:1920, h:1080, left:104, top:76, eyebrow:35, y:166, step:155, fs:141, max:805, art:[1332,521,1925], avatar:[98,666,401]},
  '4x3':  {w:1440, h:1080, left:80, top:76, eyebrow:32, y:160, step:135, fs:123, max:642, art:[1019,614,1390], avatar:[70,619,438]},
  '3x4':  {w:1080, h:1440, left:76, top:82, eyebrow:35, y:175, step:155, fs:144, max:935, art:[620,1000,1505], avatar:[23,1020,400]},
};
function fileData(file, type) {
  const bytes = fs.readFileSync(file);
  return 'data:' + (type || (bytes[0] === 137 ? 'image/png' : 'image/jpeg')) + ';base64,' + bytes.toString('base64');
}
const assets = {
  plate: fileData(plate), host: fileData(host),
  font: fileData(path.join(homedir(),'Library/Fonts/SourceHanSansCN-Heavy.otf'),'font/otf')
};
(async () => {
  const browser = await puppeteer.launch({headless:true, executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      args:['--disable-background-networking','--disable-extensions','--no-first-run']});
  try {
    const page = await browser.newPage();
    await page.setOfflineMode(true);
    await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><style>html{height:100%;width:100%;background:#e4eaf0}body{width:100%;height:100%;margin:0;overflow:hidden;position:absolute;inset:0}body>*{position:absolute}img{display:block;height:auto}header{display:flex;align-items:center;gap:.55em;color:#085aba}header:before{content:"";background:currentColor;width:1.12em;height:.19em;border-radius:.09em}div,header{white-space:pre;line-height:1.08;font-family:Han,sans-serif;font-weight:900}div{letter-spacing:-.024em}</style><body><img id="art"><img id="host"><header></header><div></div><div></div><div></div></body></html>');
    await page.evaluate(async ({assets,label,rows}) => {
      const face = new FontFace('Han','url('+assets.font+')',{weight:'900'});
      document.fonts.add(await face.load());
      document.querySelector('header').textContent=label;
      document.querySelectorAll('div').forEach((e,i)=>{ e.textContent=rows[i] });
      const [plate,host] = document.images;
      plate.src=assets.plate; host.src=assets.host;
      await Promise.all([plate.decode(),host.decode(),document.fonts.ready]);
    },{assets,label,rows:[row1,row2,row3]});
    for (const [tag,c] of Object.entries(preset)) {
      const file=prefix+'-'+tag+'.jpg';
      if (fs.existsSync(file)) throw new Error('文件已存在 '+file);
      await page.setViewport({width:c.w,height:c.h,deviceScaleFactor:1});
      const metrics=await page.evaluate(c=>{
        const px = n=>n+'px';
        function place(e,x,y,w) {
          Object.assign(e.style,{left:px(x),top:px(y),width:w?px(w):'auto'});
        }
        document.body.style.background='radial-gradient(ellipse 85% 85% at 24% 26%,#fafbfc 0%,#edf1f6 55%,#d6dfe9 100%)';
        const [art,host]=document.images;
        const [cx,cy,aw]=c.art;
        place(art,cx-aw/2,cy-aw*9/32,aw);
        art.style.maskImage='radial-gradient(ellipse 38% 57% at 50% 55%,black 72%,transparent 99%),linear-gradient(transparent,black 13%,black 95.7%,transparent 100%)'; art.style.maskComposite='intersect';
        place(host,...c.avatar);
        const header=document.querySelector('header');
        place(header,c.left,c.top); header.style.fontSize=px(c.eyebrow);
        return [...document.querySelectorAll('div')].map((e,i)=>{
          place(e,c.left-4,c.y+i*c.step);
          e.style.color=i===2?'#075ecc':'#0d1b32';
          e.style.fontSize=px(c.fs);
          if (e.offsetWidth>c.max) e.style.fontSize=px(Math.floor(c.fs*c.max/e.offsetWidth));
          return [e.offsetWidth,e.offsetHeight, e.style.fontSize];
        });
      },c);
      await page.screenshot({path:file,type:'jpeg',quality:97});
      console.log(file,metrics);
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e.message); process.exitCode=1});
