from pathlib import Path
import re,subprocess,json,shutil

here=Path(__file__).resolve().parent
public=here/'public'
episode=here.parent.parent
brand=episode.parent
root=brand.parents[2]
# All sources are from the current episode or the creator's earlier demonstrations.
copies=[
    (episode/'04-motion/拉窗通过版.mp4','lasso.mp4'),
    (brand/'会话归档-聊天界面短样/审片/聊天界面-静音无旁白字幕.mp4','archive.mp4'),
    (episode/'03-material'/'hallmark.png','hallmark.png'),
    (episode/'03-material'/'explorer.png','explorer.png'),
    (episode/'03-material'/'analyst.png','analyst.png'),
    (episode/'配音定稿/刘大胆自我介绍-旁白干声.wav','voice.wav'),
]
for src,dest in copies:
    if not (public/dest).exists(): shutil.copyfile(src,public/dest)
for pose in ('front','side','inspect','tap','walk-a','walk-b','crouch','check','reach'):
    src=root/'video-production-pipeline/public/brand/pixel-guide-v3'/f'{pose}.svg'
    if not (public/src.name).exists(): shutil.copyfile(src,public/src.name)

def ff(*args):
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y',*map(str,args)],check=True)

for src,dest,start,seconds in [
    (root/'output/harness2/Harness²-成片.mp4','harness.mp4',54.0,8),
    (root/'output/openui/01-bones/live-evidence/实时对话实录.mp4','openui.mp4',1.9,9),
    (brand/'自我介绍重制/刘大胆｜我先跑一遍-重制.mp4','motion.mp4',4.0,4.7),
]:
    if not (public/dest).exists():
        ff('-ss',start,'-i',src,'-t',seconds,'-an','-vf','fps=24,scale=1440:-2',
           '-c:v','libx264','-crf','17','-preset','fast','-movflags','+faststart',public/dest)

def sec(tc):
    h,m,s,ms=map(int,re.split('[:,]',tc))
    return h*3600+m*60+s+ms/1000
subtitle=episode/'配音定稿/字幕时间轴-初稿.srt'
cues=[]
for entry in subtitle.read_text().strip().split('\n\n'):
    _,time,*lines=entry.splitlines()
    start,end=time.split(' --> ')
    cues.append([sec(start),sec(end),' '.join(lines)])
(here/'cues.json').write_text(json.dumps(cues,ensure_ascii=False,indent=2)+'\n')
