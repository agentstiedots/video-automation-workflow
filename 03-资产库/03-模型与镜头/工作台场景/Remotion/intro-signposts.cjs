const {chromium} = require('playwright');
const path = require('node:path');

const signposts = [
  {
    name: '开场定位',
    lines: ['我亲自跑开源 AI', '告诉你能做什么、在哪儿卡过'],
    size: [650,109],
    hero: true,
  },
  {
    name: '协作转场',
    lines: ['另一项实验 · Agent 怎么交接任务'],
    size: [600,68],
  },
];

(async()=>{
  const browser=await chromium.launch({
    headless:true,
    executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  });
  try {
    for(const {name,lines,size:[width,height],hero} of signposts){
      const page=await browser.newPage({viewport:{width,height}});
      await page.setContent(`<!DOCTYPE html><meta charset="utf-8"><style>
        *{box-sizing:border-box}
        body{margin:0;color:#223a30;font-family:"PingFang SC",sans-serif;-webkit-font-smoothing:antialiased}
        section {display:inline-flex;flex-direction:column;justify-content:center;gap:4px;
          font-size:${hero?36:34}px;font-weight:650;line-height:1.24;letter-spacing:.2px;
          ${hero?'background:#f5f8eced;border-left:5px solid #367559;padding:8px 15px 8px 17px;border-radius:0 8px 8px 0':'border-left:4px solid #448167;padding:5px 13px;background:#f2f6ecde;border-radius:0 7px 7px 0;'}}
        small {font-size:26px;font-weight:500;color:#3e5e50;}
        </style><section><div>${lines[0]}</div>${lines[1]?'<small>'+lines[1]+'</small>':''}</section>`);
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:path.resolve('../整片联审',name+'.png'),omitBackground:true});
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
