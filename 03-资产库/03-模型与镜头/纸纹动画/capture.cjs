const {once}=require('node:events');
const {spawn}=require('node:child_process');
const {mkdir,writeFile}=require('node:fs/promises');
const path=require('node:path');
const {createRequire}=require('node:module');
const {chromium}=createRequire(path.resolve(__dirname,'../../../../video-production-pipeline/package.json'))('playwright');
const timing=require('../whole-film/timing-v7.json');

async function main(){
  const [url,destination,mode,first,last,...extra]=process.argv.slice(2);
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']});
  try{
    const page=await browser.newPage({viewport:{width:1920,height:1080}});
    const failures=[];
    page.on('pageerror',error=>{failures.push(error.message);console.error(error.message);});
    await page.goto(url+(url.includes('?')?'&':'?')+'capture');
    await page.waitForFunction(()=>window.__px?.ready&&window.binderyFrame,{},{timeout:30000});
    const frame=async t=>Buffer.from(await page.evaluate(async time=>{
      await window.binderyFrame(time);
      return document.querySelector('#composite').toDataURL('image/png').split(',')[1];
    },t),'base64');
    if(mode==='stills'){
      await mkdir(destination,{recursive:true});
      for(const s of [first,last,...extra].filter(Boolean)) {
        await writeFile(path.join(destination,`shot-${s}.png`),await frame(Number(s)));
      }
      if(failures.length) throw new Error(failures.join('\n'));
      return;
    }
    const start=first===undefined?0:Number(first),end=last===undefined?timing.frames:Number(last);
    if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>timing.frames||start>=end) {
      throw new Error('Invalid frame range');
    }
    const encoder=spawn('ffmpeg',['-n','-loglevel','error','-f','image2pipe','-vcodec','png','-framerate',String(timing.fps),'-i','-',
      '-vf','scale=out_color_matrix=bt709,format=yuv420p','-crf','13','-preset','veryfast','-threads','3','-c:v','libx264',
      '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',destination],
      {stdio:['pipe','inherit','inherit']});
    const done=once(encoder,'exit');
    encoder.stdin.on('error',error=>failures.push(error.message));
    try{
      for(let index=start;index<end;index++){
        if(!encoder.stdin.write(await frame(index/timing.fps))) await once(encoder.stdin,'drain');
        if((index+1-start)%120===0) console.log(`${index+1-start}/${end-start}`);
        if(failures.length) throw new Error(failures.join('\n'));
      }
    } finally {
      encoder.stdin.end();
    }
    const [status]=await done;
    if(status!==0) throw new Error(`ffmpeg stopped with ${status}`);
  } finally {
    await browser.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
