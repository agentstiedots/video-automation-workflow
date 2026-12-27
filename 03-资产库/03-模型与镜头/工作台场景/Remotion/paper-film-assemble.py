from pathlib import Path
import subprocess
from hashlib import sha256

root=Path(__file__).resolve().parent.parent
review=root/'手绘整片复审'
old=root/'刘大胆｜把有意思的 AI 跑一遍-整片联审.mp4'
paper=review/'统一纸面-前段.mp4'
handoff=review/'统一纸面-协作与复跑.mp4'
insert=root/'整片联审'/'工具与回包-正片插段.mp4'
outro=review/'片尾-按键连贯复核.mp4'
bar=review/'占用条-重渲染.mp4'
readout=review/'回落读数-重渲染.mp4'
result=root/'刘大胆｜把有意思的 AI 跑一遍-手绘统一复审.mp4'
approved=root/'Remotion'/'public'/'approved-paper-cut.mp4'

def count(path):
    command=['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames',
             '-of','default=noprint_wrappers=1:nokey=1',str(path)]
    return int(subprocess.check_output(command,text=True).strip())

assert count(old)==2832
assert count(paper)==1459
assert count(handoff)==467
assert count(insert)==524
assert count(outro)==382
assert count(bar)==3
assert count(readout)==5
assert sha256(approved.read_bytes()).hexdigest()=='9894e5994a3b6bbb065465625b5272bbfb1e886d33bd0d5c2e72a70226ce90fa'

graph=(
    '[0:v]setpts=PTS-STARTPTS[lead];'
    '[1:v]split=4[ta][tb][tc][td];'
    '[ta]trim=end_frame=282,setpts=PTS-STARTPTS[t0];'
    '[5:v]trim=start_frame=1:end_frame=2,setpts=PTS-STARTPTS[b1];'
    '[tb]trim=start_frame=283:end_frame=453,setpts=PTS-STARTPTS[t1];'
    '[6:v]split[ba][bb];[ba]trim=start_frame=1:end_frame=2,setpts=PTS-STARTPTS[b2];'
    '[tc]trim=start_frame=454:end_frame=455,setpts=PTS-STARTPTS[t2];'
    '[bb]trim=start_frame=3:end_frame=4,setpts=PTS-STARTPTS[b3];'
    '[td]trim=start_frame=456,setpts=PTS-STARTPTS[t3];'
    '[t0][b1][t1][b2][t2][b3][t3]concat=n=7:v=1:a=0[approved];'
    '[3:v]setpts=PTS-STARTPTS[tail];'
    '[4:v]setpts=PTS-STARTPTS[end];'
    '[lead][approved][tail][end]concat=n=4:v=1:a=0[stack];'
    '[stack]setpts=N/(24*TB)[v]'
)
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(paper),'-i',str(insert),'-i',str(old),'-i',str(handoff),'-i',str(outro),'-i',str(bar),'-i',str(readout),
    '-filter_complex',graph,'-map','[v]','-map','2:a:0','-r','24','-pix_fmt','yuv420p',
    '-c:v','libx264','-crf','16','-preset','fast','-c:a','copy',
    '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
    '-movflags','+faststart',str(result)],check=True)
assert count(result)==2832
