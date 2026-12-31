# Maakt de losse plaatjes in games/drerrie/plaatjes/: python3 plaatjes.py
from kijk import *
from PIL import Image
import numpy as np,io,sys
D=ROOT+'/games/drerrie/'
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
  x=b.new_page();x.on('pageerror',lambda e:print('ERR',str(e)[:300]));x.goto(URL+'/proef/zaal.html');x.wait_for_function('window.klaar',timeout=60000)
  def pak(w,h,js,uit,q=82):
    x.set_viewport_size({'width':w,'height':h});x.evaluate(f"(()=>{{if(!window.z)start({w},{h},1);else z.maat({w},{h});tijd.nu=5;{js}}})()");i=Image.open(io.BytesIO(x.screenshot())).convert('RGB')
    if uit:i.save(D+'plaatjes/'+uit+'.webp',quality=q,method=6)
    return i
  LOOP="z.p.teken0??=z.p.teken;z.p.teken=()=>{};for(let i=0;i<16;i++){tijd.nu+=.05;z.update(.05)}z.p.teken=z.p.teken0;"
  # lege zaal
  for w,h,n in((1920,1080,'zaal-l'),(900,1600,'zaal-s')):pak(w,h,"z.rust('spel');"+LOOP+"z.prof.g.visible=false;z.p.vlieg.stop();z.p.teken(0);",n,78)
  # losse figuren met doorzichtige achtergrond
  def los(js,uit,snij=1,w=900,h=900):
    r=[]
    for k in('#000000','#ffffff'):
      r.append(np.asarray(pak(w,h,"z.p.eind.uniforms.vig.value=0;if(z.p.gloed)z.p.gloed.enabled=false;z.p.scene.fog.near=900;z.p.scene.fog.far=999;z.rust('spel');z.g.children.forEach(c=>{c.visible=false});"+js+f"z.p.scene.background.set('{k}');z.p.r.shadowMap.enabled=true;for(let i=0;i<14;i++){{tijd.nu+=.05;F.update(.05)}}z.p.teken(0);",None),float))
    B,Wt=r;a=np.clip(1-(Wt-B).mean(2)/255,0,1);a=np.clip((a-.05)/.93,0,1);rgb=np.where(a[...,None]>.02,B/np.maximum(a[...,None],.02),0).clip(0,255);im=Image.fromarray(np.dstack([rgb,a*255]).astype('uint8'));bb=im.getbbox();bb=(bb[0],bb[1],bb[2],int(bb[1]+(bb[3]-bb[1])*snij));k=im.crop(bb);k.thumbnail((640,560));k.save(D+f'plaatjes/{uit}.webp',quality=86,method=6);print(uit,bb,k.size);
  KOP="F.g.visible=true;F.zet(0,0,0,0);F.g.scale.setScalar(1);F.kijk=null;F.vers=1;"
  for i in range(3):los(f"const F=z.sp[{i}];"+KOP+f"F.doe('{['sta','sta','sta'][i]}');z.p.kijk({{x:0,y:2.1,z:8}},{{x:0,y:1.95,z:0}},22);".replace('{x:0,y:2.1,z:8}','z.p.cam.position.clone().set(0,2.1,8)').replace('{x:0,y:1.95,z:0}','z.p.cam.position.clone().set(0,1.72,0)'),f'p{i}',.8)
  for n,d in(('prof','sta'),('prof_praat','praat'),('prof_zwaai','zwaai')):los("const F=z.prof;"+KOP+f"F.doe('{d}');z.p.kijk(z.p.cam.position.clone().set(0,2.3,10),z.p.cam.position.clone().set(0,{'2.05' if n=='prof' else '1.75'},0),{'22' if n=='prof' else '26'});",n)
  b.close()
