from pathlib import Path
import subprocess
import numpy as np
from scipy.io.wavfile import write

p=Path(__file__).resolve().parent
pub=p/'public'
rate=48000
length=2672/24
n=round(length*rate)

def ff(*args):
    subprocess.run(["ffmpeg","-nostdin","-v","error","-y",*map(str,args)],check=True)

def pcm(file,channels):
    return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',file,'-ar',str(rate),'-ac',str(channels),'-f','f32le','-']),'<f4').reshape(-1,channels)

def put(dest,values,t):
    i=round(t*rate)
    dest[i:i+len(values)]+=values

fx=np.zeros((n,2),np.float32)
rope=pcm(pub/'lasso.mp4',2)
put(fx,rope*.66,0)
rng=np.random.default_rng(42)
cue_times=[7.37,12.375,15.04,16.71,18.375,28.60,33.38,53.74,57.36,58.71,66.54,69.01,74.71,79.40,81.17,82.02,105.3]
for i,at in enumerate(cue_times):
    t=np.arange(round(rate*.085))/rate
    click=(.04*np.sin(2*np.pi*(580+i%3*70)*t)+.013*rng.normal(size=len(t)))*np.exp(-t*64)*(1-np.exp(-t*3800))
    put(fx,click[:,None]*np.array([.87,1.02]),at)

music=pcm(p.parent.parent/'制作'/'score.wav',2)[:n].copy()
clock=np.arange(n)/rate
fade=np.minimum(np.clip((clock-2.85)/1.1,0,1),np.clip((length-clock)/1.45,0,1))
music*=fade[:,None]*.69
music[(clock>53.7)&(clock<55.2)]*=.46
write(pub/'ui.wav',rate,np.int16(np.clip(fx,-1,1)*32767))
write(pub/'score.wav',rate,np.int16(np.clip(music,-1,1)*32767))
ff('-i',pub/'voice.wav','-i',pub/'score.wav','-i',pub/'ui.wav',
   '-filter_complex','[0:a]apad,pan=stereo|c0=c0|c1=c0[v];[v][1:a][2:a]amix=inputs=3:duration=shortest:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=7[a]',
   '-map','[a]','-ar',rate,'-c:a','pcm_s16le',pub/'master.wav')
