from hashlib import sha256
from pathlib import Path
import json
import re
import subprocess

import numpy as np
from scipy.io.wavfile import write
from scipy.ndimage import gaussian_filter1d

root=Path(__file__).resolve().parent.parent
workspace=next(parent for parent in root.parents if (parent/'workflows/video-quality/判据.tsv').is_file())
base=root/'刘大胆｜把有意思的 AI 跑一遍-进屏转场复审.mp4'
out=root/'刘大胆｜把有意思的 AI 跑一遍-新配乐复审.mp4'
review=root/'声音复审'
tracks=root/'整片联审'/'分轨'
source=workspace/'output/harness2-archive/03-music/ace-uplift/Find-the-Rule-A.mp3'
rate,duration=48000,118
count=rate*duration
anchor=117.30
music_in=.055
loop_in,loop_out=21.850,39.300
resolution=96.038
tempo_factor=(resolution+loop_out-loop_in)/(anchor-music_in)
voice_path=tracks/'定稿旁白-延展停顿.wav'
fx_path=tracks/'拟音-整片.wav'

def pcm(path,channels=2,*args):
    samples=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(path),*args,
        '-ar',str(rate),'-ac',str(channels),'-f','f32le','-'])
    return np.frombuffer(samples,np.float32).reshape(-1,channels)

def render(*args):
    subprocess.run(['ffmpeg','-nostdin','-v','error',*map(str,args)],check=True)

def save(path,track):
    write(path,rate,np.asarray(track,np.float32))

def loudness(path):
    completed=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-nostats','-i',str(path),
        '-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True)
    return float(re.findall(r'\bI:\s+([\-\d.]+) LUFS',completed.stderr)[-1])

music=pcm(source)
a,b=(round(x*rate) for x in (loop_in,loop_out))
xfade=round(.046*rate)
alpha=np.linspace(0,1,xfade,dtype=np.float32)[:,None]
# Mix the lead-ins to matching downbeats and leave the beat itself on the incoming track.
join=music[b-xfade:b]*(1-alpha)+music[a-xfade:a]*alpha
loop=np.concatenate((music[:b-xfade],join,music[a:]))
save(review/'完整乐句拼接.wav',loop)
timed=pcm(review/'完整乐句拼接.wav',2,'-af',f'atempo={tempo_factor:.9f},highpass=f=46,equalizer=f=2400:t=q:w=0.8:g=-2.3')
bed=np.zeros((count,2),np.float32)
first=round(music_in*rate)
bed[first:]=timed[:count-first]
save(review/'原速位置对齐.wav',bed)
music_lufs=loudness(review/'原速位置对齐.wav')
voice=pcm(voice_path,1)[:,0]
fx=pcm(fx_path)
assert len(voice)==len(fx)==count

clock=np.arange(count)/rate
keyframes=[
    (0,0),(.18,-.15),(3.21,.8),(7.38,1.6),(9.70,-.8),(10.40,-2.7),(15.60,-2.7),(16.3,-1.6),
    (23,-1.6),(36.15,-3.3),(46,-3.1),(49,-1.7),(53.66,-2.5),(54.1,-6.5),
    (55.15,-6.0),(55.7,-3.4),(60.8,-1.4),(66.29,-3.8),(73.7,-4.6),
    (75.91,-5.8),(76.50,-5.0),(79.8,-4.6),(81.0,-2.8),(82.63,-1.9),
    (91,-3.2),(99.7,-2.6),(103.5,-.8),(108.8,-1.6),(109.8,-3.8),
    (112.8,-3.5),(116.64,-3.4),(116.95,.9),(117.32,1.9),(118,1.3),
]
auto=np.interp(clock,*zip(*keyframes))
blocks=voice.reshape(-1,480)
env=20*np.log10(np.sqrt(np.mean(blocks**2,axis=1))+1e-6)
duck=gaussian_filter1d(np.clip((env+39)/23,0,1),5.5)
duck=np.interp(clock,np.arange(len(duck))/100,duck)
intro=np.clip((clock-.045)/.072,0,1)
tail=np.clip((118-clock)/.52,0,1)**1.8
bed*=((intro*tail)*10**((-24.0-music_lufs+auto-4.3*duck)/20))[:,None]
score=review/'新版配乐分轨.wav'
preview=review/'新版混音.wav'
save(score,bed)
raw=voice[:,None]+fx+bed
save(review/'归一化前混音.wav',raw)
render('-y','-i',review/'归一化前混音.wav','-af','loudnorm=I=-16:TP=-2.8:LRA=7,aresample=48000',
       '-ar',rate,'-c:a','pcm_s24le',preview)
render('-y','-i',base,'-i',preview,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac',
       '-b:a','256k','-movflags','+faststart',out)
info={
    'music':'Find the Rule A / ACE-Step v1.5 XL',
    'source':str(source),
    'sourceSha256':sha256(source.read_bytes()).hexdigest(),
    'existingSongId':'so_2e9c2ba5433347dab16a3544',
    'sourceBeatEstimateBpm':109.1,
    'sourceLoopSeconds':[loop_in,loop_out],
    'sameBeatCrossfadeMs':46,
    'tempoFactor':tempo_factor,
    'projectMusicOnsetSecond':music_in,
    'targetCadenceSecond':anchor,
    'hardEndSecond':duration,
    'rawMusicLUFS':music_lufs,
    'masterMusicLUFS':loudness(score),
    'automaticVoiceDuckingMaxDb':4.3,
    'musicCueAutomation':keyframes,
    'voiceSha256':sha256(voice_path.read_bytes()).hexdigest(),
    'foleySha256':sha256(fx_path.read_bytes()).hexdigest(),
}
(review/'配乐编排与来源.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n')
