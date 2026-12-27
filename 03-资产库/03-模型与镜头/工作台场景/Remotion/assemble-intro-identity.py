from pathlib import Path
import subprocess

root=Path(__file__).resolve().parent.parent
previous=root/'刘大胆｜把有意思的 AI 跑一遍-新配乐复审.mp4'
head=root/'片头复审'/'片头-新画面.mp4'
output=root/'刘大胆｜把有意思的 AI 跑一遍-定调片头审看.mp4'
cut,total=166,2832

def count(path):
    return int(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
        '-show_entries','stream=nb_frames','-of','default=noprint_wrappers=1:nokey=1',str(path)],text=True).strip())
assert count(previous)==total
assert count(head)==cut
graph=(
    f'[0:v]trim=start_frame={cut},setpts=PTS-STARTPTS[tail];'
    '[1:v]setpts=PTS-STARTPTS[head];'
    '[head][tail]concat=n=2:v=1:a=0[all];[all]setpts=N/(24*TB)[v]'
)
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(previous),'-i',str(head),
    '-filter_complex',graph,'-map','[v]','-map','0:a:0','-c:a','copy',
    '-c:v','libx264','-preset','fast','-crf','15','-r','24','-pix_fmt','yuv420p',
    '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',str(output)],check=True)
assert count(output)==total
