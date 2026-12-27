import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';

const [manifestArg, outputArg]=process.argv.slice(2);
if (!manifestArg || !outputArg) throw new Error('用法 node scripts/assemble-sections.mjs <段落清单.json> <新成片.mp4>');
const manifestPath=resolve(manifestArg);
const {fps,width,height,clips,audio}=JSON.parse(readFileSync(manifestPath,'utf8'));
if (![fps,width,height].every(n=>Number.isInteger(n)&&n>0) || !Array.isArray(clips) || !clips.length || !audio) {
  throw new Error('清单需要 fps、width、height、按顺序排列的 clips 和主音轨 audio');
}
const locate=file=>resolve(dirname(manifestPath),file);
const ffprobe=(file,stream)=>
  JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams',stream,'-count_frames','-show_entries',
    'stream=codec_name,width,height,avg_frame_rate,nb_read_frames,duration','-of','json',file],{encoding:'utf8'})).streams[0];

const inputs=[], filters=[], labels=[];
let total=0;
for (let i=0;i<clips.length;i++) {
  const {path,startFrame=0,endFrame}=clips[i];
  const file=locate(path);
  const video=ffprobe(file,'v:0');
  if (!video) throw new Error(`找不到视频轨 ${path}`);
  const [rate,num]=video.avg_frame_rate.split('/').map(Number);
  if (video.width!==width || video.height!==height || rate/num!==fps) throw new Error(`段落尺寸或帧率不一致 ${path}`);
  const frames=Number(video.nb_read_frames);
  const end=endFrame??frames;
  if (!Number.isInteger(startFrame)||!Number.isInteger(end)||startFrame<0||end<=startFrame||end>frames) {
    throw new Error(`段落帧范围无效 ${path}`);
  }
  inputs.push('-i',file);
  const label=`[s${i}]`;
  filters.push(`[${i}:v]trim=start_frame=${startFrame}:end_frame=${end},setpts=PTS-STARTPTS,setsar=1${label}`);
  labels.push(label);
  total += end-startFrame;
}
const audioFile=locate(audio);
const voice=ffprobe(audioFile,'a:0');
if (!voice || Math.abs(Number(voice.duration)-total/fps) > 1/fps + .006) {
  throw new Error('主音轨时长与画面总长相差超过一帧');
}
const output=resolve(outputArg);
const audioCodec=voice.codec_name==='aac'?['-c:a','copy']:['-c:a','aac','-b:a','192k'];
filters.push(`${labels.join('')}concat=n=${clips.length}:v=1:a=0[v]`);
execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-n',...inputs,'-i',audioFile,
  '-filter_complex',filters.join(';'),'-map','[v]','-map',`${clips.length}:a:0`,'-c:v','libx264','-crf','17',
  '-preset','fast','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','iec61966-2-1','-colorspace','bt709',
  ...audioCodec,'-movflags','+faststart',output],{stdio:'inherit'});
const result=ffprobe(output,'v:0');
if (!result || Number(result.nb_read_frames)!==total) throw new Error(`输出帧数与清单不符，预期 ${total}`);
execFileSync('ffmpeg',['-v','error','-xerror','-i',output,'-f','null','-'],{stdio:'inherit'});
console.log(`已验证 ${total} 帧、${(total/fps).toFixed(3)} 秒：${output}`);
