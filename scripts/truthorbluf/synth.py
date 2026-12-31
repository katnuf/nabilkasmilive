# Klein orkest: speelt noten af met vrije opnames (VSCO 2 CE en VCSL, CC0) en mengt ze.
import numpy as np, soundfile as sf, glob, re, os, subprocess
from scipy.signal import fftconvolve, butter, sosfilt, resample_poly
SR=44100; V='/home/claude/samples/vcsl/'; O='/home/claude/samples/vsco/'; rng=np.random.default_rng(5)
NN=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def midi(s): m=re.match(r'([A-G])(#|b)?(-?\d)',s); return NN[m[1]]+(1 if m[2]=='#' else -1 if m[2]=='b' else 0)+12*(int(m[3])+1)
_c={}
def lees(f):
    if f in _c: return _c[f]
    x,sr=sf.read(f,always_2d=True); x=x.mean(1)
    if sr!=SR: x=resample_poly(x,SR,sr) if sr!=48000 else resample_poly(x,147,160)
    t=np.abs(x); th=t.max()*.02; i=int(np.argmax(t>th)); x=x[max(0,i-60):].astype(np.float32); x/=max(1e-6,np.abs(x).max()); _c[f]=x; return x
def f0(x):                       # grondtoon meten, om te zien welke octaafnaam deze opnames gebruiken
    y=x[int(.08*SR):int(.08*SR)+16384]; 
    if len(y)<8192: y=x[:16384]
    y=y*np.hanning(len(y)); a=fftconvolve(y,y[::-1])[len(y)-1:]; lo,hi=int(SR/1800),int(SR/30); a=a/(a[0]+1e-9); k=lo+int(np.argmax(a[lo:hi])); 
    for d in(2,3):
        if a[k//d]>.88*a[k] and k//d>lo: k=k//d
    return SR/k
class Inst:
    def __init__(s,pad,rx,okt=None):
        s.n={}
        for f in sorted(glob.glob(glob.escape(pad)+'/*.wav')):
            m=re.search(rx,os.path.basename(f))
            if m and midi(m[1]) not in s.n: s.n[midi(m[1])]=f
        assert s.n,(pad,rx)
        if okt is None:
            d=[]
            for k,f in list(s.n.items())[::max(1,len(s.n)//6)]: d.append(round((69+12*np.log2(f0(lees(f))/440)-k)/12)*12)
            okt=int(np.median(d))
        s.n={k+okt:f for k,f in s.n.items()}; s.okt=okt
    def __call__(s,n,dur=None,los=.12):
        k=min(s.n,key=lambda q:(abs(q-n),q)); x=lees(s.n[k]); r=2**((n-k)/12)
        if r!=1: x=np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x).astype(np.float32)
        if dur is not None:
            e=int((dur+los)*SR); x=x[:e].copy(); f=min(len(x),int(los*SR)); x[-f:]*=np.linspace(1,0,f)**1.5
        return x
def sl(pad): return lees(glob.glob(pad)[0]) if '*' in pad else lees(pad)
class Mix:
    def __init__(s,dur,staart=0): s.d=dur; s.b=np.zeros((int((dur+staart+4)*SR),2),np.float32); s.r=np.zeros_like(s.b)
    def __call__(s,x,t,g=1,pan=0,rev=.15):
        i=int(round(t*SR)); 
        if i<0: x=x[-i:]; i=0
        n=min(len(x),len(s.b)-i)
        if n<=0: return
        l,r=np.cos((pan+1)*np.pi/4)*1.2,np.sin((pan+1)*np.pi/4)*1.2; y=np.stack([x[:n]*l,x[:n]*r],1)*g; s.b[i:i+n]+=y; s.r[i:i+n]+=y*rev
    def klaar(s,zaal=1.6,ton=5200):
        n=int(zaal*SR); e=np.exp(-np.arange(n)/SR*6.9/zaal)[:,None]; ir=rng.standard_normal((n,2))*e; ir=sosfilt(butter(2,ton,'low',fs=SR,output='sos'),ir,axis=0); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum(0)); w=np.stack([fftconvolve(s.r[:,c],ir[:,c])[:len(s.b)] for c in(0,1)],1); return s.b+w.astype(np.float32)
def norm(x,piek=.86,druk=1.0):
    x=x-x.mean(0); x=x/np.abs(x).max(); x=np.tanh(x*druk*1.5)/np.tanh(druk*1.5); return x/np.abs(x).max()*piek
def lus(m,naam,zaal=1.6,rms=.13):          # de staart van de galm komt weer vooraan terecht, zo hoor je geen naad
    y=m.klaar(zaal); L=int(round(m.d*SR)); z=y[:L].copy(); st=y[L:2*L]; z[:len(st)]+=st; k=int(.25*SR); z=np.concatenate([z[-k:],z,z[:k]]); z*=rms/np.sqrt((z**2).mean()); z=np.tanh(z*1.05); schrijf(naam,z); print(naam,'lus',round(m.d,4))
def los(m,naam,dur,zaal=1.4,piek=.86,druk=1.0): y=norm(m.klaar(zaal)[:int(dur*SR)],piek,druk); f=int(.12*SR); y[-f:]*=np.linspace(1,0,f)[:,None]; schrijf(naam,y); print(naam,round(dur,2))
def schrijf(naam,y): w=f'/tmp/{naam}.wav'; sf.write(w,y,SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-codec:a','libmp3lame','-b:a','128k','/home/claude/tob/spel/geluid/'+naam+'.mp3'],check=True)
# zelfgemaakte klanken
def T(d): return np.arange(int(d*SR))/SR
def kick(d=.32,f=48): t=T(d); return np.sin(2*np.pi*(f*t+38*(1-np.exp(-t*34))/34*3.2))*np.exp(-t*11)
def ruis(d,f1,f2,q=1.2,vorm=None):         # een zoef: ruis door een filter dat schuift
    n=int(d*SR); x=rng.standard_normal(n); out=np.zeros(n); B=512
    for i in range(0,n,B):
        f=f1*(f2/f1)**(i/n); s=butter(2,[max(40,f/(1+.5/q)),min(20000,f*(1+.5/q))],'band',fs=SR,output='sos'); a=max(0,i-2048); out[i:i+B]=sosfilt(s,x[a:i+B])[i-a:]
    e=np.sin(np.linspace(0,np.pi,n))**1.4 if vorm is None else vorm(np.linspace(0,1,n)); y=out*e; return (y/np.abs(y).max()).astype(np.float32)
def munt(f=None,d=.5): 
    f=f or rng.uniform(2600,4300); t=T(d); y=sum(a*np.sin(2*np.pi*f*r*t+rng.uniform(0,6))*np.exp(-t*k) for a,r,k in((1,1,9),(.7,1.51,12),(.55,2.07,16),(.4,2.63,22),(.3,3.4,30))); return (y*np.minimum(1,t*3000)*.35).astype(np.float32)
def bas(n,d,f=520): t=T(d); w=440*2**((n-69)/12); y=sum(np.sin(2*np.pi*w*k*t)/k for k in range(1,14)); y=sosfilt(butter(2,f,'low',fs=SR,output='sos'),y); e=np.minimum(1,t*200)*np.exp(-t*2.2); e[-600:]*=np.linspace(1,0,600); return (y*e*.5).astype(np.float32)
