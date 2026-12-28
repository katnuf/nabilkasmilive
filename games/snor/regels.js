/* ===================== SPELREGELS (geen beeld, draait ook op een server) =====================
   const spel = maakSpel({inhoud:INHOUD, nu:()=>Date.now(), kans:Math.random, wijzig:()=>{...}});
   spel.host({t:'nieuw',namen:[...]})   acties van de host
   spel.doe(spelerId,{t:...})           acties van een speler
   spel.tik()                           elke 100 ms aanroepen
   spel.beeld()                         wat iedereen mag zien (studio, host, kijkers)
   spel.voor(spelerId)                  hetzelfde + de geheime info van alleen die speler
   Alleen spel.S weet wie de snor is. Het spel draait in het venster van Nabil: stuur S nooit naar een speler en laat hem nooit in beeld zien. */
const KLEUREN=['#ff6a00','#2f9bff','#ffd21f','#2fd07a','#ff5fa8','#b58cff','#f4f4ff','#ff4438','#25d5d5','#b6e34a'];
const SPELLEN={kluis:'De Kluis',doolhof:'Het Doolhof',tekenen:'Doorgetekend',toren:'De Snorrentoren',schatting:'De Schatting',volgorde:'Op Volgorde',klok:'Blind Klokken',getuige:'De Getuige',inbraak:'De Inbraak',koor:'Het Kapperskoor',gedachte:'Eén Gedachte',vast:'Niet Loslaten',lijn:'Eén Lijn'};
const ONTHULT=6600; // zo lang duurt de animatie voor de onthulling (gelijk aan ONTHUL in anim.js)
const RONDES=n=>n-2;   // elke ronde valt er precies één speler af, tot er twee over zijn

/* plek van het schuivende blik op tijd t (0-100), overal hetzelfde uitgerekend */
const torenX=(cur,t)=>{const f=((t-cur.van)/cur.duur%1+1)%1,d=f<.5?f*4-1:3-f*4;return 50+38*d*cur.kant};

function maakSpel({inhoud,nu=()=>Date.now(),kans=Math.random,wijzig=()=>{},S=null}){
const rn=n=>Math.floor(kans()*n),kies=a=>a[rn(a.length)],hussel=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rn(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const klem=(v,a,b)=>Math.max(a,Math.min(b,v)),tien=v=>Math.round(v/10)*10,num=(v,a,b)=>Number.isFinite(+v)?klem(+v,a,b):a;
const leeg=()=>({fase:'lobby',seq:0,spelers:[],snor:null,pot:0,mis:0,ronde:0,plan:[],volg:[],game:null,tot:null,klaar:[],hist:[],vorige:[],gebruikt:{},inst:{spellen:Object.keys(SPELLEN),overleg:75,test:60}});
S=S||leeg();
const actief=()=>S.spelers.filter(p=>!p.uit).map(p=>p.id);
function fase(f,sec){S.fase=f;S.seq++;S.klaar=[];S.tot=sec?nu()+sec*1000:null;wijzig()}
/* een kaart uit een stapel die pas opnieuw geschud wordt als alles geweest is */
function pak(naam,n){const u=S.gebruikt[naam]=S.gebruikt[naam]||[];if(u.length>=n)u.splice(0,Math.ceil(n*.7));let i;do i=rn(n);while(u.includes(i));u.push(i);return i}

/* ---------- de zeven spellen ---------- */
const G={};
const af=(g,geld,uitleg)=>{g.af=true;g.geld=klem(tien(geld),0,1000);g.uitleg=uitleg;S.pot+=g.geld;S.mis+=1000-g.geld;S.hist.push({id:g.id,geld:g.geld});fase('resultaat')};

G.kluis={
 start(g,a){g.d=a.length>6?2:3;g.blok=hussel(a).map(p=>({p,c:Array.from({length:g.d},()=>rn(10)).join('')}));g.inv=g.blok.map(()=>'');g.kraker=kies(a);
  g.flits=kies(a.filter(p=>p!==S.snor));g.open={};S.tot=nu()+(a.length>6?120:90)*1000},
 doe(g,p,a){if(a.t==='kijk'&&!g.open[p]){g.open[p]=nu()+(p===g.flits?2500:5000);return 1}
  if(p!==g.kraker)return;
  if(a.t==='vak'){const i=a.i|0;if(g.inv[i]===undefined)return;g.inv[i]=String(a.v).replace(/\D/g,'').slice(0,g.d);return 1}
  if(a.t==='klaar')return this.einde(g),1},
 tik(g){for(const p in g.open)if(g.open[p]!==-1&&nu()>g.open[p]){g.open[p]=-1;wijzig()}},
 einde(g){const ok=g.blok.filter((b,i)=>b.c===g.inv[i]).length;af(g,1000*ok/g.blok.length,`${ok} van de ${g.blok.length} vakken goed`)},
 beeld:g=>({kraker:g.kraker,inv:g.inv,d:g.d,gezien:Object.keys(g.open).length,code:g.af?g.blok.map(b=>b.c):null}),
 geheim(g,p){const i=g.blok.findIndex(b=>b.p===p),o=g.open[p],zie=o&&(p===S.snor||(o!==-1&&nu()<o));
  return{vak:i,code:zie?g.blok[i].c:null,geweest:!!o,tip:p===S.snor?`Jouw stukje blijft staan. Zeg een cijfer verkeerd en doe alsof je het vergeten bent.`:null}}
};

const DX=[0,1,0,-1],DY=[-1,0,1,0];
G.doolhof={
 start(g,a){const W=9,H=6,N=W*H,m=Array(N).fill(0),vis=new Set([0]),st=[0];/* bit = open kant: 1 boven 2 rechts 4 onder 8 links */
  const buur=(c,d)=>{const x=c%W+DX[d],y=(c/W|0)+DY[d];return x<0||y<0||x>=W||y>=H?-1:y*W+x};
  while(st.length){const c=st[st.length-1],o=[0,1,2,3].filter(d=>{const b=buur(c,d);return b>=0&&!vis.has(b)});if(!o.length){st.pop();continue}const d=kies(o),b=buur(c,d);m[c]|=1<<d;m[b]|=1<<(d+2)%4;vis.add(b);st.push(b)}
  const uit=N-1,dood=hussel([...Array(N).keys()].filter(c=>c&&c!==uit&&[1,2,4,8].includes(m[c])));
  const val=dood.slice(0,3),vrij=hussel([...Array(N).keys()].filter(c=>c&&c!==uit&&!val.includes(c)&&c%W+(c/W|0)>2));
  const zak=[];for(const c of[...dood.slice(3),...vrij])if(zak.length<3&&!zak.includes(c))zak.push(c);
  for(let i=0;i<7;i++){const c=rn(N),d=rn(4),b=buur(c,d);if(b>=0&&!val.includes(c)&&!val.includes(b)){m[c]|=1<<d;m[b]|=1<<(d+2)%4}}
  Object.assign(g,{W,H,m,uit,val,zak,pos:0,dir:-1,wil:-1,buit:0,klap:0,stap:nu()+900,teken:0});
  g.knop={};a.forEach(p=>g.knop[p]=[]);const s=hussel(a),f=hussel([0,1,2,3,4]);
  if(a.length<5)f.filter(k=>k<4).forEach((k,i)=>g.knop[s[i%s.length]].push(k));   /* met drie spelers heeft er één twee kanten */else s.forEach((p,i)=>g.knop[p].push(i<5?f[i]:rn(5)));
  S.tot=nu()+120000},
 doe(g,p,a){const k=a.k|0;if(a.t!=='knop'||!g.knop[p]?.includes(k))return;g.druk={k,p,n:(g.druk?.n||0)+1};if(k===4)g.dir=g.wil=-1;else g.wil=k;return 1},
 tik(g){if(nu()<g.stap)return;g.stap=nu()+560;const open=d=>d>=0&&g.m[g.pos]>>d&1;
  if(open(g.wil)){g.dir=g.wil;g.wil=-1}if(!open(g.dir)){if(g.dir>=0){g.dir=-1;wijzig()}return}
  g.pos+=DX[g.dir]+DY[g.dir]*g.W;g.teken++;
  const z=g.zak.indexOf(g.pos);if(z>=0){g.zak.splice(z,1);g.buit++}
  if(g.val.includes(g.pos)){g.klap++;g.pos=0;g.dir=g.wil=-1;g.stap=nu()+1200}
  if(g.pos===g.uit)return this.einde(g);wijzig()},
 einde(g){const uit=g.pos===g.uit;af(g,(uit?400:0)+g.buit*200-g.klap*100,`${uit?'Uitgang gehaald':'Uitgang niet gehaald'}, ${g.buit} van de 3 geldzakken${g.klap?`, ${g.klap} keer in de val`:''}`)},
 beeld:g=>({W:g.W,H:g.H,m:g.m,uit:g.uit,val:g.val,zak:g.zak,pos:g.pos,dir:g.dir,buit:g.buit,klap:g.klap,druk:g.druk?{k:g.druk.k,n:g.druk.n}:null}),
 geheim:(g,p)=>({knop:g.knop[p],tip:p===S.snor?'Roep net te laat of net te vroeg. Een val kost €100.':null})
};

G.tekenen={
 start(g,a){g.tek=hussel(a).slice(0,3);g.goed=[];g.b=-1;this.beurt(g)},
 beurt(g){g.b++;g.sub='teken';g.set=hussel(inhoud.woorden[pak('woorden',inhoud.woorden.length)]);g.woord=kies(g.set);g.lijn=[];g.raad={};g.n=0;g.rev=0;S.tot=nu()+50000},
 doe(g,p,a){if(g.sub!=='teken')return;const t=g.tek[g.b];
  if(p===t){if(a.t==='lijn'&&Array.isArray(a.p)&&a.p.length>1&&g.lijn.length<400){const pt=a.p.slice(0,Math.min(400,a.p.length&~1)).map(v=>Math.round(num(v,0,1000)));if(g.lijn.reduce((n,l)=>n+l.p.length,0)>24000)return;if(a.v&&g.lijn.length)g.lijn[g.lijn.length-1].p.push(...pt);else g.lijn.push({k:a.k|0,p:pt});g.n++;return 1}
   if(a.t==='terug'){g.lijn.pop();g.n++;g.rev++;return 1}if(a.t==='wis'){g.lijn=[];g.n++;g.rev++;return 1}return}
  if(a.t==='raad'&&!g.raad[p]&&g.set.includes(a.w)){g.raad[p]=a.w;if(Object.keys(g.raad).length>=actief().length-1)this.toon(g);return 1}},
 toon(g){g.sub='toon';g.goed.push(actief().filter(p=>g.raad[p]===g.woord).length);S.tot=nu()+7000},
 tijd(g){if(g.sub==='teken')return this.toon(g),wijzig();if(g.b<g.tek.length-1)return this.beurt(g),wijzig();
  const r=actief().length-1,t=g.goed.reduce((x,y)=>x+y,0);af(g,1000*t/(r*g.tek.length),`${t} van de ${r*g.tek.length} keer goed geraden`)},
 beeld:g=>({sub:g.sub,b:g.b,aantal:g.tek.length,tek:g.tek[g.b],lijn:g.lijn,n:g.n,rev:g.rev,geraden:Object.keys(g.raad).length,van:actief().length-1,woord:g.sub==='toon'?g.woord:null,goed:g.sub==='toon'?g.goed[g.b]:null}),
 geheim(g,p){const t=g.tek[g.b]===p;return{woord:t?g.woord:null,set:g.set,raad:g.raad[p]||null,tip:p!==S.snor?null:t?'Teken iets dat ook op een ander woord uit het rijtje lijkt.':`Het woord is “${g.woord}”. Kies iets anders en praat de rest om.`}}
};

G.toren={
 start(g,a){const s=hussel(a),l=a.length<=5?3:2;g.rij=[];for(let i=0;i<l;i++)g.rij.push(...s);g.blok=[];g.i=0;g.br=46;g.mid=50;g.winst=0;g.laatst=null;S.tot=null;this.beurt(g,1800)},
 beurt(g,w=900){const f=g.i/g.rij.length;g.cur={p:g.rij[g.i],van:nu()+w,duur:Math.round(3300-1500*f),kant:kans()<.5?1:-1};S.tot=g.cur.van+7000},
 doe(g,p,a){if(a.t!=='los'||!g.cur||p!==g.cur.p||nu()<g.cur.van-300)return;this.leg(g,num(a.x,8,92));return 1},
 leg(g,x){const p=g.cur.p,v=1000/g.rij.length,l=Math.max(g.mid-g.br/2,x-g.br/2),r=Math.min(g.mid+g.br/2,x+g.br/2),o=r-l;let s;
  if(o<=0){s={soort:'mis',x,w:g.br};g.winst-=v}
  else if(o>=g.br*.93){s={soort:'raak',x:g.mid,w:g.br};g.blok.push({p,x:g.mid,w:g.br});g.winst+=v*(.5+.5*g.br/46)}
  else{g.winst+=v*(.5*o/g.br+.5*Math.max(13,o)/46);const links=x<g.mid;s={soort:'scheef',x:links?x-o/2:x+o/2,w:g.br-o};g.mid=(l+r)/2;g.br=Math.max(13,o);g.blok.push({p,x:g.mid,w:g.br})}
  g.laatst={...s,p,n:g.i};g.i++;g.cur=null;if(g.i>=g.rij.length){S.tot=nu()+1800;g.sub='uit'}else this.beurt(g)},
 tijd(g){if(g.sub==='uit')return af(g,g.winst,`${g.blok.length} van de ${g.rij.length} blikken liggen op de toren`);this.leg(g,g.mid+(g.br*1.2)*(kans()<.5?1:-1));wijzig()},
 beeld:g=>({blok:g.blok,cur:g.cur,br:g.br,mid:g.mid,i:g.i,aantal:g.rij.length,straks:g.rij[g.i+1]??null,winst:klem(tien(g.winst),0,1000),laatst:g.laatst}),
 geheim:(g,p)=>({tip:p===S.snor?'Een klein beetje scheef is genoeg. De toren wordt voor iedereen na jou smaller.':null})
};

G.schatting={
 start(g,a){g.q=-1;g.som=0;this.vraag(g)},
 vraag(g){g.q++;g.sub='raad';g.antw={};let v,w,e,p=null;const soort=g.q===0?'feit':g.q===1?'afstand':kies(['tel','som','feit']);
  if(soort==='feit')[v,w,e]=inhoud.feiten[pak('feiten',inhoud.feiten.length)];
  if(soort==='afstand'){const[a,b]=hussel(inhoud.steden),r=Math.PI/180,h=Math.sin((b[1]-a[1])*r/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin((b[2]-a[2])*r/2)**2;v=`Hoeveel kilometer is het hemelsbreed van ${a[0]} naar ${b[0]}?`;w=tien(12742*Math.asin(Math.sqrt(h)));e='kilometer'}
  if(soort==='som'){const a=13+rn(80),b=13+rn(80);v=`Uit je hoofd: hoeveel is ${a} × ${b}?`;w=a*b;e=''}
  if(soort==='tel'){w=35+rn(110);v='Hoeveel snorren zag je?';e='snorren';p=Array.from({length:w},()=>[rn(960)+20,rn(900)+50,rn(60)-30]);g.weg=nu()+5000}
  else g.weg=0;
  let lo=0,hi;if(e==='jaar'){const b=60+rn(80),f=.2+kans()*.6;lo=Math.round((w-b*f)/5)*5;hi=Math.min(2026,lo+b)}
  else{hi=w*(1.5+kans()*2);const s=10**Math.floor(Math.log10(hi)-1);hi=Math.ceil(hi/s)*s}
  Object.assign(g,{vr:v,w,e,lo,hi,punt:p});S.tot=nu()+(p?35:30)*1000},
 doe(g,p,a){if(g.sub!=='raad'||a.t!=='schat'||g.antw[p]!==undefined)return;g.antw[p]=Math.round(num(a.v,g.lo,g.hi));if(actief().every(q=>g.antw[q]!==undefined))this.toon(g);return 1},
 toon(g){const l=Object.values(g.antw);g.sub='toon';g.gem=l.length?Math.round(l.reduce((x,y)=>x+y,0)/l.length):null;const f=g.gem===null?1:Math.abs(g.gem-g.w)/(g.hi-g.lo);g.deel=f<=.04?1:f<=.09?.6:f<=.15?.3:0;g.som+=g.deel;S.tot=nu()+9000},
 tijd(g){if(g.sub==='raad')return this.toon(g),wijzig();if(g.q<2)return this.vraag(g),wijzig();af(g,1000*g.som/3,'Drie vragen, het gemiddelde van het team telde')},
 tik(g){if(g.weg&&nu()>g.weg){g.weg=0;g.punt=null;wijzig()}},
 beeld:g=>({sub:g.sub,q:g.q,vr:g.vr,e:g.e,lo:g.lo,hi:g.hi,punt:g.punt,binnen:Object.keys(g.antw).length,gem:g.sub==='toon'?g.gem:null,w:g.sub==='toon'?g.w:null,deel:g.sub==='toon'?g.deel:null}),
 geheim:(g,p)=>({eigen:g.antw[p]??null,tip:p===S.snor?`Het goede antwoord is ${g.w.toLocaleString('nl-NL',{useGrouping:g.e!=='jaar'})}. Trek het gemiddelde rustig de verkeerde kant op.`:null})
};

G.volgorde={
 start(g,a){g.r=-1;g.som=0;g.van=a.length<=5?2:1;this.kaart(g)},
 kaart(g){const a=actief();g.r++;g.sub='leg';g.th=inhoud.themas[pak('themas',inhoud.themas.length)];const n=hussel([...Array(100).keys()]).slice(0,a.length);g.get={};a.forEach((p,i)=>g.get[p]=n[i]+1);const vorig=g.baas;do g.baas=kies(a);while(g.baas===vorig);g.leg=[];S.tot=nu()+(60+a.length*8)*1000},
 doe(g,p,a){if(g.sub!=='leg'||p!==g.baas)return;const l=actief();
  if(a.t==='leg'&&Array.isArray(a.l)&&a.l.length<=10){g.leg=[...new Set(a.l)].filter(x=>l.includes(x));return 1}
  if(a.t==='klaar'&&g.leg.length===l.length)return this.toon(g),1},
 toon(g){g.sub='toon';const l=g.leg;let ok=0,n=0;const a=actief(),alle=a.length*(a.length-1)/2;for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){n++;if(g.get[l[i]]<g.get[l[j]])ok++}g.deel=klem((ok/alle-.4)/.6,0,1);g.som+=g.deel;S.tot=nu()+12000},
 tijd(g){if(g.sub==='leg')return this.toon(g),wijzig();if(g.r<g.van-1)return this.kaart(g),wijzig();af(g,1000*g.som/g.van,'Hoe beter de volgorde, hoe meer geld')},
 beeld:g=>({sub:g.sub,r:g.r,van:g.van,th:g.th,baas:g.baas,leg:g.leg,get:g.sub==='toon'?g.get:null,deel:g.sub==='toon'?g.deel:null}),
 geheim:(g,p)=>({getal:g.get[p],tip:p===S.snor?(p===g.baas?'Jij bent de baas. Leg twee mensen verkeerd om en zeg dat ze vaag waren.':'Omschrijf iets dat net te hoog of te laag klinkt.'):null})
};

G.klok={
 start(g,a){g.r=-1;g.af_=[];this.ronde(g)},
 ronde(g){g.r++;g.sub='loop';g.doel=7+rn(13);g.start=nu()+5000;g.tijd_={};S.tot=null},
 doe(g,p,a){if(a.t!=='stop'||g.sub!=='loop'||nu()<g.start||g.tijd_[p]!==undefined)return;const e=nu()-g.start,m=num(a.ms,0,60000);g.tijd_[p]=Math.abs(m-e)<2000?m:e;if(actief().every(q=>g.tijd_[q]!==undefined))this.toon(g);return 1},
 tik(g){if(g.sub==='loop'&&nu()>g.start+(g.doel*1.5+5)*1000){this.toon(g);wijzig()}},
 toon(g){g.sub='toon';actief().forEach(p=>g.af_.push(Math.min(4,g.tijd_[p]===undefined?4:Math.abs(g.tijd_[p]/1000-g.doel))));g.lijst=Object.values(g.tijd_).sort((x,y)=>x-y);S.tot=nu()+9000},
 tijd(g){if(g.sub!=='toon')return;if(g.r<2)return this.ronde(g),wijzig();const d=g.af_.reduce((x,y)=>x+y,0)/g.af_.length;af(g,d<.5?1000:d<1?500:d<2?250:0,`Gemiddeld ${d.toFixed(1).replace('.',',')} seconde ernaast`)},
 beeld:g=>({sub:g.sub,r:g.r,doel:g.doel,start:g.start,lijst:g.sub==='toon'?g.lijst:null,gem:g.af_.length?g.af_.reduce((x,y)=>x+y,0)/g.af_.length:null}),
 geheim:(g,p)=>({gedrukt:g.tijd_[p]!==undefined,tip:p===S.snor?'Druk een paar seconden te vroeg of te laat. De tijden komen zonder namen in beeld.':null})
};

/* De Getuige: zes getekende verdachten met vijf kenmerken. Ieder ziet er even één van de dader, de rechercheur wijst aan. */
const KENMERK=[6,4,5,6,4];   /* hoofd, ogen, snor, jas, bijzonder: zoveel soorten zijn er van elk */
G.getuige={
 start(g,a){g.z=-1;g.som=0;this.zaak(g)},
 zaak(g){const a=actief(),vorig=g.rech;g.z++;g.sub='zoek';do g.rech=kies(a);while(g.rech===vorig);g.open={};g.mis=[];g.ken={};
  const s=hussel(a),vol=hussel([0,1,2,3,4]);s.forEach((p,i)=>g.ken[p]=vol[i%5]);const wat=[...new Set(Object.values(g.ken))];
  for(let poging=0;poging<400;poging++){const d=KENMERK.map(n=>rn(n)),L=[d];while(L.length<6){const v=[...d];hussel([0,1,2,3,4]).slice(0,poging<200?2:3).forEach(k=>{v[k]=(d[k]+1+rn(KENMERK[k]-1))%KENMERK[k]});if(!L.some(x=>x.join()===v.join()))L.push(v)}
   /* met alle kenmerken samen is er maar één dader, en geen enkel kenmerk verraadt hem alleen */
   if(L.slice(1).every(v=>wat.some(k=>v[k]!==d[k]))&&wat.every(k=>L.filter(v=>v[k]===d[k]).length>=2)||poging===399){g.verd=hussel(L);g.dader=g.verd.indexOf(d);break}}
  S.tot=nu()+(60+a.length*4)*1000},
 doe(g,p,a){if(g.sub!=='zoek')return;if(a.t==='kijk'&&!g.open[p]){g.open[p]=nu()+4500;return 1}
  if(a.t==='wijs'&&p===g.rech){const i=a.i|0;if(!g.verd[i]||g.mis.includes(i))return;if(i===g.dader){g.deel=g.mis.length?.5:1;this.toon(g);return 1}g.mis.push(i);if(g.mis.length>1){g.deel=0;this.toon(g)}return 1}},
 tik(g){for(const p in g.open)if(g.open[p]!==-1&&nu()>g.open[p]){g.open[p]=-1;wijzig()}},
 toon(g){if(g.sub==='toon')return;g.sub='toon';g.deel??=0;g.som+=g.deel;S.tot=nu()+8000},
 tijd(g){if(g.sub==='zoek'){g.deel=0;return this.toon(g),wijzig()}g.deel=null;if(g.z<1)return this.zaak(g),wijzig();af(g,500*g.som,g.som===2?'Beide daders gepakt':g.som?'Niet elke zaak ging goed':'Beide daders lopen nog rond')},
 beeld:g=>({sub:g.sub,z:g.z,rech:g.rech,verd:g.verd,mis:g.mis,gezien:Object.keys(g.open).length,van:actief().length,dader:g.sub==='toon'||g.af?g.dader:null,deel:g.sub==='toon'?g.deel:null}),
 geheim(g,p){const o=g.open[p],zie=o&&o!==-1&&nu()<o;return{k:g.ken[p],w:zie?g.verd[g.dader][g.ken[p]]:null,geweest:!!o,tip:p===S.snor?`De dader is nummer ${g.dader+1}. Praat ze rustig naar een ander.`:null}}
};

/* De Inbraak: hoe langer het stil is, hoe meer buit. Maar soms krijgt iemand stiekem de opdracht om iets hardop te zeggen. */
G.inbraak={
 start(g,a){const D=80;g.buit=0;g.alarm=0;g.max=a.length+5;g.stil=0;g.t=nu()+4000;g.begin=g.t;g.laatst={};g.boete=0;
  const o=hussel(a.filter(p=>p!==S.snor)),stuk=(D-18)/o.length;g.op=o.map((p,i)=>({p,z:pak('zinnen',inhoud.zinnen.length),van:g.t+(7+i*stuk+kans()*Math.max(0,stuk-6))*1000,klaar:0}));S.tot=g.t+D*1000},
 doe(g,p,a){const t=nu();if(a.t!=='geluid'||t<g.begin||t-(g.laatst[p]||0)<1500)return;g.laatst[p]=t;g.alarm++;g.stil=t+2500;g.wie={p,n:(g.wie?.n||0)+1};
  const o=g.op.find(o=>o.p===p&&!o.klaar&&t>=o.van&&t<o.van+6500);if(o)o.klaar=1;if(g.alarm>=g.max)this.einde(g);return 1},
 tik(g){const t=nu();if(t>=g.t){if(t>=g.stil&&t>=g.begin){const oud=Math.floor(g.buit/10);g.buit=Math.min(1000,g.buit+(t-g.t)/1000*1000/60);if(Math.floor(g.buit/10)!==oud)wijzig()}g.t=t}
  for(const o of g.op){if(!o.nu&&t>=o.van&&!o.klaar){o.nu=1;wijzig()}if(!o.klaar&&t>=o.van+6500){o.klaar=-1;g.boete+=80;wijzig()}}
  if(g.buit>=1000&&g.op.every(o=>o.klaar))this.einde(g)},
 einde(g){const n=g.op.filter(o=>o.klaar===1).length;af(g,g.buit-g.boete,`${g.alarm} keer geluid, en maar ${n} keer was het een opdracht${g.boete?`. ${g.op.filter(o=>o.klaar===-1).length} keer niet gezegd: €${g.boete} boete`:''}`)},
 beeld:g=>({buit:tien(g.buit),alarm:g.alarm,max:g.max,stil:g.stil,begin:g.begin,wie:g.wie?.n||0}),
 geheim(g,p){const t=nu(),o=g.op.find(o=>o.p===p&&!o.klaar&&t>=o.van);return{zin:o?inhoud.zinnen[o.z]:null,tip:p===S.snor?'Maak af en toe geluid. Zeg straks dat je een opdracht had.':null}}
};

/* Het Kapperskoor: er moeten precies zoveel mensen tegelijk roepen als er op het scherm staat. Overleggen mag niet. */
G.koor={
 start(g,a){g.r=-1;g.goed=0;this.ronde(g)},
 ronde(g){const n=actief().length;g.r++;g.sub='klaar';let x;do x=rn(n+1);while(x===g.doel||x===0&&kans()<.6);g.doel=x;g.riep=[];g.start=nu()+4200;S.tot=g.start+1900},
 doe(g,p,a){const t=nu();if(a.t!=='geluid'||g.sub!=='klaar'||t<g.start-250||g.riep.includes(p))return;g.riep.push(p);g.wie={p,n:(g.wie?.n||0)+1};return 1},
 toon(g){if(g.sub==='toon')return;g.sub='toon';if(g.riep.length===g.doel)g.goed++;S.tot=nu()+3600},
 tijd(g){if(g.sub==='klaar')return this.toon(g),wijzig();if(g.r<7)return this.ronde(g),wijzig();af(g,125*g.goed,`${g.goed} van de 8 keer precies genoeg stemmen`)},
 beeld:g=>({sub:g.sub,r:g.r,doel:g.doel,start:g.start,goed:g.goed,riep:g.sub==='toon'?g.riep:null}),
 geheim:(g,p)=>({tip:p===S.snor?'Roep als je denkt dat het al genoeg is, of hou juist je mond.':null})
};

/* Eén Gedachte: kies hetzelfde als de rest, zonder te praten */
G.gedachte={
 start(g,a){g.r=-1;g.som=0;this.vraag(g)},
 vraag(g){g.r++;g.sub='kies';const[v,o]=inhoud.gedachten[pak('gedachten',inhoud.gedachten.length)];g.vr=v;g.opt=hussel(o);g.keus={};S.tot=nu()+18000},
 doe(g,p,a){if(g.sub!=='kies'||a.t!=='kies'||g.keus[p]!==undefined||!g.opt[a.i|0])return;g.keus[p]=a.i|0;if(actief().every(q=>g.keus[q]!==undefined))this.toon(g);return 1},
 toon(g){if(g.sub==='toon')return;g.sub='toon';g.tel=g.opt.map((_,i)=>Object.values(g.keus).filter(k=>k===i).length);g.deel=Math.max(0,Math.max(...g.tel)-1)/(actief().length-1);g.som+=g.deel;S.tot=nu()+7000},
 tijd(g){if(g.sub==='kies')return this.toon(g),wijzig();if(g.r<3)return this.vraag(g),wijzig();af(g,250*g.som,g.som>3?'Jullie denken bijna hetzelfde':g.som>1.5?'Soms op één lijn, soms niet':g.som>0?'Bijna iedereen dacht iets anders':'Iedereen dacht iets anders')},
 beeld:g=>({sub:g.sub,r:g.r,vr:g.vr,opt:g.opt,binnen:Object.keys(g.keus).length,van:actief().length,tel:g.sub==='toon'?g.tel:null,deel:g.sub==='toon'?g.deel:null}),
 geheim:(g,p)=>({eigen:g.keus[p]??null,tip:p===S.snor?'Kies iets waar niemand anders aan denkt.':null})
};

/* Niet Loslaten: iedereen houdt zijn duim op een rondje dat steeds verspringt. Laat er één los, dan stopt de teller. */
const VASTTIJD=20;
G.vast={
 start(g,a){g.r=-1;g.som=0;this.poging(g)},
 poging(g){g.r++;g.sub='klaar';g.duim=[];g.zaad=rn(1e6);g.start=null;S.tot=nu()+14000},
 begin(g){g.sub='loop';g.start=nu();S.tot=nu()+VASTTIJD*1000;if(g.duim.length<actief().length)this.toon(g)},
 doe(g,p,a){if(a.t==='vast'&&g.sub==='klaar'&&!g.duim.includes(p)){g.duim.push(p);if(g.duim.length===actief().length)S.tot=Math.min(S.tot,nu()+1500);return 1}
  if(a.t==='los'&&g.duim.includes(p)){g.duim=g.duim.filter(q=>q!==p);if(g.sub==='loop')this.toon(g);else if(g.sub==='klaar')S.tot=Math.max(S.tot,nu()+6000);return 1}},
 toon(g){if(g.sub==='toon')return;const was=g.sub;g.sub='toon';g.sec=was==='loop'?Math.min(VASTTIJD,(nu()-g.start)/1000):0;g.som+=g.sec/VASTTIJD;S.tot=nu()+6000},
 tijd(g){if(g.sub==='klaar')return this.begin(g),wijzig();if(g.sub==='loop')return this.toon(g),wijzig();if(g.r<2)return this.poging(g),wijzig();af(g,1000*g.som/3,`${Math.round(g.som*VASTTIJD)} van de ${VASTTIJD*3} seconden volgehouden`)},
 beeld:g=>({sub:g.sub,r:g.r,start:g.start,duim:g.duim.length,van:actief().length,sec:g.sub==='toon'?g.sec:null,som:g.som,duur:VASTTIJD}),
 geheim:(g,p)=>({zaad:(g.zaad+p*7919)%1e6,vast:g.duim.includes(p),tip:p===S.snor?'Laat los als het rondje verspringt. Dat overkomt iedereen wel eens.':null})
};

/* Eén Lijn: iedereen behalve de rader kent het woord, en ieder mag telkens maar één lijn tekenen */
G.lijn={
 start(g,a){g.b=-1;g.som=0;this.beurt(g)},
 beurt(g){const a=actief(),vorig=g.rader;g.b++;g.sub='teken';do g.rader=kies(a);while(g.rader===vorig);g.set=hussel(inhoud.woorden[pak('woorden',inhoud.woorden.length)]);g.woord=kies(g.set);
  const t=hussel(a.filter(p=>p!==g.rader)),l=a.length<=4?3:a.length<=6?2:1;g.rij=[];for(let i=0;i<l;i++)g.rij.push(...t);g.i=0;g.lijn=[];g.n=0;g.rev=0;g.mis=[];g.bezig=false;S.tot=nu()+15000},
 volgende(g){g.i++;g.bezig=false;if(g.i>=g.rij.length){g.sub='raad';S.tot=nu()+25000}else S.tot=nu()+13000},
 doe(g,p,a){if(g.sub==='teken'&&p===g.rij[g.i]){
   if(a.t==='lijn'&&Array.isArray(a.p)&&a.p.length>1){const pt=a.p.slice(0,Math.min(400,a.p.length&~1)).map(v=>Math.round(num(v,0,1000)));if(!g.bezig){g.lijn.push({k:p,p:pt});g.bezig=true}else if(g.lijn.at(-1).p.length<3000)g.lijn.at(-1).p.push(...pt);g.n++;return 1}
   if(a.t==='klaar'&&g.bezig)return this.volgende(g),1;return}
  if(g.sub==='raad'&&p===g.rader&&a.t==='raad'&&g.set.includes(a.w)&&!g.mis.includes(a.w)){if(a.w===g.woord){g.deel=g.mis.length?.5:1;this.toon(g);return 1}g.mis.push(a.w);if(g.mis.length>1){g.deel=0;this.toon(g)}return 1}},
 toon(g){if(g.sub==='toon')return;g.sub='toon';g.deel??=0;g.som+=g.deel;S.tot=nu()+8000},
 tijd(g){if(g.sub==='teken')return this.volgende(g),wijzig();if(g.sub==='raad'){g.deel=0;return this.toon(g),wijzig()}g.deel=null;if(g.b<1)return this.beurt(g),wijzig();af(g,500*g.som,g.som===2?'Twee keer goed geraden':g.som?'Het lukte maar half':'Niemand snapte die lijnen')},
 beeld:g=>({sub:g.sub,b:g.b,lijn:g.lijn,n:g.n,rev:g.rev,beurt:g.sub==='teken'?g.rij[g.i]:null,straks:g.sub==='teken'?g.rij[g.i+1]??null:null,i:g.i,aantal:g.rij.length,rader:g.rader,mis:g.mis,woord:g.sub==='toon'?g.woord:null,deel:g.sub==='toon'?g.deel:null}),
 geheim:(g,p)=>({woord:p!==g.rader?g.woord:null,set:g.set,tip:p!==S.snor?null:p===g.rader?`Het is “${g.woord}”. Kies iets anders en geef de tekening de schuld.`:`Trek een lijn die ook bij ${g.set.filter(w=>w!==g.woord).slice(0,2).join(' of ')} past.`})
};

/* ---------- het verloop ---------- */
/* meer rondes dan spellen? Dan komt er een nieuwe stapel bij, zonder twee keer hetzelfde achter elkaar */
function vulVolg(n){const p=S.inst.spellen.length?S.inst.spellen:Object.keys(SPELLEN);while(S.volg.length<n){let h=hussel(p);if(h.length>1&&h[0]===S.volg.at(-1))h.push(h.shift());S.volg.push(...h)}}
function begin(namen){const n=namen.length;if(n<5||n>10)return;const o=S;S=api.S=leeg();S.inst=o.inst;S.gebruikt=o.gebruikt;S.vorige=o.volg.slice(0,o.ronde).length?o.volg.slice(0,o.ronde):o.vorige;S.seq=o.seq;
 S.spelers=namen.map((naam,i)=>({id:i+1,naam:String(naam).slice(0,20)||`Speler ${i+1}`,kleur:KLEUREN[i],uit:false}));S.snor=kies(S.spelers).id;
 const r=RONDES(n);S.plan=Array(r).fill(1);
 const p=S.inst.spellen.length?S.inst.spellen:Object.keys(SPELLEN);S.volg=hussel(p).sort((a,b)=>S.vorige.includes(a)-S.vorige.includes(b));vulVolg(r+2);
 fase('rol')}
function intro(){S.game={id:S.volg[S.ronde]};fase('intro')}
function speel(){const g=S.game;fase('spel');G[g.id].start(g,actief());wijzig()}
function test(){S.test={van:nu(),in:{}};fase('test',S.inst.test)}
function uitslag(){const a=actief(),r=a.filter(p=>p!==S.snor).map(p=>{const i=S.test.in[p];return{p,plek:i?i.l.indexOf(S.snor):99,ms:i?i.ms:1e9}}).sort((x,y)=>y.plek-x.plek||y.ms-x.ms);
 const k=Math.min(S.plan[S.ronde]||1,a.length-2);S.uitslag={weg:r.slice(0,k).map(x=>x.p),van:a,rij:[]};
 /* voor de samenvatting: wie zette wie op 1. Blijft geheim tot na de onthulling, want de lijst van de snor zelf verraadt hem. */
 (S.stem||=[]).push({id:S.game.id,geld:S.game.geld||0,weg:S.uitslag.weg,een:Object.entries(S.test.in).map(([p,x])=>[+p,x.l[0]])});S.tel=S.naam=0;fase('uitslag')}
/* hoe vaak stond de snor op 1, wie werd het vaakst verdacht en hoe liep het per ronde. De snor telt niet mee als stemmer: die weet het al. */
function samenvatting(){const R=(S.stem||[]).map(r=>{const l=r.een.filter(([p])=>p!==S.snor);return{id:r.id,geld:r.geld,weg:r.weg,van:l.length,snor:l.filter(x=>x[1]===S.snor).length,l}}),tel={};R.forEach(r=>r.l.forEach(([,x])=>{tel[x]=(tel[x]||0)+1}));
 return{van:R.reduce((a,r)=>a+r.van,0),snor:tel[S.snor]||0,top:Object.entries(tel).map(([p,n])=>({p:+p,n})).sort((a,b)=>b.n-a.n),rondes:R.map(({l,...r})=>r)}}
/* Nabil kiest wiens uitslag in beeld komt. De naam wordt ingetikt (tot n+ty), de vingerafdruk bouwt op, en op tijd op komt de uitslag. */
const uitKlaar=()=>S.uitslag.weg.every(p=>S.uitslag.rij.some((r,i)=>r.p===p&&i<S.tel));
function bekijk(id){const U=S.uitslag;if(S.fase!=='uitslag'||S.tel<U.rij.length||uitKlaar())return;const open=U.van.filter(p=>!U.rij.some(r=>r.p===p));if(id===undefined)id=kies(open);if(!open.includes(id))return;
 const n=nu(),ty=500+130*S.spelers.find(p=>p.id===id).naam.length;U.rij.push({p:id,n,ty,op:n+ty+(U.van.length>7?2300:2900)});S.naam=U.rij.length;wijzig()}
function finale(){const a=actief();S.winnaars=a.filter(p=>p!==S.snor);S.toonOp=nu()+7000+ONTHULT;S.onthuld=false;fase('finale')}
function verder(){switch(S.fase){
 case'rol':return intro();case'intro':return speel();
 case'spel':{const g=S.game,h=G[g.id];if(h.einde)return h.einde(g);if(h.toon&&g.sub!=='toon'&&g.sub!=='uit')h.toon(g);else if(h.tijd)h.tijd(g);return wijzig()}
 case'resultaat':return fase('overleg',S.inst.overleg);case'overleg':return test();case'test':return uitslag();
 case'uitslag':if(!uitKlaar()){const U=S.uitslag;U.weg.forEach(p=>{if(!U.rij.some(r=>r.p===p))U.rij.push({p,n:0,ty:0})});U.rij.forEach(r=>r.op=0);S.naam=U.rij.length;return tik()}S.spelers.forEach(p=>{if(S.uitslag.weg.includes(p.id))p.uit=true});S.ronde++;return actief().length<=2?finale():intro();
 case'finale':if(!S.onthuld){if(S.toonOp-nu()>ONTHULT){S.toonOp=nu()+ONTHULT;return wijzig()}S.toonOp=0;return tik()}return}}
function weghalen(id){const p=S.spelers.find(x=>x.id===id);if(!p||p.uit||['lobby','finale'].includes(S.fase))return;
 if(S.fase==='uitslag')S.spelers.forEach(q=>{if(S.uitslag.weg.includes(q.id))q.uit=true});
 p.uit=p.weg=true;const a=actief(),was=S.fase;if(was==='uitslag')S.ronde++;
 if(a.length<=2)return finale();if(id===S.snor)S.snor=kies(a);
 /* rondes opnieuw verdelen over wie er nog is */
 const r=a.length-2;S.plan=[...S.plan.slice(0,S.ronde),...Array(r).fill(1)];
 if(['resultaat','overleg','test'].includes(was))S.volg.splice(S.ronde,1);vulVolg(S.ronde+r+1);
 S.opnieuw=true;fase('rol')}
/* Pauze: het spel staat stil terwijl alle camera's in beeld zijn. Daarna schuiven alle tijden op, dus niemand verliest bedenktijd. */
function pauze(aan){if(!!S.pauze===!!aan)return;if(aan){S.pauze=nu();return wijzig()}const d=nu()-S.pauze,schuif=o=>{for(const k in o){const v=o[k];if(typeof v==='number'){if(v>1e12&&v<1e13)o[k]=v+d}else if(v&&typeof v==='object')schuif(v)}};S.pauze=0;schuif(S);wijzig()}
function tik(){const t=nu();if(S.pauze)return;
 if(S.fase==='uitslag'){const n=S.uitslag.rij.filter(r=>t>=r.op).length;if(n!==S.tel){S.tel=n;wijzig()}return}
 if(S.fase==='finale'){if(!S.onthuld&&t>=S.toonOp){S.onthuld=true;wijzig()}return}
 if(S.fase==='spel'){const g=S.game,h=G[g.id];h.tik?.(g);if(S.fase==='spel'&&S.tot&&t>=S.tot){if(h.einde)h.einde(g);else h.tijd(g)}return}
 if(S.tot&&t>=S.tot){if(S.fase==='overleg')test();else if(S.fase==='test')uitslag()}}
function doe(id,a){if(S.pauze||!actief().includes(id)||!a)return;
 if(S.fase==='rol'&&a.t==='gezien'&&!S.klaar.includes(id)){S.klaar.push(id);return wijzig()}
 if(S.fase==='test'&&a.t==='test'&&!S.test.in[id]&&Array.isArray(a.l)){const r=actief().filter(p=>p!==id),l=a.l.filter(p=>r.includes(p));if(new Set(l).size!==r.length||l.length!==r.length)return;S.test.in[id]={l,ms:nu()-S.test.van};S.klaar.push(id);if(S.klaar.length===actief().length)return uitslag();return wijzig()}
 if(S.fase==='spel'&&!S.game.af&&G[S.game.id].doe(S.game,id,a))wijzig()}
function host(a){if(S.pauze&&['nieuw','verder','lobby','ander','weg'].includes(a.t))pauze(false);switch(a.t){case'pauze':return pauze(a.aan);case'nieuw':return begin(a.namen);case'verder':return verder();case'weg':return weghalen(a.id);case'wie':return bekijk(a.id);
 case'lobby':{const o=S;S=api.S={...leeg(),inst:o.inst,gebruikt:o.gebruikt,vorige:o.volg.slice(0,o.ronde),seq:o.seq};return fase('lobby')}
 case'ander':if(S.fase!=='intro')return;{const r=S.volg.splice(S.ronde,1)[0];S.volg.push(r);return intro()}
 case'tijd':if(S.tot&&!['toren','klok'].includes(S.fase==='spel'&&S.game.id)){S.tot+=30000;wijzig()}return;
 case'inst':Object.assign(S.inst,a.inst);return wijzig()}}
function beeld(){const g=S.game,open=S.fase==='finale'&&S.onthuld;
 const b={fase:S.fase,seq:S.seq,nu:nu(),tot:S.tot,pot:S.pot,mis:S.mis,ronde:S.ronde,rondes:S.plan.length,opnieuw:!!S.opnieuw,pauze:!!S.pauze,klaar:S.klaar,inst:S.inst,hist:S.hist,
  spelers:S.spelers.map(({id,naam,kleur,uit,weg})=>({id,naam,kleur,uit:!!uit,weg:!!weg})),game:g?{id:g.id,geld:g.af?g.geld:null,uitleg:g.uitleg||null}:null};
 if(g&&['spel','resultaat'].includes(S.fase))Object.assign(b.game,G[g.id].beeld(g));
 if(S.fase==='uitslag'){const U=S.uitslag,klaar=uitKlaar(),l=U.rij[U.rij.length-1];
  b.uitslag={aantal:U.weg.length,klaar,rij:U.van.map(p=>{const i=U.rij.findIndex(r=>r.p===p);return{p,af:i>=0&&i<S.tel?U.weg.includes(p):klaar?false:null}}),
   /* wie nu in beeld staat; af is null zolang het nog spannend is */
   nu:klaar?{p:U.weg,af:true,klaar}:!l?null:{p:[l.p],nr:U.rij.length,n:l.n,ty:l.ty,op:l.op,af:S.tel>=U.rij.length?U.weg.includes(l.p):null}}}
 if(S.fase==='finale'){b.toonOp=S.toonOp;b.onthuld=S.onthuld;b.over=actief();if(open){b.snor=S.snor;b.winnaars=S.winnaars;b.sam=samenvatting()}}
 return b}
function voor(id){const b=beeld(),p=S.spelers.find(x=>x.id===id);if(!p)return{...b,ik:null};
 const ik={id,uit:p.uit,snor:id===S.snor};if(S.fase==='spel'&&!p.uit&&!S.game.af)ik.g=G[S.game.id].geheim(S.game,id);
 if(S.fase==='test')ik.test=!!S.test.in[id];return{...b,ik}}
/* Meekijken met één speler, voor de kijkers. Alleen wat voor iedereen hetzelfde is: alles wat verraadt wie de snor is (of juist niet) blijft weg.
   Heeft iemand zijn hint of zijn stukje code bekeken, dan blijft dat voor de kijkers staan, ook als het op zijn eigen telefoon alweer weg is. */
function meekijk(id){const p=S.spelers.find(x=>x.id===id),h=S.game;if(!p||p.uit||S.fase!=='spel'||h.af)return null;const was=S.snor;let g;S.snor=null;try{g={...G[h.id].geheim(h,id)}}finally{S.snor=was}
 delete g.tip;delete g.zin;if(h.id==='kluis'){g.code=h.open[id]?h.blok[g.vak].c:null}if(h.id==='getuige')g.w=h.open[id]?h.verd[h.dader][g.k]:null;if(h.id==='klok')g.tijd=h.tijd_[id]??null;return{...beeld(),ik:{id,uit:false,snor:false,g}}}
const api={S,doe,host,tik,beeld,voor,meekijk};return api}
