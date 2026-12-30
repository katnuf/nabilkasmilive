# Opent een ronde van Piratenruzie met een eigen klok, zodat je elke animatie beeld voor beeld kunt opnemen. Nodig: pip install playwright pillow, playwright install chromium, ffmpeg.
import subprocess, time, os, sys, json
from playwright.sync_api import sync_playwright
SITE=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')); UIT=os.path.join(SITE,'games/piratenruzie/staand')
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--disable-gpu-vsync','--no-sandbox']
# eigen klok: alles (tekenen, css, timers) loopt op onze tijd
KLOK="""(()=>{ let T=1000, id=1; const R=new Map(), W=new Map(), D0=1.7e12; const echt=window.setTimeout.bind(window);
window.__klok={ get t(){return T}, stap(ms){ T+=ms; for(const [i,w] of [...W].sort((a,b)=>a[1].t-b[1].t)) if(w.t<=T&&W.has(i)){ if(w.e) w.t=T+w.e; else W.delete(i); try{w.f(...w.a)}catch(e){console.error(e)} } const l=[...R]; R.clear(); for(const [,f] of l) try{f(T)}catch(e){console.error(e)}
  for(const a of document.getAnimations()){ if(a.__s===undefined){ a.__s=T-ms; try{a.pause()}catch{} } try{ a.currentTime=T-a.__s }catch{} } } };
window.requestAnimationFrame=f=>{R.set(++id,f);return id}; window.cancelAnimationFrame=i=>R.delete(i);
window.setTimeout=(f,t=0,...a)=>{ if(!window.__los) return echt(f,t,...a); W.set(++id+1e7,{t:T+t,f,a}); return id+1e7 }; const ct=window.clearTimeout.bind(window); window.clearTimeout=i=>{W.delete(i);ct(i)};
const si=window.setInterval.bind(window); window.setInterval=(f,t,...a)=>{ if(!window.__los) return si(f,t,...a); W.set(++id+1e7,{t:T+t,e:Math.max(4,t),f,a}); return id+1e7 }; const ci=window.clearInterval.bind(window); window.clearInterval=i=>{W.delete(i);ci(i)};
performance.now=()=>T; Date.now=()=>D0+T;
let z=1234567; Math.random=()=>{ z|=0; z=z+0x6D2B79F5|0; let t=Math.imul(z^z>>>15,1|z); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296 };
window.OPNAME=1; window.TEKEN=true; for(const P of [window.WebGL2RenderingContext,window.WebGLRenderingContext])if(P)for(const f of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])if(P.prototype[f]){const o=P.prototype[f];P.prototype[f]=function(...a){if(!window.TEKEN)return;return o.apply(this,a)}}
})()"""
_srv=None
def server(poort=8099):
    global _srv
    _srv=subprocess.Popen([sys.executable,'-m','http.server',str(poort),'--bind','127.0.0.1','--directory',SITE],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1); return f'http://127.0.0.1:{poort}/games/piratenruzie/'
class Op:
    def __init__(s,p,b=360,h=640,dpr=2): s.b=p.chromium.launch(args=ARGS); s.x=s.b.new_context(viewport={'width':b,'height':h},device_scale_factor=dpr); s.x.add_init_script(KLOK); s.p=s.x.new_page(); s.fout=[]; s.p.on('console',lambda m:s.fout.append(m.text[:200]) if m.type=='error' else None); s.p.on('pageerror',lambda e:s.fout.append(str(e)[:300]))
    def open(s,url,klaar="!document.body.classList.contains('laadt')"):
        s.p.goto(url); e=time.time()+120
        while time.time()<e and not s.p.evaluate(f"(()=>{{try{{return !!({klaar})}}catch{{return false}}}})()"): s.p.evaluate("__klok.stap(33)"); time.sleep(.1)
        s.p.evaluate("window.__los=true")
    def stap(s,ms,n=1,teken=True): s.p.evaluate("([ms,n,t])=>{for(let i=0;i<n;i++){window.TEKEN=t&&i===n-1;__klok.stap(ms)}window.TEKEN=true}",[ms,n,teken])
    def foto(s,naam): s.p.screenshot(path=naam,timeout=120000)
