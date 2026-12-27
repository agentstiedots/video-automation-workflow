"""Bridge the two canyon sets with a passing foreground rock using their own render."""
from pathlib import Path
import sys

import cv2
import numpy as np
from PIL import Image


EDGES=(1.18,.91,.64,.31,-.035,-.235,-.58,-.93,-1.26,-1.62)
WIDTH=1.29


def run(frames,output):
    output.mkdir(exist_ok=True)
    texture=Image.open(frames/'frame-0041.png').convert('RGB')
    w,h=texture.size
    stone=texture.crop((round(w*.74),0,round(w*.98),h))
    stone=np.asarray(stone.resize((round(w*WIDTH),h),Image.Resampling.BICUBIC),np.float32)
    stone=cv2.GaussianBlur(stone,(31,7),0)
    stone=np.clip(stone*np.array([.60,.66,.69])+np.array([9,13,16]),0,255)
    xx=np.arange(w)[None,:]
    row=np.arange(h)[:,None]/h
    left_contour=(np.sin(row*4.8)*.028+np.sin(row*13.4)*.012)*w
    right_contour=(np.cos(row*7.3)*.015)*w
    for f,left in enumerate(EDGES,48):
        source=Image.open(frames/f'frame-{f:04}.png').convert('RGB')
        left=round(left*w)
        right=left+stone.shape[1]
        entry=np.clip((xx-left-left_contour+18)/37,0,1)
        exit=np.clip((right+right_contour-xx+17)/35,0,1)
        mask=(entry*exit)[...,None]
        take=stone[:,np.clip(np.arange(w)-left,0,stone.shape[1]-1)]
        render=np.asarray(source,np.float32)*(1-mask)+take*mask
        Image.fromarray(np.clip(render,0,255).astype(np.uint8)).save(output/f'frame-{f:04}.png',compress_level=2)

    # The reverse camera stays in its calibrated Atlas view. Ease into its safe
    # crop near the end to exclude the top edge of the reconstruction.
    for f in range(177,193):
        u=min(1,(f-176)/11)
        cut=round(74*u*u*(3-2*u))
        filename=f'frame-{f:04}.png'
        source=Image.open(frames/filename).convert('RGB')
        width=round(w*(h-cut)/h)
        x=round((w-width)*.26)
        source.crop((x,cut,x+width,h)).resize((w,h),Image.Resampling.BICUBIC).save(output/filename,compress_level=2)


if __name__=='__main__':
    run(Path(sys.argv[1]),Path(sys.argv[2]))
