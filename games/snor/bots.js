/* ===================== TESTSPELERS (vullen het spel aan als er te weinig spelers zijn, of om te proberen) ===================== */
function maakBots(spel,mens,kans=Math.random,nu=()=>Date.now()){
let m={},seq='';const pas={};const rn=n=>Math.floor(kans()*n),kies=a=>a[rn(a.length)];
const straks=(k,min,max)=>{if(m[k]===undefined)m[k]=nu()+min+kans()*(max-min);return nu()>=m[k]};
return function(){const b=spel.beeld(),g=b.game,s=[b.seq,g?.sub,g?.b,g?.q,g?.r].join();if(s!==seq){seq=s;m={}}
 const bots=b.spelers.filter(p=>!p.uit&&!mens().includes(p.id)).map(p=>p.id),over=b.spelers.filter(p=>!p.uit);
 for(const p of bots){const v=spel.voor(p),ik=v.ik,S=ik.snor,doe=a=>spel.doe(p,a);
  if(b.fase==='rol'&&straks('rol'+p,900,3500))doe({t:'gezien'});
  if(b.fase==='test'&&!ik.test&&straks('t'+p,3500,11000)){/* onschuldige testspelers krijgen elke ronde een iets beter gevoel */
   doe({t:'test',l:over.filter(q=>q.id!==p).map(q=>[q.id,kans()]).sort((x,y)=>x[1]-y[1]).map(x=>x[0])})}
  if(b.fase!=='spel'||!ik.g)continue;const G=ik.g;
  if(g.id==='kluis'){if(!G.geweest&&straks('k'+p,1500,6000))doe({t:'kijk'});if(G.code&&!m['c'+p]){m['c'+p]=S?G.code.slice(0,-1)+rn(10):kans()<.12?G.code.slice(0,-1)+rn(10):G.code;(m.gezegd=m.gezegd||{})[G.vak]=m['c'+p]}
   if(g.kraker===p){const i=g.inv.findIndex((x,i)=>!x&&m.gezegd?.[i]);if(i>=0&&straks('v'+i,700,1800))doe({t:'vak',i,v:m.gezegd[i]});else if(i<0&&g.inv.every(x=>x)&&straks('kl',900,1500))doe({t:'klaar'})}}
  if(g.id==='doolhof'){/* kortste weg naar het volgende doel, om de vallen heen */
   const doelen=g.zak.length?g.zak:[g.uit],vol=new Map([[g.pos,-1]]),rij=[g.pos];let eind=-1;while(rij.length){const c=rij.shift();if(doelen.includes(c)){eind=c;break}for(let d=0;d<4;d++)if(g.m[c]>>d&1){const n=c+[0,1,0,-1][d]+[-1,0,1,0][d]*g.W;if(!vol.has(n)&&!g.val.includes(n)&&(n!==g.uit||doelen.includes(n))){vol.set(n,c);rij.push(n)}}}
   let c=eind;while(c>=0&&vol.get(c)!==g.pos)c=vol.get(c);const df=c-g.pos,d=df===-g.W?0:df===1?1:df===g.W?2:3;
   if(eind>=0&&d!==g.dir){const key='d'+g.pos+'_'+p;if(G.knop.includes(d)&&straks(key,S?500:60,S?1500:330))doe({t:'knop',k:d})}
   if(S&&straks('sab'+(m.nn||0),4000,9000)){m.nn=(m.nn||0)+1;doe({t:'knop',k:kies(G.knop)})}}
  if(g.id==='tekenen'&&g.sub==='teken'){if(g.tek===p){const k=m.lijn||0;if(k<9&&straks('l'+k,800,2000)){m.lijn=k+1;let x=200+rn(600),y=200+rn(600);const pt=[x,y];const a0=kans()*6;for(let i=0;i<14;i++){x+=Math.cos(a0+i*.45)*(20+k*4);y+=Math.sin(a0+i*.45)*(20+k*4);pt.push(x,y)}doe({t:'lijn',k:0,p:pt})}}
   else if(!G.raad&&straks('r'+p,9000,20000)){const w=spel.S.game.woord;doe({t:'raad',w:S?kies(G.set.filter(x=>x!==w)):kans()<.72?w:kies(G.set)})}}
  if(g.id==='toren'&&g.cur?.p===p&&nu()>g.cur.van){const k='x'+g.i;if(m[k]===undefined){m[k]=g.mid+(kans()-.5)*(S?22:9);m[k+'n']=nu()+600+rn(1800)}const x=torenX(g.cur,nu());if(nu()>m[k+'n']&&Math.abs(x-m[k])<4)doe({t:'los',x:m[k]})}
  if(g.id==='schatting'&&g.sub==='raad'&&G.eigen===null&&straks('s'+p,g.punt?7000:5000,17000)){const w=spel.S.game.w,r=g.hi-g.lo;doe({t:'schat',v:w+(S?(kans()<.5?-1:1)*r*.35:(kans()-.5)*r*.3)})}
  if(g.id==='volgorde'&&g.sub==='leg'&&g.baas===p){if(m.plan===undefined){const get=spel.S.game.get;m.plan=over.map(q=>[q.id,get[q.id]+(kans()-.5)*(q.id===spel.S.snor||S?70:18)]).sort((x,y)=>x[1]-y[1]).map(x=>x[0])}
   const k=g.leg.length;if(k<m.plan.length){if(straks('w'+k,1500,3200))doe({t:'leg',l:m.plan.slice(0,k+1)})}else if(straks('kl',1200,2500))doe({t:'klaar'})}
  if(g.id==='getuige'&&g.sub==='zoek'){if(!G.geweest&&straks('gk'+p,1500,6000))doe({t:'kijk'});if(G.w!==null&&m['gz'+p]===undefined)m['gz'+p]=[G.k,S?rn(4):kans()<.1?rn(4):G.w];
   if(g.rech===p&&g.gezien>=over.length&&straks('gw'+g.mis.length,6000,11000)){const t=Object.entries(m).filter(([k])=>k.startsWith('gz')).map(x=>x[1]),punt=g.verd.map((v,i)=>[t.filter(([k,w])=>v[k]===w).length+kans()*.5-(g.mis.includes(i)?99:0),i]).sort((x,y)=>S?x[0]-y[0]:y[0]-x[0]);doe({t:'wijs',i:(S?punt.filter(x=>x[0]>-50):punt)[0][1]})}}
  if(g.id==='inbraak'&&nu()>g.begin){if(G.zin){if(straks('iz'+G.zin+p,700,2600)&&!m['id'+G.zin]){m['id'+G.zin]=1;if(kans()<.92)doe({t:'geluid'})}}if(S&&straks('is'+(m.isn||0),9000,22000)){m.isn=(m.isn||0)+1;doe({t:'geluid'})}}
  if(g.id==='koor'&&g.sub==='klaar'&&nu()>=g.start){const k='ko'+p;if(m[k]===undefined)m[k]=nu()+kans()*1300;if(nu()>=m[k]&&!m[k+'d']){m[k+'d']=1;if(kans()<g.doel/over.length*(S?1.5:1.02))doe({t:'geluid'})}}
  if(g.id==='gedachte'&&g.sub==='kies'&&G.eigen===null&&straks('ge'+p,2500,11000)){const top=[...g.opt].sort()[0];doe({t:'kies',i:S?rn(6):kans()<.62?g.opt.indexOf(top):rn(6)})}
  if(g.id==='vast'){if(g.sub==='klaar'&&!G.vast&&straks('va'+p,600,3200))doe({t:'vast'});if(g.sub==='loop'&&m['vl'+p]===undefined)m['vl'+p]=kans()<(S?.6:.05)?nu()+3000+kans()*15000:Infinity;if(g.sub==='loop'&&nu()>=m['vl'+p])doe({t:'los'})}
  if(g.id==='lijn'){if(g.sub==='teken'&&g.beurt===p&&straks('ln'+g.i,900,2600)&&!m['lk'+g.i]){m['lk'+g.i]=1;let x=250+rn(500),y=250+rn(500);const pt=[x,y],a0=kans()*6,b=(kans()-.5)*.6;for(let i=0;i<16;i++){x+=Math.cos(a0+i*b)*34;y+=Math.sin(a0+i*b)*34;pt.push(x,y)}doe({t:'lijn',p:pt});doe({t:'klaar'})}
   if(g.sub==='raad'&&g.rader===p&&straks('lr'+g.mis.length,4000,9000)){const w=spel.S.game.woord,r=G.set.filter(x=>x!==w&&!g.mis.includes(x));doe({t:'raad',w:S?kies(r):kans()<.6?w:kies(r)})}}
  if(g.id==='klok'&&g.sub==='loop'&&!G.gedrukt){const k='z'+p;if(m[k]===undefined)m[k]=g.start+g.doel*1000*(1+(kans()-.5)*.16)+(S?(kans()<.5?-1:1)*(2000+rn(2500)):0);if(nu()>=m[k])doe({t:'stop',ms:nu()-g.start})}
 }}}
