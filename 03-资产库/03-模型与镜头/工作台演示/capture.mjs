import assert from 'node:assert/strict';
import {copyFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {start} from './server.mjs';

const output=path.join(import.meta.dirname,'..','证据');
const frames=path.resolve(process.argv[2] || '/tmp/openui-workbench-v4');
const probe=process.argv.includes('--probe');
const note='周五发新版报价';
const record='[data-open-record="HJ-726"]';
const beforeRow='.rd-related .rd-row';
const afterRow='button.rd-row';
const directory='[role="tab"]:has-text("客户目录")';
const notesStorage='hengchuan.HJ-726.OP-57.followups';
const evidence={};
const pad=(n)=>String(n).padStart(4,'0')+'.jpg';
const round=(f)=>Math.round(f/30*1000)/1000;
const savedNode='.rd-history li:first-child strong';
const typography={};

for(const name of ['before','after']) await mkdir(path.join(frames,name),{recursive:true});
const app=await start();
try {
  const context=await app.browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:3});
  const page=await context.newPage();
  page.setDefaultTimeout(8500);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const visible=async(selector)=>page.locator(selector).first().waitFor({state:'visible'});
  const photo=async(label)=>page.screenshot({path:path.join(output,label+'.png'),animations:'disabled'});
  const sizeOf=async(selector)=>page.locator(selector).first().boundingBox();
  const position={x:985,y:534};
  const goto=async(mode)=>{
    await page.goto(app.url+'?mode='+mode);
    await visible('.rd-page');
    await page.evaluate(()=>document.fonts.ready);
  };
  const inDevice=async(selector)=>{
    const target=await sizeOf(selector);
    const device=await sizeOf('#device');
    assert(target && device && target.y>=device.y && target.y+target.height<=device.y+device.height,
      selector+' must fit the captured workspace: '+JSON.stringify({target,device}));
  };
  const point=async({sel,rx=.5,ry=.5})=>{
    const box=await sizeOf(sel);
    assert(box,sel+' should exist');
    return {x:box.x+box.width*rx,y:box.y+box.height*ry};
  };
  let pulseAt=null;
  const click=async(f,mark=true)=>{
    if(mark) pulseAt={...position,f};
    await page.mouse.click(position.x,position.y);
  };
  await goto('before');
  assert.equal(await page.locator(beforeRow).count(),1);
  assert.equal(await page.locator('button.rd-row').count(),0);
  assert((await sizeOf('.rd-next')).y>=(await sizeOf('#device')).y+(await sizeOf('#device')).height);
  typography.before=await page.locator('.rd-identity h3,.rd-fields dd,.rd-related .rd-row strong').evaluateAll(nodes=>nodes.map(n=>({text:n.textContent,size:parseFloat(getComputedStyle(n).fontSize),family:getComputedStyle(n).fontFamily})));
  assert(typography.before.every(item=>item.family.startsWith('"PingFang SC"')));
  await photo('01-OpenUI修前首屏');
  await writeFile(path.join(output,'修前.lang'),await page.evaluate(()=>window.activeOpenUIProgram));
  const move=(from,to,sel,rx,ry)=>({from,to,sel,rx,ry});
  async function take(mode,count,moves,actions,reuse) {
    let last;
    let course;
    for(let f=0;f<count;f++){
      const file=path.join(frames,mode,pad(f));
      if (probe && !moves.some(m=>f===m.from||f===m.to) && !actions[f]
          && ![0,44,134,146,156,169,280,317,346,374,392,411,654].includes(f)) continue;
      if (!probe&&last&&reuse.some(([a,b])=>f>=a&&f<=b)) {
        await copyFile(last,file);
        continue;
      }
      const m=moves.find(e=>f>=e.from&&f<=e.to);
      if(m) {
        if(f===m.from) course={origin:{...position},dest:await point(m)};
        const p=(f-m.from)/(m.to-m.from);
        const mix=p*p*(3-2*p);
        position.x=course.origin.x+(course.dest.x-course.origin.x)*mix;
        position.y=course.origin.y+(course.dest.y-course.origin.y)*mix;
      }
      const outgoingClick=mode==='after'&&f===391;
      if(outgoingClick) pulseAt={...position,f};
      else if(actions[f]) await actions[f](f);
      if(mode==='after'&&f>=145&&f<157) {
        await page.locator('#drawer').evaluate((el,p)=>{
          el.style.transform='translateX('+((1-p)**3*100)+'%)';
          el.style.opacity=Math.min(1,.54+p*.92);
        },(f-145)/11);
      }
      await page.mouse.move(position.x,position.y);
      const isNewDocument=mode==='after'&&f>=392&&pulseAt?.f===391;
      const localPulse=!isNewDocument&&f>=pulseAt?.f&&f-pulseAt.f<=17?pulseAt:null;
      const pointer=!(mode==='after'&&f>=392&&f<399);
      await page.evaluate(({mode,f,x,y,localPulse,pointer})=>window.drawActor(mode,f,x,y,pointer,localPulse),
        {mode,f,...position,localPulse,pointer});
      await page.screenshot({type:'jpeg',quality:96,path:file});
      if(outgoingClick) await actions[f](f);
      last=file;
    }
    console.log(mode,probe?'probe complete':count+' frames ready');
  }
  await take('before',135,[
    move(9,33,'.rd-fields>div:first-child',.53,.55),move(63,85,beforeRow,.47,.59)
  ],{
    85:async f=>{
      await inDevice(beforeRow);
      await click(f);
      assert.equal(await page.locator('#drawer:visible').count(),0);
      evidence.before={clicked:round(f),element:'OpenUI RecordRelatedList text row',detailOpened:false};
    }
  },[[1,8],[34,42],[105,134]]);

  await goto('after');
  await inDevice('.rd-next');
  await inDevice(afterRow);
  await visible('.rd-history');
  assert.equal(await page.getByText(note,{exact:true}).count(),0);
  await page.getByRole('button',{name:'档案详情',exact:true}).click();
  await visible('.rd-tabs .rd-fields');
  assert.match(await page.locator('.rd-tabs .rd-fields').innerText(),/HJ-726[\s\S]*OP-57/);
  await page.getByRole('button',{name:'关联商机',exact:true}).click();
  await visible(afterRow);
  typography.after=await page.locator('.rd-identity h3,.rd-highlights dd,.rd-next strong,.rd-history li strong,.rd-related .rd-row strong').evaluateAll(nodes=>nodes.map(n=>({text:n.textContent,size:parseFloat(getComputedStyle(n).fontSize),family:getComputedStyle(n).fontFamily})));
  assert.deepEqual([...new Set(typography.after.map(t=>t.size))].sort((a,b)=>a-b),[13,15,23]);
  assert(typography.after.every(item=>item.family.startsWith('"PingFang SC"')));
  await photo('02-OpenUI修后首屏');
  const regions=await page.locator('.rd-page,.rd-next,.rd-history,.rd-tabs').evaluateAll(nodes=>nodes.map(e=>({name:e.className,rect:e.getBoundingClientRect().toJSON()})));
  await writeFile(path.join(output,'版面位置.json'),JSON.stringify(regions,null,2));
  await writeFile(path.join(output,'修后.lang'),await page.evaluate(()=>window.activeOpenUIProgram));
  const customerDocument=await page.evaluate(()=>performance.timeOrigin);
  pulseAt=null;
  Object.assign(position,{x:992,y:520});
  const inputs=Object.fromEntries([...note].map((char,i)=>[257+i*7,async()=>{await page.keyboard.insertText(char);}]));
  await take('after',655,[
    move(26,69,'.rd-next',.68,.57), move(123,145,afterRow,.75,.44), move(230,249,'#note',.21,.31),
    move(300,316,'#save-followup',.62,.53),move(330,345,'#close-drawer'),move(347,366,directory,.45,.5),
    move(372,391,record,.59,.5),move(399,431,savedNode,.48,.53),move(450,467,savedNode,.92,.6)
  ],{
    ...inputs,
    145:async f=>{
      await click(f);
      assert.equal(await page.locator('#drawer:visible').count(),1);
      assert.equal(await page.locator('.rd-identity h3').innerText(),'海岬仪器');
    },
    169:async()=>{await photo('03-OpenUI商机抽屉与左侧客户');},
    249:async f=>{await click(f,false);},
    316:async f=>{
      assert.equal(await page.inputValue('#note'),note);
      await click(f);
      assert.equal(await page.locator('#save-status').innerText(),'已保存');
      await page.getByText(note,{exact:true}).waitFor();
      assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[0].title,notesStorage),note);
    },
    322:async()=>{await photo('04-OpenUI确认已保存');},
    345:async f=>{
      await click(f,false);
      assert.equal(await page.locator('#drawer:visible').count(),0);
    },
    366:async f=>{
      await Promise.all([page.waitForURL('**view=directory'),click(f,false)]);
      await visible(record);
      assert.notEqual(await page.evaluate(()=>performance.timeOrigin),customerDocument);
      assert.equal(await page.locator('.rd-history').count(),0);
      await photo('05-OpenUI客户目录');
    },
    391:async f=>{
      const directoryDocument=await page.evaluate(()=>performance.timeOrigin);
      await Promise.all([page.waitForURL('**customer=HJ-726'),click(f)]);
      await visible(savedNode);
      const reopened=await page.evaluate(()=>performance.timeOrigin);
      assert.notEqual(reopened,directoryDocument);
      assert.notEqual(reopened,customerDocument);
      assert.equal(await page.locator(savedNode).innerText(),note);
      assert.equal(await page.getByText(note,{exact:true}).count(),1);
      assert.equal(await page.locator('#drawer:visible').count(),0);
      assert.equal(await page.locator('body').getAttribute('data-readback'),'true');
      await inDevice(savedNode);
      evidence.after={opened:round(145),saved:round(316),closed:round(345),enteredDirectory:round(366),
        reopenClick:round(f),reopenedAndRead:round(f+1),newDocument:true,storedText:note,recordCount:1};
    },
    424:async()=>{await photo('06-OpenUI重开读回原文');}
  },[[1,25],[70,102],[170,229],[470,654]]);
  assert.deepEqual(errors,[]);
  if(!probe) await writeFile(path.join(output,'操作核对.json'),JSON.stringify({
    renderer:'dsh-openui / CanvasContent',evidence,typography,viewport:[1280,720],resolution:[3840,2160],frameRate:30,errors
  },null,2)+'\n');
  for(const width of [560,380]){
    const narrow=await context.newPage({viewport:{width,height:780},deviceScaleFactor:1});
    await narrow.setViewportSize({width,height:780});
    await narrow.goto(app.url+'?mode=after&bare');
    await narrow.locator(savedNode).waitFor();
    assert.equal(await narrow.locator(savedNode).innerText(),note);
    assert(await narrow.locator('main').evaluate(el=>el.scrollWidth<=innerWidth));
    if(!probe) await narrow.screenshot({path:path.join(output,`OpenUI-${width}px.png`)});
    await narrow.close();
  }
  console.log(JSON.stringify(evidence));
} finally {await app.close();}
