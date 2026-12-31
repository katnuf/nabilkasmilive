import { maakSpel, MATEN } from '../../games/truthorbluf/regels.js';
let lek=0, houdWin=0, tot=0, kwin=0, duels={};
for (const n of MATEN) for (let g=0; g<3000; g++) {
  let t=1e6; const sp=maakSpel({nu:()=>t}); if(!sp.begin(Array.from({length:n},(_,i)=>({id:i,naam:'S'+i})))) throw 'begin'; let k=0, stappen=0;
  while (sp.S.fase!=='winnaar') { if(++stappen>2000) throw 'vast in '+sp.S.fase;
    const b=sp.beeld(); if (['duel','finale','kijk','praat','haast','gekozen'].includes(b.fase) && ('geld' in b || 'win' in b || b.rondes[b.r][b.d].win!==null)) lek++;
    if (b.fase==='praat') { for (let i=0;i<n;i++) { const q=sp.geheim(i); if ((q!==null)!==(i===b.kijker)) throw 'geheim'; } sp.doe(b.kijker,{t:'kies',ruil:true}); if(sp.S.fase!=='praat') throw 'kijker koos'; sp.doe(b.kiezer,{t:'kies',ruil:true}); if(sp.S.fase!=='praat') throw 'te vroeg'; t+=11000; if (Math.random()<.8) { const r=Math.random()<.5; const geld=sp.S.geld; sp.doe(b.kiezer,{t:'kies',ruil:r}); const w=sp.S.rondes[b.r][b.d].win; if (w!==(r?(geld===b.a?b.b:b.a):geld)) throw 'winst'; } }
    if (b.fase==='open') { k++; tot++; if (b.win===b.kijker) kwin++; }
    if (sp.S.tot===null) throw 'geen tijd '+sp.S.fase; t=Math.max(t,sp.S.tot); sp.tik(); }
  if (k!==n-1) throw 'aantal duels '+k; if (sp.S.spelers.filter(p=>p.uit===null).length!==1) throw 'overblijvers'; if (sp.beeld().wereld!=='kluis') throw 'wereld'; duels[n]=k;
  let s=0; }
console.log('ok', duels, 'lek', lek, 'bluffer wint', (kwin/tot*100).toFixed(1)+'%');
