# De stilstaande achtergronden voor de telefoon, zonder titels en tekstballonnen: python3 scripts/piratenruzie/stills.py
from opname import *; from PIL import Image; import io
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'film.py')).read(); CSS=src.split('CSS="""')[1].split('"""')[0]; uit=UIT+'/stil'; los=UIT+'/los'; [os.makedirs(m,exist_ok=True) for m in (uit,los)]; base=server(8150)
WEG=".ballon,.strip,.titel,#titel,#rondetitel{visibility:hidden!important}"
L={'intro':('intro/index.html',"RONDE.begin(true)",2.6),'r1':('r1/index.html',"document.querySelector('#tStart').click()",1.4),'r2':('r2/index.html',"RONDE.begin(true)",4.1),'r3':('r3/index.html',"RONDE.begin(true)",4.0),'r4':('r4/index.html',"RONDE.begin(true)",3.4),'r5':('r5/index.html',"document.querySelector('#start').click()",3.9),'r6':('r1/index.html',"document.querySelector('#start').click()",1.95)}
with sync_playwright() as p:
    for n,(u,js,t) in L.items():
        o=Op(p,b=360,h=640,dpr=1.5); o.open(base+u); o.p.add_style_tag(content=CSS+WEG); o.p.wait_for_timeout(200); o.p.evaluate(js); o.stap(1000/30,round(t*30)); o.p.wait_for_timeout(150)
        Image.open(io.BytesIO(o.p.screenshot())).convert('RGB').save(f'{uit}/{n}.webp',quality=78,method=6); print(n,os.path.getsize(f'{uit}/{n}.webp')); o.b.close()
    # lucht en zee zonder boten, breed, voor de finale op de telefoon
    o=Op(p,b=1200,h=900,dpr=1); o.open(base+'r1/index.html#test'); o.p.add_style_tag(content=CSS+WEG+"#veld{height:900px!important}"); o.p.wait_for_timeout(300)
    o.p.evaluate("""()=>{for(let q=0;q<30;q++)SP.tik(1/30);SP.nieuw(false);SP.film.stop?.();const w=SP.w;SP.S.pauze=1;SP.boten.forEach(b=>{b.g.visible=false;b.x=400});w.eilS.visible=w.palm.visible=w.kist.visible=false;w.land[2].z=0;w.schip.forEach?.(s=>s.w=0);w.stemming(0);w.cam.aspect=1200/900;w.cam.fov=34;w.cam.up.set(0,1,0);w.cam.position.set(0,5,26);w.cam.lookAt(0,4.2,0);w.cam.updateProjectionMatrix();w.cam.updateMatrixWorld();w.maat(1200,900);w.teken(.016)}""")
    h=o.p.evaluate("(()=>{const v=SP.w.cam.position.clone().set(0,0,-3000).project(SP.w.cam),z=SP.w.cam.position.clone().set(0,0,0).project(SP.w.cam);return [(-v.y*.5+.5)*900,(-z.y*.5+.5)*900]})()"); print('horizon, waterlijn',h)
    j=Image.open(io.BytesIO(o.p.screenshot())).convert('RGB'); j.save(f'{los}/lucht.webp',quality=80,method=6); j.crop((347,0,853,900)).save(f'{uit}/lucht.webp',quality=78,method=6); o.b.close()
    o=Op(p,b=700,h=700,dpr=1); o.open(base+'r1/index.html#test'); o.p.add_style_tag(content=CSS+WEG+"#veld{height:700px!important}"); o.p.wait_for_timeout(300)
    o.p.evaluate("""()=>{for(let q=0;q<30;q++)SP.tik(1/30);SP.nieuw(false);const w=SP.w;SP.S.pauze=1;SP.boten.forEach(b=>{b.g.visible=false;b.x=400});w.eilS.visible=w.palm.visible=w.kist.visible=false;w.land.forEach(l=>l.set(0,0,0,0));w.schip.forEach(s=>s.w=0);w.stemming(0);w.maat(700,700);const c=w.cam;c.aspect=1;c.fov=20;c.up.set(0,0,-1);c.position.set(0,74,30);c.lookAt(0,0,30);c.updateProjectionMatrix();c.updateMatrixWorld();w.teken(.016)}""")
    Image.open(io.BytesIO(o.p.screenshot())).convert('RGB').crop((94,94,606,606)).save(f'{los}/water.webp',quality=70,method=6); o.b.close()
