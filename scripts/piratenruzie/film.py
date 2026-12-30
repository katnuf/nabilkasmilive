# Neemt de staande filmpjes voor de telefoon op (720 bij 1480, zodat er ook op hoge telefoons niks afvalt).
# python3 scripts/piratenruzie/film.py r3 r5   (zonder namen: allemaal, dat duurt ongeveer een half uur)
# Verander je een animatie in een ronde, neem dan alleen dat filmpje opnieuw op. De camera's voor rechtop staan in de film.js van de ronde, bij aspect < .75.
import sys,os,subprocess,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from opname import *
uit=UIT; os.makedirs(uit,exist_ok=True); FPS=30
CSS="""html{--camh:0px!important}html body{height:100vh!important;contain:none!important}#veld{top:0!important;bottom:0!important;height:100%!important}#lijn{left:50%!important;top:50%!important;height:104vw!important;translate:-50% -50%!important;rotate:90deg}
#start,#menu,.paneel.menu,nav,#hostbalk,#boven,.boven,#zwart,.balken,#sla,#skip,[data-host],.ploeg,#stand,#einde,#beurt,#bediening,#kistje,#vondst,#uitslag,.uitslag,#camerabalk,.vijf,#kaart{display:none!important}
.titel{font-size:15.4vw!important;-webkit-text-stroke-width:3.2vw!important}.strip{max-width:none}
.ballon{font-size:7.3vw!important;max-width:64vw!important}.ballon.b0,.ballon.b1{font-size:6.5vw!important;max-width:45vw!important}"""
PLOEG=".ploeg{display:none!important}#titel{font-size:20vw!important;-webkit-text-stroke-width:3.8vw!important}"
F={
 'intro':('intro/index.html',"RONDE.begin(true)",6.3,PLOEG),
 'r1':('r1/index.html',"document.querySelector('#tStart').click()",4.27,''),
 'r2':('r2/index.html',"RONDE.begin(true)",4.27,''),
 'r3':('r3/index.html',"RONDE.begin(true)",4.33,'.titel{font-size:13.4vw!important;-webkit-text-stroke-width:2.9vw!important}'),
 'r4':('r4/index.html',"RONDE.begin(true)",3.97,''),
 'r5':('r5/index.html',"document.querySelector('#start').click()",4.27,''),
 'r6':('r1/index.html',"document.querySelector('#start').click()",6.2,''),
}
for i,l in ((0,'k'),(1,'b')):
    F['zink-'+l]=('r1/index.html#test',f"for(let q=0;q<30;q++)SP.tik(1/30);SP.nieuw(false);SP.S.hard=1;SP.S.teams[{1-i}].stuk=6;SP.boten.forEach(b=>b.x=b.doel);SP.eind({1-i},'zonk')",4.2,'')
    F['win-'+l]=('r1/index.html#test',f"for(let q=0;q<30;q++)SP.tik(1/30);SP.nieuw(false);SP.S.hard=1;SP.boten.forEach(b=>b.x=b.doel);SP.eind({i},'minst')",3.7,'')
    F['feest-'+l]=('r1/index.html#test',f"for(let q=0;q<30;q++)SP.tik(1/30);SP.nieuw(false);SP.S.hard=1;SP.boten.forEach(b=>b.x=b.doel);SP.eind({i},'minst');for(let q=0;q<150;q++)SP.tik(1/30)",4.0,'lus')
for i,l in ((0,'k'),(1,'b'),('null','g')): F['tong-'+l]=('r2/index.html',f"RONDE.begin(true);RONDE.proef.slot({i},()=>{{}})",3.37,'')
base=server(8110+int(os.environ.get('P','0')))
with sync_playwright() as p:
    for n in (sys.argv[1:] or list(F)):
        u,js,d,x=F[n]; t0=time.time(); o=Op(p,b=360,h=740,dpr=float(os.environ.get('DPR','2'))); o.open(base+u); o.p.add_style_tag(content=CSS+(x if x!='lus' else ''))
        sp='#test' in u; o.p.wait_for_timeout(200)
        o.p.evaluate(js); N=round(d*FPS); lus=x=='lus'; K=12 if lus else 0
        ruw=f'{uit}/{n}.mp4'; inn=['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-']
        enc=['-c:v','libx264','-preset','veryfast','-crf',os.environ.get('CRF','26'),'-profile:v','high','-level','4.0','-pix_fmt','yuv420p','-g','30','-movflags','+faststart','-an']
        vf=['-filter_complex',f"[0]split[a][b];[a]trim=start_frame={K},setpts=PTS-STARTPTS[m];[b]trim=end_frame={K},setpts=PTS-STARTPTS[e];[m][e]xfade=transition=fade:duration={K/FPS}:offset={(N-K)/FPS},scale=in_range=full:out_range=tv"] if lus else ['-vf','scale=in_range=full:out_range=tv']
        f=subprocess.Popen(inn+vf+enc+[ruw],stdin=subprocess.PIPE)
        for i in range(N+K):
            if sp: o.p.evaluate("SP.tik(1/30)")
            o.p.evaluate("__klok.stap(1000/30)"); f.stdin.write(o.p.screenshot(type='jpeg',quality=94,timeout=120000))
        f.stdin.close(); f.wait(); print(n,N,'beelden',round(time.time()-t0,1),'s',os.path.getsize(ruw)//1024,'KB',o.fout[:3],flush=True); o.b.close()
