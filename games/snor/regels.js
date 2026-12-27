/* ===================== SPELREGELS (geen beeld, draait ook op een server) =====================
   const spel = maakSpel({inhoud:INHOUD, nu:()=>Date.now(), kans:Math.random, wijzig:()=>{...}});
   spel.host({t:'nieuw',namen:[...]})   acties van de host
   spel.doe(spelerId,{t:...})           acties van een speler
   spel.tik()                           elke 100 ms aanroepen
   spel.beeld()                         wat iedereen mag zien (studio, host, kijkers)
   spel.voor(spelerId)                  hetzelfde + de geheime info van alleen die speler
   Alleen spel.S weet wie de snor is. Het spel draait in het venster van Nabil: stuur S nooit naar een speler en laat hem nooit in beeld zien. */
const KLEUREN=['#ff6a00','#2f9bff','#ffd21f','#2fd07a','#ff5fa8','#b58cff','#f4f4ff','#ff4438','#25d5d5','#b6e34a'];
const SPELLEN={kluis:'De Kluis',doolhof:'Het Doolhof',tekenen:'Doorgetekend',toren:'De Snorrentoren',schatting:'De Schatting',volgorde:'Op Volgorde',klok:'Blind Klokken'};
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
 const k=Math.min(S.plan[S.ronde]||1,a.length-2),weg=r.slice(0,k).map(x=>x.p),rij=hussel(a),laatste=Math.max(...weg.map(p=>rij.indexOf(p)));
 /* per speler: op tijd n komt de naam in beeld, op tijd op de uitslag. Is iedereen die weg moet geweest, dan mag de rest in één keer door. */
 const snel=a.length>7,spanning=snel?2200:3000,rust=snel?1700:2400;let t=nu()+3600;
 S.uitslag={weg,rij:rij.map((p,i)=>{const n=t;if(i<=laatste){t+=spanning+rust;return{p,n,op:n+spanning}}return{p,n,op:n}})};S.tel=S.naam=0;fase('uitslag')}
function finale(){const a=actief();S.winnaars=a.filter(p=>p!==S.snor);S.toonOp=nu()+7000;S.onthuld=false;fase('finale')}
function verder(){switch(S.fase){
 case'rol':return intro();case'intro':return speel();
 case'spel':{const g=S.game,h=G[g.id];if(h.einde)return h.einde(g);if(h.toon&&g.sub!=='toon'&&g.sub!=='uit')h.toon(g);else if(h.tijd)h.tijd(g);return wijzig()}
 case'resultaat':return fase('overleg',S.inst.overleg);case'overleg':return test();case'test':return uitslag();
 case'uitslag':if(S.tel<S.uitslag.rij.length){S.uitslag.rij.forEach(r=>r.n=r.op=0);return tik()}S.spelers.forEach(p=>{if(S.uitslag.weg.includes(p.id))p.uit=true});S.ronde++;return actief().length<=2?finale():intro();
 case'finale':if(!S.onthuld){S.toonOp=0;return tik()}return}}
function weghalen(id){const p=S.spelers.find(x=>x.id===id);if(!p||p.uit||['lobby','finale'].includes(S.fase))return;
 if(S.fase==='uitslag')S.spelers.forEach(q=>{if(S.uitslag.weg.includes(q.id))q.uit=true});
 p.uit=p.weg=true;const a=actief(),was=S.fase;if(was==='uitslag')S.ronde++;
 if(a.length<=2)return finale();if(id===S.snor)S.snor=kies(a);
 /* rondes opnieuw verdelen over wie er nog is */
 const r=a.length-2;S.plan=[...S.plan.slice(0,S.ronde),...Array(r).fill(1)];
 if(['resultaat','overleg','test'].includes(was))S.volg.splice(S.ronde,1);vulVolg(S.ronde+r+1);
 S.opnieuw=true;fase('rol')}
function tik(){const t=nu();
 if(S.fase==='uitslag'){const n=S.uitslag.rij.filter(r=>t>=r.op).length,m=S.uitslag.rij.filter(r=>t>=r.n).length;if(n!==S.tel||m!==S.naam){S.tel=n;S.naam=m;wijzig()}return}
 if(S.fase==='finale'){if(!S.onthuld&&t>=S.toonOp){S.onthuld=true;wijzig()}return}
 if(S.fase==='spel'){const g=S.game,h=G[g.id];h.tik?.(g);if(S.fase==='spel'&&S.tot&&t>=S.tot){if(h.einde)h.einde(g);else h.tijd(g)}return}
 if(S.tot&&t>=S.tot){if(S.fase==='overleg')test();else if(S.fase==='test')uitslag()}}
function doe(id,a){if(!actief().includes(id)||!a)return;
 if(S.fase==='rol'&&a.t==='gezien'&&!S.klaar.includes(id)){S.klaar.push(id);return wijzig()}
 if(S.fase==='test'&&a.t==='test'&&!S.test.in[id]&&Array.isArray(a.l)){const r=actief().filter(p=>p!==id),l=a.l.filter(p=>r.includes(p));if(new Set(l).size!==r.length||l.length!==r.length)return;S.test.in[id]={l,ms:nu()-S.test.van};S.klaar.push(id);if(S.klaar.length===actief().length)return uitslag();return wijzig()}
 if(S.fase==='spel'&&!S.game.af&&G[S.game.id].doe(S.game,id,a))wijzig()}
function host(a){switch(a.t){case'nieuw':return begin(a.namen);case'verder':return verder();case'weg':return weghalen(a.id);
 case'lobby':{const o=S;S=api.S={...leeg(),inst:o.inst,gebruikt:o.gebruikt,vorige:o.volg.slice(0,o.ronde),seq:o.seq};return fase('lobby')}
 case'ander':if(S.fase!=='intro')return;{const r=S.volg.splice(S.ronde,1)[0];S.volg.push(r);return intro()}
 case'tijd':if(S.tot&&!['toren','klok'].includes(S.fase==='spel'&&S.game.id)){S.tot+=30000;wijzig()}return;
 case'inst':Object.assign(S.inst,a.inst);return wijzig()}}
function beeld(){const g=S.game,open=S.fase==='finale'&&S.onthuld;
 const b={fase:S.fase,seq:S.seq,nu:nu(),tot:S.tot,pot:S.pot,mis:S.mis,ronde:S.ronde,rondes:S.plan.length,opnieuw:!!S.opnieuw,klaar:S.klaar,inst:S.inst,hist:S.hist,
  spelers:S.spelers.map(({id,naam,kleur,uit,weg})=>({id,naam,kleur,uit:!!uit,weg:!!weg})),game:g?{id:g.id,geld:g.af?g.geld:null,uitleg:g.uitleg||null}:null};
 if(g&&['spel','resultaat'].includes(S.fase))Object.assign(b.game,G[g.id].beeld(g));
 if(S.fase==='uitslag'){const U=S.uitslag,n=U.rij.length,klaar=S.tel>=n,i=S.naam-1;
  b.uitslag={aantal:U.weg.length,rij:U.rij.map((r,i)=>({p:r.p,af:i<S.tel?U.weg.includes(r.p):null})),
   /* wie nu in beeld staat; af is null zolang het nog spannend is */
   nu:klaar?{p:U.weg,af:true,klaar}:i<0?null:{p:[U.rij[i].p],nr:i+1,af:i<S.tel?U.weg.includes(U.rij[i].p):null}}}
 if(S.fase==='finale'){b.toonOp=S.toonOp;b.onthuld=S.onthuld;b.over=actief();if(open){b.snor=S.snor;b.winnaars=S.winnaars}}
 return b}
function voor(id){const b=beeld(),p=S.spelers.find(x=>x.id===id);if(!p)return{...b,ik:null};
 const ik={id,uit:p.uit,snor:id===S.snor};if(S.fase==='spel'&&!p.uit&&!S.game.af)ik.g=G[S.game.id].geheim(S.game,id);
 if(S.fase==='test')ik.test=!!S.test.in[id];return{...b,ik}}
const api={S,doe,host,tik,beeld,voor};return api}
