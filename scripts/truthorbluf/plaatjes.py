# maakt van de renders de plaatjes voor het spel
import os, sys, glob
import numpy as np
from PIL import Image, ImageFilter
U='/home/claude/tob/decor/uit/'; D='/home/claude/tob/spel/plaatjes/'; L='/home/claude/tob/logo/'
def op(im,n,q=82): im.save(D+n,'WEBP',quality=q,method=6); print(n,im.size,os.path.getsize(D+n)//1024,'kB')

import shutil
for w in('west','show','maffia','kluis'):
    for v in('lig','sta'):
        if not os.path.exists(U+f'{w}_{v}.png'):
            f=f'/home/claude/tob/decor/uit3/{w}_{v}_proef.png'
            if os.path.exists(f): op(Image.open(f).convert('RGB'),f'{w}-{v}.webp',60)
for w in('west','show','maffia','kluis'):
    for v in('lig','sta'):
        f=U+f'{w}_{v}.png'
        if os.path.exists(f): op(Image.open(f).convert('RGB'),f'{w}-{v}.webp',84)
    fs=[U+f'koffer_{w}_leeg_00.png']+[U+f'koffer_{w}_goud_{i:02d}.png' for i in range(1,12)]+[U+f'koffer_{w}_leeg_{i:02d}.png' for i in range(1,12)]
    if not all(os.path.exists(f) for f in fs): fs=[f.replace('/uit/','/uit3/').replace('koffer_'+w,'koffer_west') for f in fs]
    if all(os.path.exists(f) for f in fs):
        ims=[Image.open(f).convert('RGBA') for f in fs]; W,H=ims[0].size
        # schaduw zacht laten uitlopen naar de rand van het plaatje
        y,x=np.mgrid[0:H,0:W]; r=np.minimum(np.minimum(x,W-1-x)/(W*.07),np.minimum(y/(H*.02),(H-1-y)/(H*.06))).clip(0,1); r=r*r*(3-2*r)
        def zacht(im):
            a=np.asarray(im).astype(np.float32); a[...,3]=a[...,3]*r; return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
        ims=[zacht(i) for i in ims]
        for suf,ww in(('',720),('-s',460)):
            h=round(H*ww/W); s=Image.new('RGBA',(ww*5,h*5))
            for k,i in enumerate(ims): s.paste(i.resize((ww,h),Image.LANCZOS),(k%5*ww,k//5*h))
            op(s,f'koffer-{w}{suf}.webp',80)
for l in('west','showl','showr','maffia','kluis'):
    if os.path.exists(U+f'lijst_{l}.png'): op(Image.open(U+f'lijst_{l}.png'),f'lijst-{l}.webp',86)
k=Image.open(U+'klep.png').convert('RGB'); W,H=k.size; op(k.crop((0,0,W,H//2)),'klep-b.webp',80); op(k.crop((0,H//2,W,H)),'klep-o.webp',80)
m=Image.new('RGBA',(12*112,112))
for i in range(12): m.paste(Image.open(U+f'munt_{i:02d}.png').resize((112,112),Image.LANCZOS),(i*112,0))
op(m,'munt.webp',86)
for n in('heel','truth','or','bluf'): op(Image.open(L+n+'.png').convert('RGBA').resize((1100,830),Image.LANCZOS),f'logo-{n}.webp',86)
for v in('lig','sta'):
    f=U+f'film_{v}/000.png'
    if os.path.exists(f): op(Image.open(f).convert('RGB'),f'film-{v}.webp',72)

for n,a,b in(('truth',0,.64),('bluf',.555,1)):
    i=Image.open(L+n+'.png').convert('RGBA'); i=i.crop((0,int(i.height*a),i.width,int(i.height*b))); i=i.crop(i.getchannel('A').point(lambda q:255 if q>12 else 0).getbbox()); h=460; op(i.resize((round(i.width*h/i.height),h),Image.LANCZOS),f'stempel-{n}.webp',88)
