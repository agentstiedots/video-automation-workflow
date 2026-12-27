from pathlib import Path
import subprocess
import sys

root=Path(__file__).resolve().parent.parent
screen_final='--screen-final' in sys.argv
projects_final='--projects-final' in sys.argv
base=root/('刘大胆｜把有意思的 AI 跑一遍-精修审看版.mp4' if screen_final else '刘大胆｜把有意思的 AI 跑一遍-视觉精修.mp4')
title=root/('刘大胆｜把有意思的 AI 跑一遍-整片精修v4.mp4' if screen_final else '刘大胆｜把有意思的 AI 跑一遍-精修审看版.mp4')
revisions=[
    (77,177,'动作补帧-桌面标题.mp4'),
    (441,868,'动作补帧-实测与关系.mp4'),
    (1823,2010,'动作补帧-邮件.mp4'),
    (2290,2672,'动作补帧-片尾.mp4'),
]
if screen_final:
    revisions=[(868,1167,'小屏-图库实证.mp4'),(1459,1823,'对点-上下文.mp4')]
if projects_final:
    base=root/'刘大胆｜把有意思的 AI 跑一遍-整片精修v4.mp4'
    title=root/'刘大胆｜把有意思的 AI 跑一遍-整片审阅.mp4'
    revisions=[(297,401,'提问和首屏-可读性校正.mp4')]

def frames(video):
    value=subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
        '-show_entries','stream=nb_frames','-of','default=nw=1:nk=1',video],text=True)
    return int(value.splitlines()[0])

sources=[base,*(root/'审片'/item[2] for item in revisions)]
for record,file in zip(revisions,sources[1:]):
    assert frames(file)==record[1]-record[0],file
assert frames(base)==2672
slices_count=len(revisions)+(revisions[-1][1]<2672)
slices=f'[0:v]split={slices_count}'+''.join(f'[b{i}]' for i in range(slices_count))
segments=[]
start=0
for i,(new_start,new_end,_) in enumerate(revisions):
    segments += [
        f'[b{i}]trim=start_frame={start}:end_frame={new_start},setpts=PTS-STARTPTS[v{2*i}]',
        f'[{i+1}:v]setpts=PTS-STARTPTS[v{2*i+1}]',
    ]
    start=new_end
if start<2672:
    i=len(revisions)
    segments.append(f'[b{i}]trim=start_frame={start}:end_frame=2672,setpts=PTS-STARTPTS[v{2*i}]')
concat=''.join(f'[v{i}]' for i in range(len(segments)))+f'concat=n={len(segments)}:v=1:a=0[out]'
cmd=['ffmpeg','-nostdin','-v','error','-n']
for video in sources:
    cmd+=['-i',str(video)]
filters=[slices,*segments,concat]
audio='0:a:0'
audio_encoding=['-c:a','copy']
if screen_final:
    cmd+=['-i',str(root/'Remotion/public/master.wav')]
    filters.append(f'[{len(sources)}:a]aresample=192000,alimiter=limit=0.74:attack=5:release=55:level=false:latency=true,aresample=48000[a]')
    audio='[a]'
    audio_encoding=['-c:a','aac','-b:a','256k']
subprocess.run([*cmd,'-filter_complex',';'.join(filters),'-map','[out]','-map',audio,
    '-r','24','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-colorspace','bt709',
    '-color_primaries','bt709','-color_trc','bt709',*audio_encoding,'-movflags','+faststart',str(title)],check=True)
assert frames(title)==2672
