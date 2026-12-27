from pathlib import Path
import subprocess

root=Path(__file__).resolve().parent.parent
review=root/'手绘整片复审'
base=root/'刘大胆｜把有意思的 AI 跑一遍-手绘统一复审.mp4'
match=review/'进屏-转场覆盖.mp4'
curve=review/'进屏-曲线精修.mp4'
output=root/'刘大胆｜把有意思的 AI 跑一遍-进屏转场复审.mp4'
first,settled,next_scene,total=166,208,297,2832

def frames(path):
    return int(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
        '-show_entries','stream=nb_frames','-of','default=noprint_wrappers=1:nokey=1',str(path)],text=True).strip())

assert frames(base)==total
assert frames(match)==next_scene-first
assert frames(curve)==settled-first
graph=(
    '[0:v]split[head][tail];'
    f'[head]trim=end_frame={first},setpts=PTS-STARTPTS[a];'
    '[2:v]setpts=PTS-STARTPTS[b];'
    f'[1:v]trim=start_frame={settled-first},setpts=PTS-STARTPTS[hold];'
    f'[tail]trim=start_frame={next_scene},setpts=PTS-STARTPTS[c];'
    '[a][b][hold][c]concat=n=4:v=1:a=0[joined];[joined]setpts=N/(24*TB)[v]'
)
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(base),'-i',str(match),'-i',str(curve),
    '-filter_complex',graph,'-map','[v]','-map','0:a:0','-c:a','copy','-c:v','libx264','-crf','16',
    '-preset','fast','-r','24','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709',
    '-colorspace','bt709','-movflags','+faststart',str(output)],check=True)
assert frames(output)==total
