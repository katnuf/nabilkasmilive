# Tekent de losse plaatjes voor de telefoon (boten, papegaaien, bovenaanzichten) uit de 3D-modellen: python3 scripts/piratenruzie/sprites.py
from opname import *; import base64,io; from PIL import Image
uit=UIT+'/los'; os.makedirs(uit,exist_ok=True); base=server(8140)
JS=r"""async()=>{
 const M=await import(BASE+'basis/wereld.js?v=44'), T=await import(BASE+'basis/three.js?v=44'), D=await import(BASE+'r3/js/dingen.js?v=44'), PC=await import(BASE+'r3/js/parcours.js?v=44'), TP=await import(BASE+'r1/js/telepathie.js?v=44');
 const w=SP.w, r=w.r, uit={}, sc=new T.Scene(), zon=new T.DirectionalLight('#fff2d6',2.6), hem=new T.HemisphereLight('#d5ecff','#e8b98a',1.9); sc.environment=w.scene.environment; sc.add(zon,hem);
 const klik=(naam,b,h,cam,s=sc)=>{ r.setPixelRatio(1); r.setSize(b,h,false); r.setClearColor('#000',0); r.setClearAlpha(0); r.setViewport(0,0,b,h); r.render(s,cam); uit[naam]=r.domElement.toDataURL('image/png'); };
 const orto=(l,re,o,bo)=>{ const c=new (new T.DirectionalLight().shadow.camera.constructor)(l,re,o,bo,-60,120); return c; };
 for(let q=0;q<30;q++) SP.tik(1/30); SP.nieuw(false); for(let q=0;q<5;q++) SP.tik(1/60); SP.S.pauze=1;
 /* boten van opzij, zeven keer: heel tot gezonken */
 const info={}; zon.position.set(-5,9,12);
 for(const [i,b] of SP.boten.entries()){ const g=b.g, ouder=g.parent; b.x=0; b.z=0; b.laad(false); b.toonNoten(0);
  for(let n=0;n<=6;n++){ b.heel(); b.toonNoten(0); b.x=0; b.zetStuk(n,6); b.rollen(0); b.man.forEach((m,j)=>m.doe(n>=6?'schrik':j?'trek':'richt')); b.hoek=50; b.trek=0; for(let q=0;q<50;q++){ M.tijd.nu+=1/60; b.update(1/60); } const hel=b.g.rotation.z, y=b.g.position.y; g.position.set(0,-n*.06,0); g.rotation.set(0,0,i? .012*n:-.012*n); if(b.elas)b.elas.forEach(e=>e.visible=false); if(b.zak)b.zak.visible=false; b.lading.visible=false; sc.add(g); g.updateMatrixWorld(true);
   const c=orto(-5.6,5.6,9.4,-1.4); c.position.set(0,0,20); c.position.y=0; c.lookAt(0,0,0); c.position.set(0,1.6,20); c.lookAt(0,0,0); c.updateMatrixWorld(); klik('boot'+i+n,560,540,c); if(!n){ const k=b.kanonPos(), m=k.clone().project(c); info['kanon'+i]=[k.x,k.y,k.z,m.x,m.y]; const wl=new T.Vector3(0,0,1.2).project(c); info['water'+i]=wl.y; } sc.remove(g); ouder.add(g); }
 }
 /* eiland met kist */
 { const g=new T.Group(); M.deel('eilandS',g).rotation.y=.3; const p=M.deel('palmS',g); p.position.set(-.5,.5,0); const k=new T.Group(); M.deel('kist_onder',k); const dk=M.deel('kist_deksel',k); k.position.set(.45,.72,1.7); k.rotation.y=-.25; g.add(k); sc.add(g); const c=orto(-3.6,3.6,6.4,-.8); c.position.set(0,1.6,20); c.lookAt(0,0,0); c.updateMatrixWorld(); klik('eiland',360,360,c); dk.rotation.x=-1.35; klik('eilandopen',360,360,c); sc.remove(g); }
 /* meeuw van opzij */
 for(const [n,v] of [['a',.55],['b',-.45]]){ const g=new T.Group(); M.deel('meeuw_lijf',g); const L=M.deel('meeuw_vL',g), R=M.deel('meeuw_vR',g); L.rotation.x=-v; R.rotation.x=v; g.rotation.y=.35; sc.add(g); const c=orto(-1.6,1.6,1.4,-1.0); c.position.set(0,3,20); c.lookAt(0,0,0); c.updateMatrixWorld(); klik('meeuw'+n,200,150,c); sc.remove(g); }
 /* papegaaien */
 zon.position.set(4,5,8); for(let i=0;i<4;i++) for(const wat of ['rust','kraai']){ const p=new TP.Papegaai(i); p.g.visible=true; p.g.rotation.y=-Math.PI/2+(i%2?-.3:.3); p.kijk=0; p.doe(wat,9); for(let q=0;q<(wat==='kraai'?14:20);q++){ M.tijd.nu+=1/60; p.update(1/60); } sc.add(p.g); const c=new T.PerspectiveCamera(20,.8,.1,50); c.position.set(0,1.35,6.6); c.lookAt(0,1.02,0); klik('pap'+i+(wat==='kraai'?'b':'a'),320,400,c); sc.remove(p.g); }
 /* bovenaanzicht voor Ooglapjes: iets schuin, dan zie je de vormen beter */
 zon.position.set(-6,14,6); const boven=(s,h=s)=>{ const c=orto(-s,s,h,-h); c.up.set(0,0,-1); c.position.set(0,40,0); c.lookAt(0,0,0); c.updateMatrixWorld(); return c; };
 for(const [i,b] of SP.boten.entries()){ const g=b.g, ouder=g.parent, m=b.in.scale.x; b.heel(); b.toonNoten(0); b.rollen(0); b.man.forEach(q=>q.doe('rust')); for(let q=0;q<40;q++){ M.tijd.nu+=1/60; b.update(1/60); } b.lading.visible=false; g.position.set(0,0,0); g.rotation.set(0,i?Math.PI:0,0); sc.add(g); klik('boven'+i,480,240,boven(5.2,2.6)); sc.remove(g); ouder.add(g); }
 const [P]=PC.tweeParcoursen(60,'moeilijk',5), ba=new D.Baan(w,P), pak=s=>ba.dingen.find(m=>m.d&&m.d.soort===s); w.scene.remove(ba.g);
 { const seen=new Set(); let n=0; for(const m of ba.dingen){ if(m.d.soort!=='rots'||n>2) continue; const k=m.d.nr%3; if(seen.has(k)) continue; seen.add(k); const R=m.d.r; m.position.set(0,0,0); sc.add(m); klik('rots'+k,200,200,boven(R*1.35)); sc.remove(m); n++; } }
 { const m=pak('ton'); m.position.set(0,0,0); sc.add(m); klik('ton',110,110,boven(1.25)); sc.remove(m); }
 { const m=pak('eiland'); if(m){ const R=m.d.r; m.position.set(0,0,0); sc.add(m); klik('eilandboven',260,260,boven(R*1.5)); sc.remove(m); } }
 for(const s of ['A','B']){ const g=M.deel('eiland'+s,sc,false); g.position.set(0,0,0); g.rotation.set(0,0,0); const R=s==='A'?4.9:4.1; klik('land'+s,300,300,boven(R*1.45)); sc.remove(g); }
 { const s=ba.schat; s.position.set(0,0,0); s.rotation.y=0; sc.add(s); klik('schatboven',300,300,boven(6)); sc.remove(s); }
 r.setClearAlpha(1); return {uit,info};
}"""
with sync_playwright() as p:
    o=Op(p,b=640,h=640,dpr=1); o.open(base+'r1/index.html#test'); d=o.p.evaluate(JS.replace('BASE',f"'{base}'")); print(d['info'],o.fout[:5])
    for n,u in d['uit'].items(): Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA').save(f'{uit}/{n}.webp',quality=84,method=6,alpha_quality=88)
    o.b.close()
