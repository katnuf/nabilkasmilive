# Hulp om de 3D-zaal van De Slimste Drerrie te bekijken: beelden([('r1i',{},1.6)],'uit.png'). Nodig: playwright en Chrome.
import os,threading,http.server,functools,sys,json,time
from playwright.sync_api import sync_playwright
HIER=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(HIER))
class Q(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
  def translate_path(s,p):
    p=p.split('?')[0]
    return os.path.join(HIER,p[7:]) if p.startswith('/proef/') else super().translate_path(p)
Q.extensions_map={**Q.extensions_map,'.js':'text/javascript','.webp':'image/webp'}
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}'
A=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
def beelden(lijst,uit,w=960,h=540,kol=4,pr=1):
  from PIL import Image
  import io
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A);x=b.new_page(viewport={'width':w,'height':h})
    x.on('pageerror',lambda e:print('ERR',str(e)[:400]));x.on('console',lambda m:m.type in('error','warning') and 'GPU stall' not in m.text and print(m.type,m.text[:300]))
    x.goto(URL+'/proef/zaal.html');x.wait_for_function('window.klaar',timeout=60000);x.evaluate(f'start({w},{h},{pr})')
    ims=[]
    for naam,o,t in lijst:
      t0=time.time();x.evaluate(f'naar({json.dumps(naam)},{json.dumps(o)},{t})' if not naam.startswith('=') else f"(()=>{{tijd.nu=5;z.rust('{naam[1:]}');for(let i=0;i<12;i++){{tijd.nu+=.05;z.update(.05)}}}})()");ims.append(Image.open(io.BytesIO(x.screenshot())).convert('RGB'))
    b.close()
  r=[ims[i:i+kol] for i in range(0,len(ims),kol)];O=Image.new('RGB',(kol*(w+6),len(r)*(h+6)))
  for j,q in enumerate(r):
    for i,m in enumerate(q):O.paste(m,(i*(w+6),j*(h+6)))
  O.save(uit);print(uit,O.size)
