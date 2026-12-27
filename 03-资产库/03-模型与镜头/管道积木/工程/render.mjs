import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {fileURLToPath} from 'node:url';
import {mkdir,readFile} from 'node:fs/promises';

const previews = [
  ['ERP', '01-ERP工单', 23, 108],
  ['IoT', '02-IoT温度筛选', 72, 141],
  ['Excel', '03-Excel上限', 49, 120],
  ['Verdict', '04-结果判定', 45, 126],
  ['Pipeline', '05-管道画布', 81, 166],
  ['PipelineDepth', '05-管道画布-三维数据流', 136, 247],
  ['PipelineCutaway', '05-管道画布-模块剖面', 168, 285],
  ['PipelineFront', '05-管道画布-写入后转正', 327, 363],
  ['PipelineFrontAligned', '05-管道画布-写入后转正-贴合修订', 268, 372],
  ['PipelinePlan', '05-管道画布-正视筛选', 108, 264],
  ['PipelineJourney', '05-管道画布-三路入仓与工单合流', 236, 462],
  ['PipelineEdit', '第三期-写入后转正与真实录屏-组合短样', 468, 1065],
  ['PipelineEditAligned', '第三期-写入后转正与真实录屏-组合短样-v2', 432, 1065],
  ['PipelineEditFollow', '第三期-写入后转正与真实录屏-组合短样-v3', 505, 592],
  ['PipelineEditTail', '第三期-写入后转正与真实录屏-组合短样-v4', 975, 1062],
  ['ProcessHandoff', '成片-三维转官方画布', 27, 90],
  ['ConceptRoute', '成片-三维取数路线', 48, 90],
  ['ExcelLesson', '成片-工单与Excel连续段', 165, 660],
  ['PracticeHandoff', '成片-教学到实操', 27, 90],
  ['PipelineEnding', '成片-管道回查与下游', 204, 670],
  ['SourceOverviewV7', '成片-v7-三份资料', 101, 275],
  ['PipelineEndingV7', '成片-v7-管道回查与下游', 344, 813],
  ['PipelineEndingPaced', '成片-读屏版-管道回查与下游', 380, 875],
  ['PipelineOpening', '成片-管道画布开场', 58, 119],
  ['PipelineNumbersOpening', '成片-画布数字开场', 44, 119],
  ['PipelineSourcesOpening', '成片-三处数据开场', 46, 97],
  ['SourceOverviewJoined', '成片-连续配音三份资料', 94, 230],
  ['ERPReadScene', '成片-ERP稳定底图', 75, 169],
  ['IoTReadScene', '成片-IoT稳定底图', 98, 158],
  ['SourceERP', '01-ERP工单-三维母版', 49, 99],
  ['SourceIoT', '02-IoT采样-三维母版', 49, 99],
  ['SourceExcel', '03-Excel工艺规则-三维母版', 49, 99],
  ['Trace', '06-回查两条来源', 90, 153],
  ['ERPPlan', '01-ERP工单-正视', 39, 116],
  ['IoTPlan', '02-IoT温度筛选-正视', 77, 148],
  ['ExcelPlan', '03-Excel上限-正视', 61, 125],
  ['VerdictPlan', '04-结果判定-正视', 66, 128],
  ['TracePlan', '06-回查两条来源-正视', 96, 165],
];
const [mode='video',...ids]=process.argv.slice(2);
const fasterTiming=ids[0]==='--speed-103';
if(fasterTiming)ids.shift();
if (!['video','still'].includes(mode) || ids.some(id=>!previews.some(([name])=>name===id))) {
  throw new Error('用法 node render.mjs [video|still] [ERP IoT Excel Verdict Pipeline PipelineDepth PipelineCutaway PipelineFront PipelineFrontAligned PipelinePlan PipelineJourney PipelineEdit PipelineEditAligned PipelineEditFollow PipelineEditTail ProcessHandoff ConceptRoute ExcelLesson PracticeHandoff PipelineEnding SourceOverviewV7 PipelineEndingV7 PipelineEndingPaced PipelineOpening PipelineNumbersOpening PipelineSourcesOpening SourceOverviewJoined ERPReadScene IoTReadScene SourceERP SourceIoT SourceExcel Trace ERPPlan IoTPlan ExcelPlan VerdictPlan TracePlan]');
}
const newTiming=fasterTiming ? JSON.parse(await readFile(new URL('./连贯开场-1.03倍-timing.json',import.meta.url),'utf8')) : null;
const replacements=newTiming ? {
  PipelineSourcesOpening:{frames:newTiming.openingFrames,props:{openingFrames:newTiming.openingFrames}},
  SourceOverviewJoined:{frames:newTiming.intro.frames,props:{intro:newTiming.intro}},
  PipelineEndingPaced:{frames:newTiming.ending.frames,props:{ending:newTiming.ending}},
} : null;
const chosen=previews.filter(([id])=>replacements ? id in replacements && (ids.length===0 || ids.includes(id)) : ids.length===0 || ids.includes(id));
const folder=fileURLToPath(new URL('../预览/',import.meta.url));
await mkdir(folder,{recursive:true});
const url=await bundle({entryPoint:fileURLToPath(new URL('./index.tsx',import.meta.url)),onProgress:n=>{if(n===100)console.log('合成工程已打包');}});
const browser=await openBrowser('chrome');
try {
 for(const [id,baseLabel,mid,end] of chosen){
   const replacement=replacements?.[id];
   const label=replacement ? `${baseLabel}-1.03倍` : baseLabel;
   const inputProps=replacement?.props ?? {};
   const composition=await selectComposition({serveUrl:url,id,inputProps,puppeteerInstance:browser});
   if(replacement)composition.durationInFrames=replacement.frames;
   if(mode==='still'){
     for(const [suffix,frame] of [['中段',mid],['结果',end]]){
       await renderStill({composition,serveUrl:url,inputProps,puppeteerInstance:browser,frame:Math.min(frame,composition.durationInFrames-1),output:`${folder}${label}-${suffix}.png`,imageFormat:'png'});
     }
   }else{
     await renderMedia({composition,serveUrl:url,inputProps,puppeteerInstance:browser,outputLocation:`${folder}${label}.mp4`,codec:'h264',crf:16,pixelFormat:'yuv420p',concurrency:1,x264Preset:'veryfast',muted:true});
   }
   console.log(`已导出 ${label} (${mode})`);
 }
} finally {
 await browser.close({silent:true});
}
