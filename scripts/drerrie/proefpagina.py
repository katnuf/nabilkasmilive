# Losse proefversie voor in de chat: zelfde spel, zonder query's in de adressen, zonder vragenbank en zonder verbindingen
import os,re,shutil,sys
B=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/games/drerrie/';O=os.path.abspath(sys.argv[1])+'/'   # python3 proefpagina.py <nieuwe map>
shutil.rmtree(O,ignore_errors=True)
for d in('film','fonts','geluid','plaatjes','wereld'):shutil.copytree(B+d,O+d)
for f in('config.js','demo.js','drerrie.css','host.js','logo.webp','shared.js','speler.js'):shutil.copy(B+f,O+f)
shutil.copy(B+'../milli/nabilkasmilive.webp',O+'nabilkasmilive.webp')
h=open(B+'index.html').read()
h=h.replace('../milli/nabilkasmilive.webp','nabilkasmilive.webp').replace('<script src="../milli/peerjs.min.js"></script>','').replace('<link rel="icon" href="../../favicon.svg" type="image/svg+xml">\n','').replace('<meta name="robots" content="noindex">\n','')
i=h.index('<script type="module">');j=h.index('</body>',i)
def mod(sp):return '''<script type="module">
import maak from './demo.js'; import begin from './%s.js';
try { await begin(maak(%s)); } catch (e) { console.error(e); $('ladenT').textContent = 'De proefversie kon niet laden. Ververs de pagina. (' + e.message + ')'; }
</script>
''' % (('speler','true') if sp else ('host','false'))
zoek='<meta name="claude:search" content="Proefversie van een quiz voor een livestream, in een bibliotheek van klei met professor Drerrie. Drie poppetjes spelen drie rondes: vragen, een woordpuzzel en een finale. Je ziet het beeld van de stream met de knoppen van de host, en de telefoon van een speler waarop je zelf meespeelt.">'
for n,sp in(('index.html',0),('speler.html',1)):
  t=h[:i]+mod(sp)+h[j:]
  t=re.sub(r'<title>.*?</title>','<title>De Slimste Drerrie testen</title>'+('' if sp else '\n'+zoek),t)
  open(O+n,'w').write(t)
for r,_,fs in os.walk(O):
  for f in fs:
    if f.endswith(('.js','.html','.css')) and f not in('three.js','modellen.js'):
      p=os.path.join(r,f);t=open(p).read();t=re.sub(r'\?v=\d+','',t).replace("F.src = '?demo&speler'","F.src = 'speler.html'");open(p,'w').write(t)
