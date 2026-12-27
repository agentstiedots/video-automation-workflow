import {mkdir,copyFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(path.join(process.cwd(),'video-production-pipeline/node_modules/playwright/index.mjs')));
const folder=path.join(path.resolve(process.argv[2]||'/tmp/openui-workbench-v2'),'intro');
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const file=f=>path.join(folder,String(f).padStart(4,'0')+'.jpg');
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
  await page.goto(pathToFileURL(path.join(import.meta.dirname,'intro.html')).href);
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));});
  for(let f=0;f<147;f++){
    if(f>108) {
      await copyFile(file(108),file(f));
      continue;
    }
    await page.evaluate(t=>window.at(t),f/30);
    await page.screenshot({path:file(f),type:'jpeg',quality:97});
  }
}finally{await browser.close();}
