const {chromium} = require("playwright");
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const out = path.resolve('output/liu-dadan-work-habits-archive/06-review');
const url = pathToFileURL(path.resolve('output/liu-dadan-work-habits/年会预算.html')).href;
const money = n=>'¥'+n.toLocaleString('zh-CN');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--disable-extensions','--disable-sync']});
try{
 const p=await browser.newPage({viewport:{width:1240,height:860},offline:true});
 const issues=[];
 p.on('pageerror',e=>issues.push(e.message));p.on('request',req=>{if(/^http/.test(req.url()))issues.push(req.url())});
 await p.goto(url);p.setDefaultTimeout(3500);
 const snap=name=>p.screenshot({path:path.join(out,name+'.png'),fullPage:true,animations:"disabled"});
 await snap('桌面');
 console.log(await p.locator('body').innerText(),issues);
 const test=async(n,f=5000,price=1800,limit=20000)=>{
  const k=Math.ceil(n/10),cost=k*price+f,balance=limit-cost;
  const result=await p.evaluate(()=>['headcount','tables','cost','balance'].map(x=>document.getElementById(x).textContent));
  assert.deepEqual(result,[String(n),String(k),money(cost),balance===0?'刚好用完':(balance>0?'剩余 ':'超出 ')+money(Math.abs(balance))]);
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 };
 await test(80);await p.click('#plus');await test(81);
 await p.setViewportSize({width:390,height:844});await snap('手机');
 await p.click('#basic');await test(81,5000,1600);
 const event=p.waitForEvent('download');await p.click('#save');const file=await event;
 const text=fs.readFileSync(await file.path(),'utf8');assert(text.includes('9 桌')&&text.includes('¥19,400')&&text.includes('¥600'));console.log(text);
 await p.click('#reset');await test(80);
 await p.locator('#headcount').press('ArrowRight');await test(81);
 await p.click('#options summary');
 for(const [id,v] of [['fixed','3800'],['menu1','1900'],['budget','20900']]){
  await p.fill('#'+id,v);await p.press('#'+id,'Enter');
 }
 await test(81,3800,1900,20900);
 await p.click('#reset');
 let b=await p.locator('#headcount').boundingBox();
 await p.mouse.move(b.x+10,b.y+12);await p.mouse.down();await p.mouse.move(b.x+86,b.y+12,{steps:9});await p.mouse.up();
 const dragged=+(await p.textContent('#headcount'));console.log('drag',dragged);assert(dragged>80);await test(dragged);
 await p.click('#reset');await p.setViewportSize({width:320,height:740});
 for(let i=80;i>1;i--)await p.locator('#minus').evaluate(el=>el.click());
 await test(1);assert(await p.locator('#minus').isDisabled());
 for(let i=2;i<=90;i++){await p.locator('#plus').evaluate(el=>el.click());await test(i)}
 assert(await p.locator('#plus').isDisabled());await p.click('#basic');await test(90,5000,1600);
 for(let i=89;i>=1;i--){await p.locator('#minus').evaluate(el=>el.click());await test(i,5000,1600)}
 assert.deepEqual(issues,[]);
 console.log('PASS: 1–90 x both prices, keyboard, drag, +/-, settings, quote, export, zero network requests.');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
