from pathlib import Path
import subprocess

import cv2
import numpy as np

review=Path(__file__).resolve().parent.parent/'手绘整片复审'
width,height=1920,1080
first,last=166,208
size=width*height*3

# Homologous coordinates from WK-17 and its event rows across the two plates.
keys=np.array([
    [166,1.584,-803.4,-357.8],
    [170,1.616,-852.1,-372.6],
    [172,1.627,-868.1,-377.6],
    [174,1.634,-878.5,-380.7],
    [176,1.636,-882.3,-381.9],
])

def input_frames(path,count):
    raw=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(path),'-pix_fmt','bgr24','-f','rawvideo','-'])
    frames=np.frombuffer(raw,np.uint8).reshape(-1,height,width,3)
    assert len(frames)==count
    return frames

def smooth(frame,start,end):
    t=np.clip((frame-start)/(end-start),0.,1.)
    return t**3*(10+t*(-15+6*t))

desk=input_frames(review/'进屏-3D净底.mp4',11)
project=input_frames(review/'进屏-2D净底.mp4',31)
caption=cv2.imread(str(review/'进屏-字幕层.png'),cv2.IMREAD_UNCHANGED)
assert caption is not None and caption.shape==(height,width,4)
caption=caption[965:].astype(np.float32)
alpha_caption=caption[:,:,3:4]/255.
output=review/'进屏-曲线精修.mp4'
encoder=['ffmpeg','-nostdin','-v','error','-y','-f','rawvideo','-pixel_format','bgr24',
         '-video_size',f'{width}x{height}','-framerate','24','-i','-',
         '-c:v','libx264','-crf','13','-preset','fast','-pix_fmt','yuv420p',str(output)]

with subprocess.Popen(encoder, stdin=subprocess.PIPE) as process:
    for index,f in enumerate(range(first,last)):
        retreat=smooth(f,176,207)
        edge=1-smooth(f,174.0,193)
        light=.842+.158*smooth(f,169,191)
        opacity=smooth(f,166.5,178.7)
        magnification,tx,ty=[np.interp(f,keys[:,0],keys[:,i]) for i in (1,2,3)]
        scale=1+(magnification-1)*(1-retreat)
        matrix=np.array([[scale,0,tx*(1-retreat)],[0,scale,ty*(1-retreat)]])
        mask=np.zeros((height,width),np.uint8)
        mask[round(264*edge):height-round(226*edge),round(588*edge):width-round(244*edge)]=255
        rgba=cv2.cvtColor(project[max(0,index-11)],cv2.COLOR_BGR2BGRA)
        rgba[:,:,3]=mask
        warped=cv2.warpAffine(rgba,matrix,(width,height)).astype(np.float32)
        alpha=warped[:,:,3:4]*(opacity/255.)
        pixels=desk[min(index,len(desk)-1)]*(1-alpha)+warped[:,:,:3]*(alpha*light)
        tail=pixels[965:]
        pixels[965:]=tail*(1-alpha_caption)+caption[:,:,:3]*alpha_caption
        process.stdin.write(np.clip(np.round(pixels),0,255).astype(np.uint8).tobytes())
    process.stdin.close()
    if process.wait()!=0:
        raise SystemExit(process.returncode)
