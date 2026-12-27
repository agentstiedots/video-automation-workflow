const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url = pathToFileURL(path.resolve('output/liu-dadan-work-habits/年会预算.html')).href;
const out=path.resolve('output/liu-dadan-work-habits-archive/04-motion');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--disable-extensions','--disable-sync']});
 try {
  const p=await browser.newPage({viewport:{width:390,height:900},deviceScaleFactor:4,offline:true,reducedMotion:'reduce'});
  await p.goto(url);
  const snap=async name=>{
   await p.screenshot({path:path.join(out,name+'.png')});
   console.log(name,await p.textContent('#cost'),await p.textContent('#balance'));
  };
  await snap('full80');
  await p.click('#plus');
  await snap('full81');
  const rects={};
  for (const key of ['.book','.hall','.bill','.count','#plus','#basic','#verdict','#seatmap svg:last-child','#save'])rects[key]=await p.locator(key).boundingBox();
  console.log(rects);
  fs.writeFileSync(path.join(out,'coords.json'), JSON.stringify(rects,null,2));
  await p.click('#basic');await snap('save81');
  const d=p.waitForEvent('download');
  await p.click('#save');await (await d).saveAs(path.join(out,'年会方案-81人.txt'));
  for(let i=0;i<5;i++)await p.click('#plus');await snap('save86');
  await p.click('#reset');await p.click('#minus');await snap('full79');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
