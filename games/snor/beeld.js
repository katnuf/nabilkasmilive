// Gedeeld: tekent de studio, het telefoonscherm van een speler en de geluidjes. De spelregels staan in regels.js.
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LOGO='logo.webp',eur=n=>'€'+Math.round(n).toLocaleString('nl-NL'),get=(n,e)=>n.toLocaleString('nl-NL',{useGrouping:e!=='jaar'});
const eh=e=>e==='jaar'||!e?'':' '+e,komma=n=>n.toFixed(1).replace('.',',');
const SNORP='M50 14c-6-9-18-11-26-4-5 5-9 8-14 6-4-2-4-7 0-8-6-1-10 4-9 10 2 9 13 12 23 9 10-2 19-5 26-11 7 6 16 9 26 11 10 3 21 0 23-9 1-6-3-11-9-10 4 1 4 6 0 8-5 2-9-1-14-6-8-7-20-5-26 4z';
const KROON=`<svg class="kroon" viewBox="-4 0 108 90" aria-label="Winnaar" role="img"><path d="M8 74 2 22l27 20L50 6l21 36 27-20-6 52z" fill="#ffc62b"/><path d="M50 6l21 36 27-20-6 52H50z" fill="#f0a400"/><path d="M8 74h84v12H8z" fill="#ff9a1f"/><circle cx="50" cy="8" r="6" fill="#fff3c4"/><circle cx="5" cy="24" r="5" fill="#fff3c4"/><circle cx="95" cy="24" r="5" fill="#fff3c4"/><circle cx="50" cy="60" r="7" fill="#1a2bff"/><circle cx="26" cy="62" r="5" fill="#fff"/><circle cx="74" cy="62" r="5" fill="#fff"/></svg>`;
const snor=(x,y,w,f='#fff',r=0)=>`<path d="${SNORP}" fill="${f}" transform="translate(${x} ${y}) rotate(${r}) scale(${w/100}) translate(-50 -17)"/>`;

/* ---------- mensen in het donker (tot de camera erin zit) ---------- */
const HOOFD=['M60 84c0-34 18-48 40-48s42 14 40 48l18 4c2 8-30 8-58 6z','M46 80c20 8 88 8 108 0l-16-10c-2-34-14-44-38-44s-36 10-38 44z','M58 96c-10-40 14-64 42-64s52 24 42 64c-6-20-20-28-42-28s-36 8-42 28z','M50 130c-10-70 20-104 50-104s60 34 50 104l-14 10V92c-14-18-58-18-72 0v48z','M80 34c0-26 40-26 40 0 16 6 24 24 22 52-14-22-70-22-84 0-2-28 6-46 22-52z','M56 90c-12-10-6-26 4-30 0-16 16-26 28-20 10-12 28-10 34 2 14-2 24 12 18 24 10 8 8 20 0 26-20-16-62-18-84-2z','M58 90c-4-36 14-56 44-56 30-2 46 22 40 56-10-16-20-24-30-26-20 14-40 10-54 26z','M58 88h84c2-34-14-54-42-54S56 54 58 88zM52 84h96v14H52z','M62 92c-8-30-2-56 12-62l8 10 10-16 12 14 14-12 6 18c14 6 20 24 14 48-14-18-62-18-76 0z','M54 150c-12-60-4-118 46-118s58 58 46 118l-12-56c-16-14-52-14-68 0z'];
const mens=(k,i)=>`<svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><radialGradient id="l${i}" cx=".5" cy=".34" r=".62"><stop stop-color="${k}" stop-opacity=".85"/><stop offset=".55" stop-color="${k}" stop-opacity=".22"/><stop offset="1" stop-color="#02030f"/></radialGradient></defs><rect x="-200" width="600" height="240" fill="#02030f"/><rect x="-60" width="320" height="240" fill="url(#l${i})"/><g fill="#04051a" stroke="${k}" stroke-opacity=".75" stroke-width="2.5"><path d="M10 250c0-62 38-84 90-84s90 22 90 84z"/><path d="M82 140h36v34c0 16-36 16-36 0z" stroke="none"/><path d="M62 96c0-40 16-56 38-56s38 16 38 56c0 38-20 58-38 58S62 134 62 96z"/><path d="${HOOFD[i%10]}"/></g><g fill="#fff"><ellipse cx="86" cy="101" rx="5" ry="2.6"/><ellipse cx="114" cy="101" rx="5" ry="2.6"/></g></svg>`;

/* ---------- plaatje per spel ---------- */
const PLAAT={
kluis:`<rect x="30" y="30" width="240" height="240" rx="26" fill="#0a0c33"/><rect x="42" y="42" width="216" height="216" rx="18" fill="#2a3aff"/><path d="M42 240 258 60v180a18 18 0 0 1-18 18H60a18 18 0 0 1-18-18z" fill="#1420c8"/><circle cx="150" cy="150" r="76" fill="#04051a"/><circle cx="150" cy="150" r="58" fill="#ff6a00"/><path d="M109 191a58 58 0 0 0 82-82z" fill="#c24d00"/><g stroke="#fff" stroke-width="13" stroke-linecap="round"><path d="M150 98v104M98 150h104"/></g><circle cx="150" cy="150" r="20" fill="#fff"/><path d="M20 80h22v36H20zM20 184h22v36H20z" fill="#ff9a1f"/>`,
doolhof:`<rect x="24" y="24" width="252" height="252" rx="20" fill="#04051a"/><path d="M50 50h200v200H50zM50 110h70v70h60v-90h70M120 250v-30h70" fill="none" stroke="#c9cdf7" stroke-width="16" stroke-linejoin="round"/><path d="M82 66h16l-4 9c16 7 22 34 10 34H76c-12 0-6-27 10-34z" fill="#ffd21f"/><g transform="translate(214 212)"><circle r="24" fill="#ffd9b8"/><path d="M-32-8h64l-8-8c0-18-10-24-24-24s-24 6-24 24z" fill="#ff6a00"/></g>${snor(214,221,34,'#04051a')}`,
tekenen:`<path d="M34 44h232v190H34z" fill="#0a0c33" stroke="#2a3aff" stroke-width="12"/><path d="M66 180c20-90 50-90 60-30s34 30 30-14 40-60 74-20" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><g transform="translate(222 122) rotate(38)"><path d="M-17-110h34V20L0 56-17 20z" fill="#ff6a00"/><path d="M0-110h17V20L0 56z" fill="#c24d00"/><path d="M-17 20h34L0 56z" fill="#ffd9b8"/><path d="M-6 43H6L0 56z" fill="#04051a"/><path d="M-17-110h34v-22h-34z" fill="#fff"/></g>`,
toren:`<path d="M20 268h260v14H20z" fill="#2a3aff"/>${[['#ff6a00',60,216,180],['#2f9bff',74,164,156],['#f4f4ff',70,112,130]].map(([k,x,y,w])=>`<rect x="${x}" y="${y}" width="${w}" height="48" rx="9" fill="${k}"/><rect x="${x}" y="${y}" width="${w}" height="13" rx="6" fill="#0004"/>${snor(x+w/2,y+32,54,'#04051a')}`).join('')}<g transform="rotate(16 200 60)"><rect x="150" y="36" width="110" height="46" rx="9" fill="#ffd21f"/><rect x="150" y="36" width="110" height="13" rx="6" fill="#0004"/>${snor(205,67,50,'#04051a')}</g>`,
schatting:`<path d="M142 60h16v190h-16zM90 250h120v18H90z" fill="#2a3aff"/><g transform="rotate(-9 150 76)"><path d="M40 68h220v14H40z" fill="#fff"/><path d="M50 82 20 160h60zM250 82l-30 78h60z" fill="none" stroke="#a9afe0" stroke-width="5"/><path d="M12 160h76c0 50-76 50-76 0zM212 160h76c0 50-76 50-76 0z" fill="#ff6a00"/></g><text x="150" y="50" font-size="58" text-anchor="middle" fill="#ff9a1f">?</text>`,
volgorde:`${[['#2f9bff',-14,'7',70],['#fff',0,'42',150],['#ff6a00',14,'93',230]].map(([k,r,t,x])=>`<g transform="translate(${x} 160) rotate(${r})"><rect x="-52" y="-84" width="104" height="160" rx="14" fill="${k}" stroke="#04051a" stroke-width="6"/><text y="14" font-size="54" text-anchor="middle" fill="#04051a">${t}</text></g>`).join('')}`,
klok:`<circle cx="150" cy="150" r="122" fill="#0a0c33"/><circle cx="150" cy="150" r="106" fill="#f3f4ff"/><g stroke="#0404a8" stroke-width="9" stroke-linecap="round">${Array.from({length:12},(_,i)=>`<path d="M150 58v13" transform="rotate(${i*30} 150 150)"/>`).join('')}</g><path d="M150 150V92M150 150l34 20" stroke="#04051a" stroke-width="12" stroke-linecap="round"/><circle cx="150" cy="150" r="10" fill="#ff6a00"/>${snor(150,192,170,'#04051a')}`};
const plaat=(id,w)=>`<svg viewBox="0 0 300 300" width="${w}" height="${w}" aria-hidden="true">${PLAAT[id]}</svg>`;
const REGELS={
kluis:'Iedereen ziet een paar seconden een stukje van de code. Bij één speler flitst het extra kort. Zeg hardop wat je zag, de kraker tikt alles in.',
doolhof:'Jullie besturen samen één mannetje, maar ieder kan maar één kant op. Roep DRUK en jouw kant gaat aan. Pak drie geldzakken, haal de uitgang en blijf uit de vallen.',
tekenen:'Eén speler tekent, de rest kiest uit zes woorden die op elkaar lijken. Drie tekeningen, en elk goed antwoord is geld.',
toren:'Om de beurt laat je een blik los. Wat uitsteekt valt eraf, dus de toren wordt steeds smaller. Helemaal mis kost geld.',
schatting:'Drie vragen, iedereen schuift zijn eigen antwoord in. Alleen het gemiddelde van het team telt, en niemand ziet wie wat koos.',
volgorde:'Iedereen krijgt een geheim getal van 1 tot 100. Omschrijf het zonder een getal te noemen. De baas legt alles op volgorde.',
klok:'Tel in je hoofd en druk op het juiste moment. Na elke ronde komen de tijden in beeld, zonder namen.'};

/* ---------- gedeelde tekeningen: doolhof, toren, tekening ---------- */
const doolhof=g=>{const s=100;let m='';for(let c=0;c<g.m.length;c++){const x=c%g.W*s,y=(c/g.W|0)*s,o=g.m[c];if(!(o&2))m+=`M${x+s} ${y}v${s}`;if(!(o&4))m+=`M${x} ${y+s}h${s}`}
 const p=c=>`translate(${c%g.W*s+50} ${(c/g.W|0)*s+50})`;
 return`<svg viewBox="-8 -8 ${g.W*s+16} ${g.H*s+16}" class="dh" role="img" aria-label="Doolhof"><rect x="-8" y="-8" width="${g.W*s+16}" height="${g.H*s+16}" rx="16" fill="#02030f"/><g transform="${p(g.uit)}"><path d="M-30 42v-60c0-34 60-34 60 0v60z" fill="#ff6a00"/><path d="M-19 42v-56c0-22 38-22 38 0v56z" fill="#ffe7c9"/></g>
 ${g.val.map(c=>`<g transform="${p(c)} rotate(-35)"><path d="M-36-12h50v20h-42c-6 0-8-10-8-20z" fill="#dfe3ff"/><path d="M-32 2h46v6h-42z" fill="#8b93d8"/><path d="M14-14h28v24H14z" fill="#d3203a"/></g>`).join('')}
 <g class="zk">${g.zak.map(c=>`<g transform="${p(c)}"><path d="M-10-24h20l-5 11c20 8 27 44 13 44h-36c-14 0-7-36 13-44z" fill="#ffd21f"/><text y="22" font-size="28" text-anchor="middle" fill="#7a4a00">€</text></g>`).join('')}</g>
 <path d="M0 0h${g.W*s}v${g.H*s}H0z${m}" fill="none" stroke="#c9cdf7" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
 <g class="man" style="transition:transform .52s linear"><circle r="22" cy="6" fill="#ffd9b8"/><path d="M-30-6h60l-8-7c0-17-9-23-22-23s-22 6-22 23z" fill="#fff"/><path d="M-22-13h44v7h-44z" fill="#ff6a00"/>${snor(0,14,32,'#04051a')}</g></svg>`};
const blik=(x,y,w,k)=>`<g transform="translate(${x-w/2} ${y})"><rect width="${w}" height="8.4" rx="1.5" fill="${k}"/><rect width="${w}" height="2.2" rx="1" fill="#04051a" opacity=".38"/><rect y="7" width="${w}" height="1.4" rx=".7" fill="#04051a" opacity=".3"/>${snor(w/2,5.1,Math.min(12,w*.55),'#04051a')}</g>`;
const toren=(v,g,hoog,bij)=>{const kl=id=>v.spelers.find(p=>p.id===id)?.kleur,H=hoog,top=g.blok.length,cy=Math.max(0,top*8.6-H*.42);
 const l=g.laatst&&g.laatst.soort!=='raak'?`<g class="val" key="${g.laatst.n}"><g class="vv">${blik(g.laatst.x,H-12-(top-(g.laatst.soort==='mis'?0:1))*8.6-8.6,Math.max(2,g.laatst.w),kl(g.laatst.p))}</g></g>`:'';
 return`<svg viewBox="${-bij} 0 ${100+2*bij} ${H}" class="tr" preserveAspectRatio="xMidYMax slice"><g transform="translate(0 ${cy})"><path d="M18 ${H-11.8}h64v3H18z" fill="#ff6a00"/><path d="M24 ${H-9}h52l4 9H20z" fill="#0a0c33"/>
 ${g.blok.map((b,i)=>blik(b.x,H-12-(i+1)*8.6,b.w,kl(b.p))).join('')}${l}<g class="los" data-y="${H-12-(top+1)*8.6-3}">${g.cur?blik(0,0,g.br,kl(g.cur.p)):''}</g></g></svg>`};
const INKT=['#ffffff','#ff6a00','#2f9bff','#ffd21f','#ff4438','#2fd07a'];
const lijnen=g=>g.lijn.map(l=>`<polyline points="${l.p.map((n,i)=>+n+(i%2?' ':',')).join('')}" fill="none" stroke="${INKT[l.k]||'#fff'}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const punten=g=>`<svg viewBox="0 0 1000 1000" class="tel-p" preserveAspectRatio="none" style="width:100%;height:100%">${g.punt.map(([x,y,r])=>snor(x,y,46,'#fff',r)).join('')}</svg>`;
const wie=(v,id)=>esc(v.spelers.find(p=>p.id===id)?.naam);
const letter=i=>'ABCDEFGHIJ'[i];

/* ---------- wat er in de spiegel staat ---------- */
function spiegel(v){const g=v.game,k=(t,c='k')=>`<div class="${c}">${t}</div>`;
 const ronde=`Ronde ${v.ronde+1} van ${v.rondes}`;
 switch(v.fase){
 case'lobby':return{a:`<img src="${LOGO}" alt="De Snor" style="height:540px"><p style="color:#fff">${v.spelers.length<5?`Nog ${5-v.spelers.length} ${v.spelers.length===4?'plek':'plekken'} tot we kunnen beginnen`:`${v.spelers.length} spelers. Wie is de snor?`}</p>`};
 case'rol':return{a:`<h2 class="op">Eén van jullie<br>is de snor</h2><p>${v.opnieuw?'Kijk allemaal nog een keer op je telefoon.':'Kijk op je telefoon wie je bent. Laat het aan niemand zien.'}</p>`,b:k(`Gekeken: ${v.klaar.length} van de ${v.spelers.filter(p=>!p.uit).length}`)};
 case'intro':return{a:`<div class="sting"><img src="${LOGO}" alt=""></div><div class="rij">${plaat(g.id,430)}<div style="max-width:720px"><span class="k">${ronde}</span><h2>${SPELLEN[g.id]}</h2><p>${REGELS[g.id]}</p></div></div>`};
 case'resultaat':if(g.id==='kluis')return{a:`<div class="rij op"><span class="geld" style="font-size:140px">${eur(g.geld)}</span><div><span class="k">De Kluis</span><p>${esc(g.uitleg)}. ${g.geld<1000?`${eur(1000-g.geld)} gaat naar de snor.`:'De snor krijgt niks.'}</p></div></div>${vakken(g)}`};
  return{a:`<div class="rij"><div class="op"><span class="k">${SPELLEN[g.id]}</span><span class="geld">${eur(g.geld)}</span><p>${esc(g.uitleg)}</p><p style="color:#fff">${g.geld<1000?`${eur(1000-g.geld)} gaat naar de snor.`:'De snor krijgt niks.'}</p></div>${plaat(g.id,330)}</div>`};
 case'overleg':return{a:`<span class="k">Overleg</span><h2 class="op">Wie vertrouw<br>je niet?</h2>`,b:`<span class="klokje cijfer" style="font-size:150px"></span>`};
 case'test':return{a:`<span class="k">De test</span><h2 class="op">Wie is de snor?</h2><p>Zet iedereen op volgorde, van meest naar minst verdacht. Snel zijn helpt: bij gelijkspel telt de tijd.</p>`,b:k(`Klaar: ${v.klaar.length} van de ${v.spelers.filter(p=>!p.uit).length}`)};
 case'uitslag':{const x=v.uitslag.nu;return{a:'<div class="afdr"></div>',b:x?`<div class="uits" data-p="${x.p}"><span class="k">${x.klaar?'De rest gaat door':`${x.nr} van de ${v.uitslag.rij.length}`}</span><h2 style="font-size:${x.p.length>1?92:124}px">${x.p.map(i=>wie(v,i)).join(' en ')}</h2><strong class="${x.af===null?'':'op'}">${x.af===null?'':x.af?'GESCHOREN':'BLIJFT'}</strong></div>`:`<h2 class="op">${v.uitslag.aantal>1?'Twee spelers worden':'Eén speler wordt'}<br>geschoren</h2>`}}
 /* de onthulling: eerst de vraag, dan wordt het hele scherm de camera van de snor */
 case'finale':if(!v.onthuld)return{a:'<div class="afdr"></div>',b:`<div class="uits"><span class="k">Nog twee over</span><h2 class="op" style="font-size:150px">Wie is de snor?</h2><h3>${v.over.map(i=>wie(v,i)).join(' of ')}?</h3></div>`};
  {const s=v.spelers.find(p=>p.id===v.snor);return{a:`<div class="snorcam" style="--k:${s.kleur}">${mens(s.kleur,s.id-1).replace('</svg>',snor(100,124,64)+'</svg>').replaceAll(`l${s.id-1}`,'fin')}<video id="vSnor" autoplay playsinline muted hidden></video></div>`,
   b:`<div class="snorwie op"><h2>${esc(s.naam)} is de snor!</h2><p>${v.winnaars.map(i=>wie(v,i)).join(' en ')||'Niemand'} wint ${eur(v.pot)}. ${s.weg?'De snor was al weggelopen.':`De snor gaat ervandoor met ${eur(v.mis)}.`}</p></div>`}}
 case'spel':return SPIEGEL[g.id](v,g)}}
const vakken=g=>`<div class="vak ${g.inv.length>6?'v':''}">${g.inv.map((c,i)=>{const w=g.code&&g.code[i]!==c;return`<div class="${w?'f':''}">${letter(i)}<span>${Array.from({length:g.d},(_,j)=>`<i>${(g.code?g.code[i]:c)[j]??''}</i>`).join('')}</span>${g.code?`<small>${w?'getikt: '+(c||'niks'):'goed'}</small>`:''}</div>`}).join('')}</div>`;
const SPIEGEL={
kluis:(v,g)=>({a:`<h3>${wie(v,g.kraker)} is de kraker</h3><p>Stukjes bekeken: ${g.gezien} van de ${g.inv.length}</p>`,b:vakken(g)}),
doolhof:(v,g)=>({a:doolhof(g).replace('<svg ','<svg style="height:560px" '),b:`<p style="color:#fff">${g.druk?`Geroepen: <b>${KNOP[g.druk.k][0].toLowerCase()}</b>`:'Roep DRUK om te sturen'}. Geldzakken: ${g.buit} van 3.${g.klap?` In de val: ${g.klap} keer.`:''}</p>`}),
tekenen:(v,g)=>({a:`<div class="rij"><svg viewBox="0 0 1000 1000" id="stdoek" style="width:610px;height:610px;background:#02030f;border-radius:24px;box-shadow:inset 0 0 0 4px #3a45d8;flex:none"></svg><div style="max-width:560px"><span class="k">Tekening ${g.b+1} van ${g.aantal}</span>${g.sub==='toon'?`<h2 class="op" style="font-size:78px">${esc(g.woord)}</h2><h3>${g.goed} van de ${g.van} goed</h3>`:`<h3>${wie(v,g.tek)} tekent</h3><p>Raden jullie mee in de chat?</p><p style="color:#fff">Gekozen: ${g.geraden} van de ${g.van}</p>`}</div></div>`}),
toren:(v,g)=>({a:`<div class="st-t" style="position:absolute;inset:0"></div>`,b:`<div style="position:absolute;left:40px;top:34px;text-align:left;display:flex;flex-direction:column;gap:6px"><span class="k">Blik ${Math.min(g.i+1,g.aantal)} van ${g.aantal}</span><h3>${g.cur?wie(v,g.cur.p):'Klaar'}</h3><p>${g.straks?`Daarna: ${wie(v,g.straks)}`:''}</p></div><div style="position:absolute;right:40px;top:34px;text-align:right"><span class="k">Verdiend</span><h2 style="font-size:80px">${eur(g.winst)}</h2></div>${g.laatst?`<div class="op" data-n="${g.laatst.n}" style="position:absolute;right:40px;bottom:34px;text-align:right"><h3 style="color:${g.laatst.soort==='raak'?'#fff':'var(--o2)'}">${{raak:'Precies recht',scheef:'Scheef',mis:'Helemaal mis'}[g.laatst.soort]}</h3><p>${wie(v,g.laatst.p)}</p></div>`:''}`}),
schatting(v,g){if(g.sub==='toon')return{a:`<span class="k">Vraag ${g.q+1} van 3</span><h3>${esc(g.vr)}</h3><div class="balk"><span class="c" style="left:${(g.w-g.lo)/(g.hi-g.lo)*100}%">Goed: ${get(g.w,g.e)}</span>${g.gem===null?'':`<span class="a" style="left:${(g.gem-g.lo)/(g.hi-g.lo)*100}%">Jullie: ${get(g.gem,g.e)}</span>`}</div><h2 class="op">${{1:'Bijna perfect',.6:'Dichtbij',.3:'Matig',0:'Te ver weg'}[g.deel]}</h2><p style="color:#fff">${eur(1000/3*g.deel)} erbij</p>`};
  return{a:g.punt?`<div style="position:absolute;inset:0">${punten(g)}</div>`:`<span class="k">Vraag ${g.q+1} van 3</span><h2 style="font-size:78px">${esc(g.vr)}</h2>`,b:g.punt?'':`<p style="color:#fff">${g.binnen} antwoorden binnen</p>`}},
volgorde:(v,g)=>({a:`<span class="k">${g.van>1?`Kaart ${g.r+1} van ${g.van}. `:''}${wie(v,g.baas)} is de baas</span><h2 style="font-size:80px">${esc(g.th[0])}</h2><p style="display:flex;gap:60px;color:#fff"><span>1 = ${esc(g.th[1])}</span><span>100 = ${esc(g.th[2])}</span></p>`,b:`<div class="kaart" style="min-height:130px">${g.leg.map(p=>`<div style="--k:${v.spelers.find(s=>s.id===p).kleur}">${g.get?`<strong>${g.get[p]}</strong>`:''}${wie(v,p)}</div>`).join('')||'<p>Laag ligt links, hoog ligt rechts.</p>'}</div>${g.sub==='toon'?`<h3 class="op">${eur(1000/g.van*g.deel)} verdiend</h3>`:''}`}),
klok:(v,g)=>g.sub==='toon'?{a:`<span class="k">Ronde ${g.r+1} van 3, het doel was ${g.doel} seconden</span><h3>Dit waren de tijden</h3><div class="klk op">${g.lijst.map(t=>`<b class="${Math.abs(t/1000-g.doel)>2?'m':''}">${komma(t/1000)}</b>`).join('')}</div><p style="color:#fff">Van wie was welke? Gemiddeld ${komma(g.gem)} seconde ernaast.</p>`}
  :{a:`<span class="k">Ronde ${g.r+1} van 3</span><h3>Druk na precies</h3><h2 style="font-size:150px">${g.doel} seconden</h2>`,b:`<div class="blind cijfer" style="font-size:170px;height:190px"></div>`}
};
const KANT=['Alleen omhoog','Alleen naar rechts','Alleen omlaag','Alleen naar links','Alleen stoppen'];
/* geluidsmeter: speler.js luistert naar je microfoon en beweegt het balkje. Voorbij het streepje gaat jouw kant aan. */
const METER='<div class="meter" aria-hidden="true"><i id="mNiv"></i><u id="mGrens"></u></div><label class="gev" for="gev"><span>Gevoeligheid</span><input type="range" id="gev" min="0" max="100"></label>';
const KNOP=[['Omhoog','M50 18 84 62H62v24H38V62H16z',0],['Rechts','M50 18 84 62H62v24H38V62H16z',90],['Omlaag','M50 18 84 62H62v24H38V62H16z',180],['Links','M50 18 84 62H62v24H38V62H16z',270],['Rem','M22 22h56v56H22z',0]];

/* ---------- vlakken bijwerken: alleen wat echt verandert wordt opnieuw getekend ---------- */
function vul(root,delen,sleutel){if(root._s!==sleutel){root._s=sleutel;root.innerHTML='';root._d={}}
 for(const k in delen){let e=root._d[k];if(!e){e=root._d[k]={el:document.createElement('div'),h:null};e.el.className=delen['_'+k]||'';root.append(e.el)}if(k[0]==='_'){e.el.remove();continue}if(e.h!==delen[k]){e.h=delen[k];e.el.innerHTML=delen[k]}}}
const sleutel=v=>[v.seq,v.game?.sub==='toon'?'t':'',v.game?.b,v.game?.q,v.game?.r].join();
const man=(root,g)=>{const e=root.querySelector('.man');if(e)e.setAttribute('style',`transition:transform .52s linear;transform:translate(${g.pos%g.W*100+50}px,${(g.pos/g.W|0)*100+50}px)`)};

let V=null,off=0;const MIC='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path class="streep" d="M3 3l18 18" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>';const nu=()=>Date.now()+off;
/* ---------- studio tekenen ---------- */
/* zo groot dat de hele naam onder de camera past */
const naamMaat=(t,n)=>Math.max(15,Math.min(32,(opTel?n<7?325:n<8?240:190:Math.min(352,(1820-12*(n-1))/n))/(Math.max(4,t.length)*.64)));
let rijKlaar=null,opTel=false,rijKey='',oudFase='',oudSl='',oudTel='',oudLaatst=-1;
let roep={p:0,n:0,t:0};
function studio(){if(V.riep&&V.riep.n!==roep.n){roep={...V.riep,t:Date.now()};setTimeout(()=>V&&studio(),470)}else if(!V.riep)roep.n=0;const v=V,key=JSON.stringify(v.spelers.map(p=>[p.naam,p.kleur,p.test]));
 if(key!==rijKey){rijKey=key;$('#rij').className=v.spelers.length>7?'vol':'';$('#rij').innerHTML=v.spelers.map((p,i)=>`<div class="sp" id="sp${p.id}" style="--k:${p.kleur}"><div class="cam" data-cam="${p.id}">${mens(p.kleur,i)}<video autoplay playsinline ${opTel?'muted':''} hidden></video><p hidden></p></div><button type="button" class="mic" data-demp="${p.id}" hidden>${MIC}</button>${KROON}<em></em><u></u><b style="font-size:${naamMaat(p.naam,v.spelers.length)}px">${esc(p.naam)}</b></div>`).join('');rijKlaar?.()}
 const g=v.game,beurt=v.fase!=='spel'?null:g.id==='toren'?g.cur?.p:g.id==='tekenen'&&g.sub==='teken'?g.tek:g.id==='kluis'?g.kraker:g.id==='volgorde'?g.baas:null,opNu=un0=>un0&&!un0.klaar?un0.p[0]:null,aan=beurt??opNu(v.uitslag?.nu);
 v.spelers.forEach(p=>{const e=$('#sp'+p.id);if(!e)return;const u=v.uitslag?.rij.find(r=>r.p===p.id);e.className='sp'+(p.uit||u?.af?' uit':'')+(aan===p.id?' beurt':'')+(v.winnaars?.includes(p.id)?' wint':'')+(roep.p===p.id&&Date.now()-roep.t<450?' roept':'')+(['rol','test'].includes(v.fase)&&v.klaar.includes(p.id)||u?.af===false?' klaar':'');e.querySelector('em').textContent=p.weg?'WEG':'GESCHOREN';e.classList.toggle('stil',!!p.stil);const t=p.dicht?'Even verborgen':p.los?'Even weg…':p.camUit?'Camera uit':'',m=e.querySelector('.cam p');if(m.textContent!==t)m.textContent=t;m.hidden=!t;const k=e.querySelector('.mic');k.hidden=!!p.test||opTel&&!p.stil;k.ariaLabel=p.stil?p.naam+' weer laten praten':p.naam+' dempen'});
 const ph=`<b>${eur(v.pot)}</b><i class="klokje"></i><span>in de pot</span><span>${v.mis?`${eur(v.mis)} weg`:''}</span>`,pe=$('#pot');if(pe._h!==ph){pe._h=ph;pe.innerHTML=ph}
 const s=sleutel(v),d=spiegel(v),un=v.uitslag?.nu;
 vul($('#sch'),d,s);
 if(v.fase==='spel'){if(g.id==='doolhof')man($('#sch'),g);if(g.id==='tekenen')$('#stdoek').innerHTML=lijnen(g);if(g.id==='toren')tekenToren($('#sch .st-t'),v,g,84,30)}
 afdruk($('#sch .afdr'),v.fase==='finale'?{af:null}:un);
 /* geluid */
 if(oudFase&&v.fase!==oudFase){if(v.fase==='intro')snd('intro');if(v.fase==='resultaat')snd(g.geld>=500?'goed':'slecht');if(v.fase==='test')snd('dreun')}
 if(un&&un.p[0]+'/'+un.af!==oudTel){oudTel=un.p[0]+'/'+un.af;if(!un.klaar)snd(un.af===null?'span':un.af?'slecht':'blijft')}if(!v.uitslag)oudTel='';
 const fs=v.fase==='finale'?v.onthuld?'open':'dicht':'';if(fs!==oudSl){oudSl=fs;if(fs==='open'){snd('intro');snd('goed')}if(fs==='dicht')snd('bonk')}
 if(g?.id==='toren'&&v.fase==='spel'){if(g.laatst&&g.laatst.n!==oudLaatst)snd(g.laatst.soort==='raak'?'goed':'tik');oudLaatst=g.laatst?.n??-1}
 oudFase=v.fase}
/* de vingerafdruk uit het logo: blauw en kloppend zolang het spannend is, groen als iemand blijft, oranje als iemand weg moet */
const afdruk=(e,x)=>{if(e)e.className='afdr '+(!x?'':x.af===null?'span':x.af?'weg':'blijf')};
function tekenToren(el,v,g,h,bij){if(!el)return;const k=g.i+'|'+g.blok.length;if(el._k!==k){el._k=k;el.innerHTML=toren(v,g,h,bij).replace('<svg ','<svg style="width:100%;height:100%" ')}}

/* ---------- telefoon ---------- */
let P=null,speler=false,doe=()=>{},telId=1,U={},telSl='',wachtTekst='';
const RANG=()=>P.spelers.filter(p=>!p.uit&&p.id!==P.ik.id);
function telefoon(){const v=P,root=$('#scherm');if(!v?.ik){telSl='';vul(root,{a:`<img src="${LOGO}" alt="De Snor" style="width:210px;align-self:center"><h2 style="text-align:center">${esc(wachtTekst)}</h2><p style="text-align:center">Kijk je mee op Twitch? Zet daar het geluid uit, dan hoor je geen echo.</p>`,_a:'m'},'wacht');root.classList.remove('spel');return}
 const ik=v.ik,ikp=v.spelers.find(p=>p.id===ik.id),g=v.game,G=ik.g,sl=telId+'/'+sleutel(v);if(sl!==telSl){telSl=sl;U={l:[],k:0,vak:0,v:null}}
 const top=`<b>${esc(ikp.naam)}</b><span>${eur(v.pot)} <span class="klokje"></span></span>`,d={t:top,_t:'top'};root.style.setProperty('--k',ikp.kleur);root.classList.add('spel');
 const m=(h,c='m')=>{d.a=h;d._a=c};
 const geheim=()=>{d.g=`<button class="gh" data-hou><i>Houd vast voor je geheime info</i><span>${esc(G?.tip||'Jij bent de snor niet. Haal zoveel mogelijk geld binnen en let op wie er vreemd doet.')}</span></button>`;d._g=''};
 if(ik.uit&&v.fase!=='finale')m(`<h2>${ikp.weg?'Je bent uit het spel':'Je bent geschoren'}</h2><p>Bedankt voor het spelen! Je mag blijven luisteren of verder kijken op Twitch.</p>`);
 else switch(v.fase){
 case'rol':m(`<h2>Wie ben jij?</h2><button class="gh" data-hou style="min-height:300px;margin:0"><i>Houd ingedrukt om te kijken<br><br><small>Zorg dat niemand meekijkt</small></i><span style="text-align:center">${ik.snor?`<svg viewBox="0 0 100 34" width="190">${snor(50,17,96)}</svg><br><b style="font:900 30px/1.1 Montserrat">Jij bent de snor</b><br><br>Zorg dat er zo min mogelijk geld in de pot komt, en dat niemand het merkt.`:`<b style="font:900 30px/1.1 Montserrat">Jij bent de snor niet</b><br><br>Verdien zoveel mogelijk geld en zoek uit wie hem wel heeft.`}</span></button>`);d.b=`<button class="kn p" data-a='{"t":"gezien"}' ${v.klaar.includes(ik.id)?'disabled':''}>${v.klaar.includes(ik.id)?'Wachten op de rest':'Ik weet het'}</button>`;break;
 case'intro':m(`${plaat(g.id,170)}<h2>${SPELLEN[g.id]}</h2><p>${REGELS[g.id]}</p>`);if(g.id==='doolhof')d.b=`<div class="roep" id="roep"><div><small>Test je microfoon</small><b>Zeg DRUK</b><span>Dit vak moet oranje worden</span></div></div>${METER}`;break;
 case'resultaat':if(g.id==='kluis'){m(`<div class="cijfer" style="text-align:left;font-size:58px">${eur(g.geld)}</div><p>${esc(g.uitleg)}</p>${codelijst(g)}`,'');break}m(`<p>${SPELLEN[g.id]}</p><div class="cijfer" style="text-align:left">${eur(g.geld)}</div><p>${esc(g.uitleg)}</p>`);break;
 case'overleg':m(`<h2>Wie vertrouw je niet?</h2><p>Praat met elkaar. Zo meteen moet je iedereen op volgorde zetten.</p>`);break;
 case'test':if(ik.test)m(`<h2>Je test is binnen</h2><p>Klaar: ${v.klaar.length} van de ${v.spelers.filter(p=>!p.uit).length}. Daarna komt de uitslag.</p>`);else{m(`<h2>Tik van meest naar minst verdacht</h2><div class="${RANG().length>6?'twee':'een'}">${RANG().map(p=>{const i=U.l.indexOf(p.id);return`<button class="rang ${i>=0?'aan':''}" style="--k:${p.kleur}" data-r="${p.id}"><i>${i>=0?i+1:''}</i>${esc(p.naam)}</button>`}).join('')}</div>`,'');d.b=`<button class="kn p" data-test ${U.l.length<RANG().length?'disabled':''}>Inleveren</button>`}break;
 case'uitslag':{const x=v.uitslag.nu,r=v.uitslag.rij.find(x=>x.p===ik.id),jij=x?.p.includes(ik.id);m(!x?`<h2>${v.uitslag.aantal>1?'Twee spelers worden':'Eén speler wordt'} geschoren</h2>`:`<div class="uits" data-p="${x.p}"><div class="afdr ${x.af===null?'span':x.af?'weg':'blijf'}"></div><h2>${x.p.map(i=>wie(v,i)).join(' en ')}</h2><strong class="${x.af===null?'':'op'}">${x.af===null?'':x.af?'GESCHOREN':'BLIJFT'}</strong><p>${r.af===null?jij?'Spannend…':'Jouw uitslag komt er zo aan.':r.af?'Jij zat er het verst naast.':'Jij bent door.'}</p></div>`)}break;
 case'finale':m(v.onthuld?`${v.winnaars.includes(ik.id)?KROON:''}<h2>${v.snor===ik.id?'Jij was de snor!':`${wie(v,v.snor)} is de snor!`}</h2><p>${v.snor===ik.id?`Jij gaat ervandoor met ${eur(v.mis)}.`:v.winnaars.includes(ik.id)?`Jij wint ${eur(v.pot)}!`:'Had jij het goed?'}</p>`:`<div class="uits"><div class="afdr span"></div><h2>Wie is de snor?</h2><p>${v.over.map(i=>wie(v,i)).join(' of ')}?</p></div>`);break;
 case'spel':if(!G){m('<h2>Klaar</h2>');break}geheim();TEL[g.id](v,g,G,ik,m,d);break}
 vul(root,{t:d.t,_t:d._t,...(d.a!==undefined&&{a:d.a,_a:d._a}),...(d.b!==undefined&&{b:d.b,_b:''}),...(d.g&&{g:d.g,_g:'onder'})},sl);
 if(v.fase==='spel'&&G){if(g.id==='doolhof')man(root,g);if(g.id==='tekenen'){const e=root.querySelector('.doek');if(e)e.innerHTML=lijnen(g)}if(g.id==='toren')tekenToren(root.querySelector('.tt'),v,g,104,8)}}
const codelijst=g=>`<div class="drie krap">${g.inv.map((c,i)=>{const w=g.code&&g.code[i]!==c;return`<div class="cv ${w?'f':''}">${letter(i)}: <b>${g.code?g.code[i]:(c+'···').slice(0,g.d)}</b>${w?`<small>getikt: ${c||'niks'}</small>`:''}</div>`}).join('')}</div>`;
const TEL={
kluis(v,g,G,ik,m,d){m(`<p>Jij hebt vak <b style="color:#fff">${letter(G.vak)}</b></p>${G.code?`<div class="cijfer" style="letter-spacing:.08em;font-size:64px">${G.code}</div>`:G.geweest?`<h2>Wat was het ook alweer?</h2><p>Zeg hardop wat jouw stukje was.</p>`:`<button class="kn w" data-a='{"t":"kijk"}'>Bekijk mijn stukje, één keer</button>`}`,'');
 if(g.kraker!==ik.id){d.a+=`<p>${wie(v,g.kraker)} tikt de code in:</p>${codelijst(g)}`;return}
 if(!g.inv[U.vak]&&U.vak>=g.inv.length)U.vak=0;d.b=`<h2>Jij bent de kraker</h2><div class="drie krap">${g.inv.map((c,i)=>`<button class="kn ${U.vak===i?'w':''}" data-vak="${i}">${letter(i)}: ${(c+'···').slice(0,g.d)}</button>`).join('')}</div><div class="vier krap">${[1,2,3,4,5,6,7,8,9,0,'Wis','Klaar'].map(c=>`<button class="kn ${c==='Klaar'?'p':''}" style="background:${c==='Klaar'?'':'#11154f'}" data-c="${c}">${c}</button>`).join('')}</div>`},
doolhof(v,g,G,ik,m,d){m(doolhof(g).replace('<svg ','<svg width="100%" '),'');const pijl=k=>`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${KNOP[k][1]}" transform="rotate(${KNOP[k][2]} 50 50)" fill="currentColor"/></svg>`,k=G.knop[U.k]??G.knop[0];
 d.b=`${G.knop.length>1?`<p style="color:#fff">Jij hebt twee kanten. Tik welke je wilt gebruiken.</p><div class="twee">${G.knop.map((x,i)=>`<button class="kn ${x===k?'w':''}" data-k="${i}">${KNOP[x][0]}</button>`).join('')}</div>`:''}<div class="roep" id="roep" data-kant="${k}">${pijl(k)}<div><small>Jouw besturing</small><b>${KANT[k]}</b><span>Zeg <strong>DRUK</strong> om te activeren</span></div></div>${METER}`},
tekenen(v,g,G,ik,m,d){const doek='<svg class="doek" viewBox="0 0 1000 1000"></svg>';
 if(g.sub==='toon')return m(`<h2>Het was: ${esc(g.woord)}</h2>${doek}`,'');
 if(G.woord){m(`<h2>Teken: ${esc(G.woord)}</h2><svg class="doek" data-doek viewBox="0 0 1000 1000"></svg>`,'');d.b=`<div class="kl">${INKT.map((k,i)=>`<button style="--k:${k}" class="${U.k===i?'aan':''}" data-k="${i}" aria-label="Kleur ${i+1}"></button>`).join('')}</div><div class="twee"><button class="kn" data-a='{"t":"terug"}'>Lijn terug</button><button class="kn" data-a='{"t":"wis"}'>Alles wissen</button></div>`;d.g=d.g.replace('</span>',` Je mocht kiezen uit: ${esc(G.set.join(', '))}.</span>`).replace('Je mocht kiezen uit','De anderen kiezen uit')}
 else{m(`<h2>Wat tekent ${wie(v,g.tek)}?</h2>${doek}`,'');d.b=`<div class="twee">${G.set.map(w=>`<button class="kn ${G.raad===w?'w':''}" ${G.raad?'disabled':''} data-a='${esc(JSON.stringify({t:'raad',w}))}'>${esc(w)}</button>`).join('')}</div>`}},
toren(v,g,G,ik,m,d){const b=g.cur?.p===ik.id;m('<div class="tt" style="height:300px;border-radius:16px;overflow:hidden;background:#02030f"></div>','');d.b=`<button class="kn xl ${b?'p':''}" data-los ${b?'':'disabled'}>${b?'Laat los!':g.cur?`${wie(v,g.cur.p)} is aan de beurt`:'Klaar'}</button>`},
schatting(v,g,G,ik,m,d){if(g.sub==='toon')return m(`<h2>${esc(g.vr)}</h2><p>Goed was <b style="color:#fff">${get(g.w,g.e)}</b>, het team zat op <b style="color:#fff">${g.gem===null?'niks':get(g.gem,g.e)}</b>.</p>`);
 if(g.punt)return m(`<h2>Tel snel!</h2><div style="height:340px;background:#02030f;border-radius:16px">${punten(g)}</div>`,'');
 if(U.v===null)U.v=Math.round((g.lo+g.hi)/2);if(G.eigen!==null)return m(`<h2>${esc(g.vr)}</h2><p>Jouw antwoord is binnen.</p><div class="cijfer" style="font-size:52px">${get(G.eigen,g.e)}</div>`);
 m(`<h2>${esc(g.vr)}</h2><div><div class="cijfer" id="sv" style="font-size:52px">${get(Math.round((g.lo+g.hi)/2),g.e)}</div><p style="text-align:center">${esc(eh(g.e))||'&nbsp;'}</p></div><input type="range" id="sl" aria-label="Jouw schatting" min="${g.lo}" max="${g.hi}" step="1" value="${Math.round((g.lo+g.hi)/2)}"><div class="twee"><button class="kn" data-stap="-1">Min</button><button class="kn" data-stap="1">Plus</button></div>`);d.b=`<button class="kn p" data-schat>Dit is mijn antwoord</button>`},
volgorde(v,g,G,ik,m,d){const a=v.spelers.filter(p=>!p.uit);m(`<p>${esc(g.th[0])}<br>1 = ${esc(g.th[1])}<br>100 = ${esc(g.th[2])}</p><div class="cijfer">${G.getal}</div><p>Noem iets dat hierbij past. Geen getallen noemen!</p>`,'');
 if(g.sub==='toon'){d.a=`<p>${esc(g.th[0])}</p><h2>${eur(1000/g.van*g.deel)} verdiend</h2><div class="een">${g.leg.map(p=>`<div class="rang" style="--k:${v.spelers.find(s=>s.id===p).kleur}"><i>${g.get[p]}</i>${wie(v,p)}</div>`).join('')}</div>`;return}
 d.b=g.baas===ik.id?`<h2>Jij bent de baas</h2><p>Tik van laag naar hoog.</p><div class="twee">${a.map(p=>{const i=g.leg.indexOf(p.id);return`<button class="rang ${i>=0?'aan':''}" style="--k:${p.kleur}" data-leg="${p.id}"><i>${i>=0?i+1:''}</i>${esc(p.naam)}</button>`}).join('')}</div><button class="kn p" data-a='{"t":"klaar"}' ${g.leg.length<a.length?'disabled':''}>Zo ligt het goed</button>`:`<p style="color:#fff">${wie(v,g.baas)} legt de volgorde.</p>`},
klok(v,g,G,ik,m,d){if(g.sub==='toon')return m(`<h2>Dit waren de tijden</h2><p>Het doel was ${g.doel} seconden. Van wie was welke?</p><div class="klk">${g.lijst.map(t=>`<b class="${Math.abs(t/1000-g.doel)>2?'m':''}">${komma(t/1000)}</b>`).join('')}</div>`);m(`<h2 style="text-align:center">Druk na ${g.doel} seconden</h2><div class="blind cijfer" style="height:90px"></div><button class="rond" data-stop ${G.gedrukt?'disabled':''}>${G.gedrukt?'Gedrukt':'NU'}</button>`)}
};

/* ---------- elke beeldverversing: klokken en het schuivende blik ---------- */
function loop(){requestAnimationFrame(loop);const v=V||P;if(!v)return;const t=nu(),g=v.game;
 const rest=v.fase==='finale'&&!v.onthuld?v.toonOp-t:v.tot?v.tot-t:null,sec=rest===null?'':Math.max(0,Math.ceil(rest/1000));
 document.querySelectorAll('.klokje').forEach(e=>{const pot=e.closest('#pot'),h=sec===''||pot&&['overleg','finale'].includes(v.fase)?'':e.closest('.top')?`· ${sec}s`:pot?`${sec/60|0}:${String(sec%60).padStart(2,'0')}`:String(sec);if(e.textContent!==h){e.textContent=h;e.classList.toggle('bijna',sec!==''&&sec<=10)}});
 if(v.fase==='spel'&&rest!==null&&sec<=5&&sec>0&&sec!==tikS&&!['toren'].includes(g.id)&&g.sub!=='toon')snd('tik');tikS=sec;
 if(v.fase==='spel'&&g.id==='toren')document.querySelectorAll('.los').forEach(e=>{if(!g.cur){return}const x=torenX(g.cur,Math.max(t,g.cur.van));e.setAttribute('transform',`translate(${x} ${e.dataset.y})`);e.style.opacity=t<g.cur.van?.35:1});
 if(v.fase==='spel'&&g.id==='klok'&&g.sub==='loop')document.querySelectorAll('.blind').forEach(e=>{const w=t-g.start,h=w<0?String(Math.ceil(-w/1000)):w<2000?komma(w/1000):'?';if(e._h!==h){e._h=h;if(h==='?')e.innerHTML=`<svg viewBox="0 0 100 34" style="height:100%">${snor(50,17,96)}</svg>`;else e.textContent=h}})}
let tikS=0;

/* ---------- geluid, allemaal hier gemaakt ---------- */
let ac,uitG,vol=SNOR.volume;try{vol=JSON.parse(localStorage.getItem('snor.vol'))??vol}catch{}
const wakeAudio=()=>{try{if(!ac){ac=new AudioContext();uitG=ac.createGain();uitG.gain.value=vol/50;uitG.connect(ac.destination)}ac.resume()}catch{}};
function zetVolume(v){vol=v;try{localStorage.setItem('snor.vol',v)}catch{}if(uitG)uitG.gain.value=v/50}
function toon(f,t,d,ty='sine',vol=.18,naar){const o=ac.createOscillator(),a=ac.createGain(),s=ac.currentTime+t;o.type=ty;o.frequency.setValueAtTime(f,s);if(naar)o.frequency.exponentialRampToValueAtTime(naar,s+d);a.gain.setValueAtTime(0,s);a.gain.linearRampToValueAtTime(vol,s+.015);a.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(a).connect(uitG);o.start(s);o.stop(s+d+.05)}
function snd(n){if(!ac||!vol||opTel||speler)return;({intro(){toon(55,0,2.4,'sawtooth',.16);toon(58.3,0,2.4,'sawtooth',.13);toon(90,.3,.7,'sine',.4,38);toon(622,.9,1.6,'sine',.05);toon(659,1.1,1.5,'sine',.05)},dreun(){toon(80,0,1.2,'sine',.4,36);toon(311,0,.9,'triangle',.06)},goed(){toon(392,0,.18,'triangle');toon(523,.12,.18,'triangle');toon(784,.24,.4,'triangle')},slecht(){toon(233,0,.5,'sawtooth',.12);toon(220,.05,.9,'sawtooth',.12,110)},blijft(){toon(523,0,.22,'triangle',.16);toon(784,.13,.6,'triangle',.16)},bonk(){for(let t=0,d=.95;t<6.6;t+=d,d=Math.max(.42,d*.9)){toon(72,t,.22,'sine',.5,40);toon(60,t+.17,.24,'sine',.35,36)}toon(82,0,6.8,'sawtooth',.03,330)},span(){for(const t of[0,.62,1.18,1.68,2.12,2.5])if(t<(V?.spelers.filter(p=>!p.uit).length>7?1.9:2.8)){toon(72,t,.22,'sine',.5,40);toon(60,t+.17,.24,'sine',.35,36)}toon(110,0,2.4,'sawtooth',.03,220)},tik(){toon(900,0,.05,'square',.05)}})[n]?.()}

/* ---------- telefoon: aanraken ---------- */
const T=$('#scherm');
const hou=(e,aan)=>{const b=e.target.closest?.('[data-hou]');T.querySelectorAll('.zie').forEach(x=>x.classList.remove('zie'));if(b&&aan){b.classList.add('zie')}};
T.addEventListener('pointerdown',e=>{hou(e,true);const p=e.target.closest('[data-pd]');if(p)doe(JSON.parse(p.dataset.pd));
 if(e.target.closest('[data-los]:not(:disabled)')&&P.game.cur)doe({t:'los',x:torenX(P.game.cur,Math.max(nu(),P.game.cur.van))});
 if(e.target.closest('[data-stop]:not(:disabled)')&&nu()>=P.game.start)doe({t:'stop',ms:nu()-P.game.start});
 const k=e.target.closest('[data-doek]');if(k){e.preventDefault();k.setPointerCapture?.(e.pointerId);U.pen=[];U.eerst=true;U.id=e.pointerId;punt(e,k)}});
addEventListener('pointerup',e=>{hou(e,false);if(U.pen){flush();U.pen=null}});addEventListener('pointercancel',e=>{hou(e,false);U.pen=null});T.addEventListener('contextmenu',e=>e.preventDefault());
T.addEventListener('pointermove',e=>{if(U.pen&&e.pointerId===U.id){const k=T.querySelector('[data-doek]');if(k)punt(e,k)}});
/* toetsenbord: spatie en enter werken ook */
T.addEventListener('keydown',e=>{if(![' ','Enter'].includes(e.key)||e.repeat)return;const b=e.target;if(b.matches('[data-hou]'))b.classList.add('zie');else if(b.matches('[data-pd],[data-los],[data-stop]'))b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))});T.addEventListener('keyup',e=>hou(e,false));
function punt(e,k){const r=k.getBoundingClientRect();U.pen.push((e.clientX-r.left)/r.width*1000,(e.clientY-r.top)/r.height*1000);if(U.eerst||Date.now()-(U.w||0)>70)flush()}
function flush(){if(!U.pen?.length)return;const p=U.pen;doe({t:'lijn',k:U.k,v:!U.eerst,p:U.eerst&&p.length===2?[...p,p[0]+1,p[1]+1]:p});U.eerst=false;U.w=Date.now();U.pen=[]}
T.addEventListener('input',e=>{if(e.target.id==='sl'){U.v=+e.target.value;$('#sv').textContent=get(U.v,P.game.e)}});
T.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset,g=P.game;
 if(d.a)return doe(JSON.parse(d.a));
 if(d.r){const i=+d.r,k=U.l.indexOf(i);k<0?U.l.push(i):U.l.splice(k,1);const r=RANG();if(U.l.length===r.length-1&&k<0)U.l.push(r.find(p=>!U.l.includes(p.id)).id);return telefoon()}
 if('test'in d)return doe({t:'test',l:U.l});
 if(d.k){U.k=+d.k;return telefoon()}
 if(d.vak){U.vak=+d.vak;return telefoon()}
 if(d.c){const c=g.inv[U.vak];if(d.c==='Klaar')return doe({t:'klaar'});const n=d.c==='Wis'?c.slice(0,-1):c.length>=g.d?d.c:c+d.c;const i=U.vak;if(n.length===g.d&&d.c!=='Wis'){const v=g.inv.findIndex((x,j)=>j!==i&&x.length<g.d);if(v>=0)U.vak=v}return doe({t:'vak',i,v:n})}
 if(d.stap){const s=T.querySelector('#sl'),st=Math.max(1,Math.round((g.hi-g.lo)/200));s.value=+s.value+st*d.stap;U.v=+s.value;$('#sv').textContent=get(U.v,g.e);return}
 if('schat'in d)return doe({t:'schat',v:U.v});
 if(d.leg){const i=+d.leg,l=[...g.leg],k=l.indexOf(i);k<0?l.push(i):l.splice(k,1);return doe({t:'leg',l})}});

requestAnimationFrame(loop);

/* ---------- gedeeld door host, speler en telefoonversie ---------- */
const schaal=()=>{const b=$('#box');if(b.clientWidth)$('#st').style.transform=`scale(${b.clientWidth/$('#st').offsetWidth})`},ro=new ResizeObserver(schaal);ro.observe($('#box'));
$('#hostcam').insertAdjacentHTML('afterbegin',mens('#ff6a00',1).replaceAll('l1"','lh"').replaceAll('#l1)','#lh)'));
/* camera van de snor zo groot mogelijk, maar nooit zo ver ingezoomd dat het hoofd eraf valt */
function filmSnor(s){const e=$('#vSnor');if(!e)return;film(e,s);const p=()=>{if(e.videoWidth)e.style.width=Math.min(100,e.videoWidth/e.videoHeight*1.38*702/$('#sch').offsetWidth*100)+'%'};e.onresize=e.onloadedmetadata=p;p()}
function film(v,s){if(v.srcObject!==s)v.srcObject=s||null;v.hidden=!s;if(s&&v.paused)v.play().catch(()=>{})}
let mt;const meld=t=>{$('.melding')?.remove();clearTimeout(mt);const d=document.createElement('div');d.className='melding';d.setAttribute('role','status');d.textContent=t;document.body.append(d);mt=setTimeout(()=>d.remove(),6000)};
async function openCam(cam,mic){
 const s=await navigator.mediaDevices.getUserMedia({
  video:{width:{ideal:960},height:{ideal:matchMedia('(pointer:coarse)').matches?720:540},frameRate:{ideal:30,max:30},...(cam?{deviceId:{exact:cam}}:{facingMode:'user'})},
  audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,...(mic?{deviceId:{exact:mic}}:{})}});
 if(!s.getVideoTracks().length||!s.getAudioTracks().length){s.getTracks().forEach(t=>t.stop());throw new DOMException('','NotFoundError')}return s}
const camFout=e=>({NotAllowedError:'Je browser blokkeert je camera of microfoon. Klik op het slotje of camera-icoon naast de link, zet camera én microfoon op toestaan en probeer het opnieuw.',NotFoundError:'Ik vind geen camera of microfoon. Sluit ze aan en probeer het opnieuw.',NotReadableError:'Je camera is al in gebruik door een ander programma. Sluit dat programma en probeer het opnieuw.',OverconstrainedError:'Deze camera of microfoon is er niet meer. Kies een andere.'}[e?.name]||'Je camera en microfoon konden niet worden gestart. Open de link in Chrome, Safari of Edge en probeer het opnieuw.');
/* beeld klein houden, zodat ook tien camera's soepel lopen. [kbps, hoogte] */
function begrens(pc,[kbps,h]){for(const t of pc.getTransceivers()){const s=t.sender,video=t.receiver.track.kind==='video';if(!s.track)continue;const p=s.getParameters();if(!p.encodings?.length)continue;const e=p.encodings[0];e.maxBitrate=(video?kbps:32)*1000;
 if(video){e.maxFramerate=24;const m=s.track.getSettings(),y=Math.min(m.width||m.height,m.height);if(y>h)e.scaleResolutionDownBy=y/h;else delete e.scaleResolutionDownBy}s.setParameters(p).catch(x=>console.warn('Begrens:',x))}}
