# Neemt de filmpjes op voor spelers en TikTok (games/drerrie/film/): python3 neem.py l (liggend) of s (staand), eventueel met namen erachter. Doen na elke wijziging in wereld/.
import sys,subprocess,base64,time
from kijk import *
stand=sys.argv[1];W,H=(1280,720) if stand=='l' else (720,1440);alleen=sys.argv[2:] 
D=ROOT+'/games/drerrie/film/';os.makedirs(D,exist_ok=True)
DUUR=dict(open=5.8,r1i=3.4,r2i=3.4,r3i=4.9,weg=4.2,einde=4.4)
L=[('open','open',{'wie':[0,1,2]}),('r1i','r1i',{}),('r2i','r2i',{})]+[('r3i_%d%d'%q,'r3i',{'wie':list(q),'i':0}) for q in((0,1),(0,2),(1,2))]+[(f'weg_{i}','weg',{'i':i}) for i in range(3)]+[(f'einde_{i}','einde',{'i':i}) for i in range(3)]
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A);x=b.new_page(viewport={'width':W,'height':H});x.on('pageerror',lambda e:print('ERR',str(e)[:300],flush=True))
  x.goto(URL+'/proef/zaal.html');x.wait_for_function('window.klaar',timeout=60000);x.evaluate(f'start({W},{H},1)')
  x.evaluate("window.beeldje=()=>{tijd.nu+=1/24;z.update(1/24);return document.getElementById('c').toDataURL('image/jpeg',.94).slice(23)}")
  for naam,f,o in L:
    if alleen and naam not in alleen:continue
    t0=time.time();x.evaluate(f"(()=>{{tijd.nu=5;z.speel('{f}',{json.dumps(o)})}})()")
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','mjpeg','-framerate','24','-i','-','-c:v','libx264','-preset','slow','-crf','25','-pix_fmt','yuv420p','-vf','scale=out_range=tv','-movflags','+faststart','-an',D+f'{naam}-{stand}.mp4'],stdin=subprocess.PIPE)
    n=round(DUUR[f]*24)
    for i in range(n):ff.stdin.write(base64.b64decode(x.evaluate('beeldje()')))
    ff.stdin.close();ff.wait();print(naam,n,round(time.time()-t0),'s',os.path.getsize(D+f'{naam}-{stand}.mp4')//1024,'kB',flush=True)
  b.close();print('KLAAR',flush=True)
