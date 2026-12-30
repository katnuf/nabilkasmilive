// De kant van Nabil: wie zit waar, welke ronde speelt er, de kokosnoten, en alle camera's en microfoons.
// Elke ronde draait in een iframe (map r1 t/m r5). Dit bestand geeft namen, stand, camera's en telefoons door (window.PIRATENRUZIE),
// en haalt per speler op wat hij op zijn telefoon mag zien (RONDE.scherm in die ronde). Alles loopt via Nabil: spelers krijgen nooit elkaars IP-adres.
import { hostvenster } from './basis/hostvenster.js?v=39';
import { $, $$, maak, klem, kast, TEAM, RONDES, openCam, camFout, begrens, speel } from './gedeeld.js?v=39';

const C = PIRAAT, HOST = 'nabilkasmilive', TESTNAAM = ['Kapitein Krul', 'Rooie Rik', 'Gele Gijs', 'Bolle Bram'];
export default async function (spel) {
  const DEMO = !spel, sid = spel?.sid || 'demo', ss = kast(sessionStorage), ls = kast(localStorage), SK = 'piraat.potje.' + sid;
  const id = i => document.getElementById(i), zegOp = (e, t) => { if (e.textContent !== t) e.textContent = t; }, zie = (e, a) => { if (e.hidden === !!a) e.hidden = !a; };

  /* ---------- de stand van het potje ---------- */
  const nieuwPotje = () => ({ id: Date.now(), ronde: 0, uit: {}, extra: [0, 0], win: null });
  const G = { stoel: [null, null, null, null], ...nieuwPotje(), ...ss.get(SK) };      // stoel 0 en 1 = Krulsnorren, 2 en 3 = Borstelsnorren
  let bezig = null, klaar = false, ikStil = false, laadt = 0;      // bezig = de ronde die nu in het iframe staat
  const bewaar = () => ss.set(SK, G), punten = t => Math.max(0, Object.values(G.uit).reduce((s, u) => s + (u.punten?.[t] || 0), 0) + G.extra[t]), stand = () => [punten(0), punten(1)];
  const naam = i => G.stoel[i]?.naam || `Speler ${i + 1}`, volgende = () => RONDES.find(r => !G.uit[r.nr]) || null;
  /* de rondes lezen dit object: het blijft hetzelfde object, dus een speler die later verbindt telt meteen mee */
  const POT = window.PIRATENRUZIE = { namen: [], stand: [0, 0], host: HOST, telefoon: [false, false, false, false], ronde: 0 };
  function werkPot() { POT.namen = [0, 1, 2, 3].map(naam); POT.stand = stand(); POT.telefoon = G.stoel.map(p => !!p && !!lijn(p)?.open); }

  /* ---------- verbinding: R[uid] = { conn, call, stream, ... } ---------- */
  const R = {}, conns = new Set(); let peer = null, spelers = [], zetten = [], wacht = [], stream = null, wissel = null;
  const lijn = p => p.test ? test[p.uid] : R[p.uid]?.conn, zend = (c, m) => { if (c?.open) c.send(m); };
  const stoelVan = uid => G.stoel.findIndex(p => p?.uid === uid);

  /* ---------- geluid mengen ---------- */
  let ac = null, micB = null, micAan = [true, true, true, true];
  const wek = () => { try { ac ||= new AudioContext(); ac.resume(); } catch { } };
  const hoorbaar = i => { const p = G.stoel[i]; return !!p && !p.stil && !p.dicht && micAan[i] !== false; };
  const bron = s => { const t = s?.getAudioTracks()[0]; return t && ac ? ac.createMediaStreamSource(new MediaStream([t])) : null; };
  function mengen() { // iedere speler hoort Nabil en de anderen die nu mogen praten
    if (ac) {
      for (const r of Object.values(R)) { if (r.van !== r.stream) { r.bron?.disconnect(); r.bron = bron(r.stream); r.van = r.stream; } else r.bron?.disconnect(); } micB?.disconnect();
      G.stoel.forEach(p => { const r = p && R[p.uid]; if (!r?.uitg) return; if (!ikStil) micB?.connect(r.uitg); G.stoel.forEach((q, j) => { const b = q && q !== p && R[q.uid]?.bron; if (b && hoorbaar(j)) b.connect(r.uitg); }); });
    }
    cams();
  }

  /* ---------- het bord: vijf camera's onderin, kokosnoten boven, de route ertussen ---------- */
  const vakken = {}; for (const w of [0, 1, 'host', 2, 3]) { const e = maak('div', 'vak ' + (w === 'host' ? 'thost' : 't' + (w >> 1))), v = maak('video'), n = maak('b'), s = maak('i'); v.autoplay = v.playsInline = true; v.muted = w === 'host'; if (w === 'host') { const m = maak('img', 'nabil'); m.src = 'basis/tag-nabil.webp'; m.alt = 'Nabil'; e.append(gezicht(), v, m); } else { const m = maak('img'); m.src = `beeld/p${w}.webp`; m.alt = ''; e.append(m, v, n, s); } id('bank').append(e); vakken[w] = { e, v, n, s }; }
  function gezicht() { const m = maak('img'); m.alt = ''; m.src = 'beeld/nabil.webp'; return m; }
  for (const r of RONDES) { const l = maak('li'); l.append(maak('b', '', String(r.nr)), maak('span', '', r.naam)); id('route').append(l); id('rKies').append(new Option(`${r.nr}. ${r.naam}`, r.nr)); } id('rKies').prepend(new Option('Kies een ronde', '')); id('rKies').value = '';
  const levend = i => { const p = G.stoel[i]; return p && !p.dicht && !p.camUit ? R[p.uid]?.stream || null : null; };
  const alleenBeeld = new WeakMap(), beeldVan = s => { if (!s?.getVideoTracks().length) return null; let b = alleenBeeld.get(s); if (!b || b.getVideoTracks()[0] !== s.getVideoTracks()[0]) { b = new MediaStream(s.getVideoTracks()); alleenBeeld.set(s, b); } return b; };
  /* de camera's: op het bord (daar komt ook het geluid van de stream vandaan) en in de ronde */
  function cams() {
    speel(vakken.host.v, beeldVan(stream)); vakken.host.e.classList.toggle('beeld', !!beeldVan(stream));
    for (let i = 0; i < 4; i++) { const s = levend(i), k = vakken[i]; speel(k.v, s); k.v.muted = !hoorbaar(i); k.e.classList.toggle('beeld', !!s?.getVideoTracks().length); }
    const w = venster(); if (w?.RONDE) for (const q of ['host', 0, 1, 2, 3]) { const s = beeldVan(q === 'host' ? stream : levend(q)), oud = gegeven[q]; if (oud === s) continue; gegeven[q] = s; w.dispatchEvent(new w.CustomEvent('piratenruzie:camera', { detail: { wie: q, stroom: s } })); }
  }
  let gegeven = {};
  function toonBord() {
    const s = stand(), v = volgende(), n = G.stoel.filter(Boolean).length, l = Object.values(G.uit).at(-1), [klein, groot, sub] = id('nu').children;
    [0, 1].forEach(t => { const e = $('#bord .noten.t' + t), b = $('b', e); if (b.textContent !== String(s[t])) { b.textContent = s[t]; e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); } });
    $$('#route li').forEach((e, i) => { const u = G.uit[i + 1]; e.className = u ? (u.winnaar === null ? 'gelijk' : 't' + u.winnaar) : v?.nr === i + 1 ? 'nu' : ''; });
    if (bezig && laadt) { zegOp(klein, 'De boten varen uit…'); zegOp(groot, bezig.naam); zegOp(sub, bezig.wat); }
    else if (G.win !== null) { zegOp(klein, 'Einde van de ruzie'); zegOp(groot, `${TEAM[G.win]} winnen!`); zegOp(sub, `${naam(G.win * 2)} en ${naam(G.win * 2 + 1)}`); }
    else if (!Object.keys(G.uit).length) { zegOp(klein, n < 4 ? 'We zoeken piraten' : 'De bemanning is compleet'); zegOp(groot, n < 4 ? `Nog ${4 - n} ${n === 3 ? 'plek' : 'plekken'} vrij` : 'Alle hens aan dek!'); zegOp(sub, 'Twee teams, vijf rondes en een zeeslag met kokosnoten'); }
    else { zegOp(klein, v?.nr === 6 ? 'Tijd voor de finale' : `Hierna: ronde ${v?.nr}`); zegOp(groot, v?.naam || ''); zegOp(sub, v?.wat || ''); }
    id('nu').className = G.win !== null ? 't' + G.win : ''; document.body.classList.toggle('gewonnen', G.win !== null);
    for (let i = 0; i < 4; i++) { const p = G.stoel[i], k = vakken[i]; zegOp(k.n, p?.naam || 'Vrije plek'); k.e.classList.toggle('leeg', !p); zegOp(k.s, !p ? '' : p.dicht ? 'Even verborgen' : p.test ? '' : !R[p.uid]?.conn ? 'Even weg…' : p.camUit ? 'Camera uit' : ''); }
  }

  /* ---------- een ronde laden, spelen en afsluiten ---------- */
  const venster = () => { try { return $('#ronde iframe')?.contentWindow || null; } catch { return null; } };
  hostvenster.metKind(() => venster()?.PIRATENKIND || null);
  function laad(nr) {
    const r = RONDES[nr - 1]; if (!r) return; bezig = r; klaar = false; G.ronde = nr; gegeven = {}; micAan = [true, true, true, true]; werkPot(); POT.ronde = nr; if (nr === 6) G.win = null; bewaar();
    const f = maak('iframe'); f.title = r.naam; f.allow = 'autoplay; fullscreen'; f.src = `${r.map}/index.html?v=39`; id('ronde').replaceChildren(f); id('ronde').className = 'laadt'; laadt = Date.now(); document.body.classList.remove('start'); wek();
    f.addEventListener('load', () => { const w = f.contentWindow; w.addEventListener('piratenruzie:einde', e => einde(e.detail)); w.addEventListener('piratenruzie:mic', e => { micAan = [0, 1, 2, 3].map(i => e.detail.aan[i] !== false); mengen(); }); });
    const wachtOp = () => { if (!f.isConnected) return; const w = f.contentWindow; if (!w?.RONDE || !w.document.body || w.document.body.classList.contains('laadt')) { if (Date.now() - laadt > 25000 && !f._traag) { f._traag = 1; zeg('Deze ronde laadt niet. Klik op Terug naar de tussenstand en probeer het nog eens. Helpt dat niet: ververs het spelscherm, en gebruik Chrome op een computer met hardwareversnelling aan.', 60000); } return setTimeout(wachtOp, 120); } laadt = 0; id('ronde').className = 'aan'; f.focus(); cams(); teken(); }; wachtOp(); teken();
  }
  function einde(u) { // de ronde is klaar. Speelt Nabil hem nog een keer, dan telt de laatste uitslag
    if (!bezig || u.ronde !== bezig.nr) return; klaar = true; if (u.ronde === 6) G.win = u.winnaar; G.uit = { ...G.uit, [u.ronde]: { winnaar: u.winnaar, punten: [...u.punten], score: [...u.score] } }; bewaar(); teken();
  }
  function naarBord() { bezig = null; klaar = false; laadt = 0; micAan = [true, true, true, true]; const f = $('#ronde iframe'); if (f) f.src = 'about:blank'; id('ronde').replaceChildren(); id('ronde').className = ''; document.body.classList.add('start'); POT.ronde = 0; werkPot(); mengen(); teken(); }

  /* ---------- het hostvenster ---------- */
  let zegT; const zeg = (t, duur = 9000) => { zegOp(id('rZeg'), t); zie(id('rZeg'), !!t); clearTimeout(zegT); if (t) zegT = setTimeout(() => zeg(''), duur); };
  const stoelen = [0, 1, 2, 3].map(i => { // vaste rijen, zodat de knoppen in het hostvenster blijven staan
    const e = maak('div', 't' + (i >> 1)), p = maak('h3'), n = maak('span'), s = maak('small'), r = maak('div'), k = (t, f) => { const b = maak('button', '', t); b.type = 'button'; b.onclick = () => { if (G.stoel[i]) f(G.stoel[i], i); }; r.append(b); return b; }; p.append(n, s);
    const q = { e, n, s, wissel: k('Ander team', () => ruil(i)), stil: k('Dempen', p => { p.stil = !p.stil; mengen(); teken(); }), dicht: k('Camera uit', p => { p.dicht = !p.dicht; mengen(); teken(); }), test: k('Speel zelf mee', p => { const w = window.open(`${location.pathname}${location.search}#test-${i}`, 'piratentest' + i, `popup,width=420,height=820,left=${40 + i * 60}`); if (!w) zeg('Je browser hield het venster tegen. Sta pop-ups toe voor deze site.'); }), weg: k('Eruit', () => eruit(i)) };
    e.append(p, r); id('rStoelen').append(e); return q;
  });
  const rijen = Array.from({ length: 12 }, () => { const e = maak('div'), n = maak('p'), r = maak('div'), b = [0, 1].map(t => { const k = maak('button', '', t ? 'Borstelsnorren' : 'Krulsnorren'); k.type = 'button'; k.onclick = () => e._uid && zitten(e._uid, t); r.append(k); return k; }); e.append(n, r); e.hidden = true; id('rWacht').append(e); return { e, n, b }; });
  function teken() {
    werkPot(); toonBord(); const v = volgende(), n = G.stoel.filter(Boolean).length, [a, b, c] = id('rNu').children, knop = id('rVolgende');
    if (bezig) { zegOp(a, bezig.nr === 6 ? 'Laatste ronde' : `Ronde ${bezig.nr}`); zegOp(b, bezig.naam); zegOp(c, laadt ? 'Wordt geladen…' : klaar ? 'Klaar. De kokosnoten zijn geteld.' : ''); zie(knop, klaar); zegOp(knop, bezig.nr === 6 ? 'Naar het slot' : 'Naar de tussenstand'); }
    else { zegOp(a, G.win !== null ? 'Afgelopen' : v ? (v.nr === 6 ? 'Hierna' : `Hierna: ronde ${v.nr}`) : ''); zegOp(b, G.win !== null ? `${TEAM[G.win]} winnen` : v?.naam || ''); zegOp(c, G.win !== null ? '' : n < 4 ? `Er zijn ${n} van de 4 plekken bezet. Lege plekken kun je zelf spelen.` : 'Iedereen zit.'); zie(knop, true); zegOp(knop, G.win !== null ? 'Nieuw potje' : v?.nr === 6 ? 'Start de finale' : `Start ${v?.naam}`); }
    knop.className = 'groot'; $('#regie [data-host-hoofd]').toggleAttribute('data-host-eerst', klaar); zie(id('rTerug'), !!bezig && !klaar); zie(id('rOver'), !bezig && G.win === null && !!v && v.nr < 6);
    stoelen.forEach((q, i) => { const p = G.stoel[i], r = p && R[p.uid]; zegOp(q.n, p?.naam || `Plek ${i % 2 + 1} is vrij`); zegOp(q.s, !p ? '' : p.test ? (test[p.uid]?.open ? 'testspeler, jij speelt hem' : 'testspeler') : !r?.conn ? 'verbinding weg' : p.camUit ? 'camera uit' : r.niv ? ['', 'verbinding matig', 'verbinding slecht', 'verbinding heel slecht'][r.niv] : 'speelt mee'); for (const k of ['wissel', 'stil', 'dicht', 'test', 'weg']) zie(q[k], !!p && (k === 'test' ? !!p.test : k === 'stil' || k === 'dicht' ? !p.test : k === 'wissel' ? !bezig : true)); if (p) { zegOp(q.stil, p.stil ? 'Weer laten praten' : 'Dempen'); zegOp(q.dicht, p.dicht ? 'Camera weer tonen' : 'Camera verbergen'); } });
    rijen.forEach((q, i) => { const w = wacht[i]; zie(q.e, !!w); q.e._uid = w?.uid; if (w) { zegOp(q.n, w.naam); q.b.forEach((k, t) => { k.disabled = !!(G.stoel[t * 2] && G.stoel[t * 2 + 1]); }); } }); zie(id('rWachtT'), wacht.length); zie(id('rWacht'), wacht.length); zie(id('rLeeg'), !wacht.length && n < 4 && !DEMO); zie(id('rTest'), n < 4); zie(id('rHussel'), !bezig && n > 1);
    stand().forEach((s, t) => zegOp(id('n' + t), String(s))); POT.telefoon.forEach((a, i) => { if (a !== vorigTel[i]) { vorigTel[i] = a; } }); stuur();
  }
  const vorigTel = [];
  id('rVolgende').onclick = () => { wek(); if (bezig) return klaar && naarBord(); if (G.win !== null) return opnieuw(); const v = volgende(); if (v) laad(v.nr); };
  id('rTerug').onclick = naarBord; id('rOver').onclick = () => { const v = volgende(); if (v && v.nr < 6) { G.uit = { ...G.uit, [v.nr]: { winnaar: null, punten: [0, 0], score: [0, 0], over: 1 } }; bewaar(); teken(); } };
  id('rKies').onchange = e => { const nr = +e.target.value; e.target.value = ''; if (!nr) return; for (const k of Object.keys(G.uit)) if (+k === nr) { const u = { ...G.uit }; delete u[k]; G.uit = u; } if (nr === 6) G.win = null; laad(nr); };
  function opnieuw() { const s = G.stoel; Object.assign(G, nieuwPotje(), { stoel: s }); bewaar(); naarBord(); }
  id('rOpnieuw').onclick = opnieuw;
  [0, 1].forEach(t => { id(`n${t}m`).onclick = () => { if (punten(t) > 0) { G.extra[t]--; bewaar(); teken(); } }; id(`n${t}p`).onclick = () => { G.extra[t]++; bewaar(); teken(); }; });

  /* ---------- plekken ---------- */
  function zitten(uid, t) { const w = wacht.find(x => x.uid === uid), i = [t * 2, t * 2 + 1].find(k => !G.stoel[k]); if (!w || i === undefined) return; wacht = wacht.filter(x => x !== w); G.stoel[i] = { uid, naam: w.naam }; R[uid] = { ...R[uid], conn: w.conn }; na_(); bel(uid); }
  function eruit(i) { const p = G.stoel[i]; G.stoel[i] = null; if (p && !p.test) { const r = R[p.uid]; delete R[p.uid]; r?.call?.close(); r?.bron?.disconnect(); if (r?.conn?.open) { zend(r.conn, { t: 'klaar' }); if (spelers.some(q => q.uid === p.uid)) wacht.push({ uid: p.uid, naam: p.naam, conn: r.conn }); } } else if (p) zend(test[p.uid], { t: 'klaar' }); na_(); }
  function ruil(i) { const t = i < 2 ? 2 : 0, j = [t, t + 1].find(k => !G.stoel[k]) ?? t + i % 2, p = G.stoel[i]; G.stoel[i] = G.stoel[j]; G.stoel[j] = p; na_(); }
  const na_ = () => { bewaar(); mengen(); teken(); };
  id('rHussel').onclick = () => { const a = G.stoel; for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } na_(); };
  const testers = () => { G.stoel.forEach((p, i) => { if (!p) { const vrij = TESTNAAM.filter(n => !G.stoel.some(q => q?.naam === n)); G.stoel[i] = { uid: 'test' + Math.random().toString(36).slice(2, 8), naam: vrij.includes(TESTNAAM[i]) ? TESTNAAM[i] : vrij[0], test: true }; } }); na_(); }; id('rTest').onclick = testers;
  /* een testspeler kun je zelf spelen in een los venster (test.js), zonder camera. Zo test je alle telefoonschermen in je eentje. */
  const test = {}; try { const k = new BroadcastChannel('piratenruzie-test'); k.onmessage = ({ data: m }) => { if (!m || m.naar !== 'host') return; const p = G.stoel[m.plek]; if (!p?.test) return m.t === 'hoi' && k.postMessage({ naar: m.plek, t: 'weg' }); const c = test[p.uid] ||= { open: false, send: b => k.postMessage({ ...b, naar: stoelVan(p.uid) }) }; if (m.t === 'dag') { c.open = false; delete schermen[p.uid]; return teken(); } c.seen = Date.now(); if (!c.open) { c.open = true; delete schermen[p.uid]; teken(); } if (m.t !== 'hoi') bericht(c, m, m.plek); }; setInterval(() => { for (const u in test) if (test[u].open && Date.now() - test[u].seen > 6000) { test[u].open = false; delete schermen[u]; teken(); } }, 2000); } catch { }

  /* ---------- wat elke speler op zijn telefoon ziet ---------- */
  const schermen = {}; let mozSpoor = null;
  function schermVan(i) {
    const t = i >> 1, maatje = naam(i ^ 1); let s = null; if (bezig && !laadt) { try { s = venster()?.RONDE?.scherm(i) || null; } catch (e) { console.warn('Scherm:', e); } }
    if (s) return s; if (G.win !== null) return { kop: G.win === t ? 'Jullie winnen!' : `${TEAM[G.win]} winnen`, sub: G.win === t ? 'De zee is van jullie.' : 'Volgende keer beter.', feest: +(G.win === t) };
    if (bezig) return { kop: klaar ? 'Klaar!' : bezig.naam, sub: klaar ? 'Nabil gaat zo verder.' : bezig.wat }; const v = volgende(); return { kop: `Je zit bij ${TEAM[t]}`, sub: `Je maatje is ${maatje}. ${Object.keys(G.uit).length ? `Hierna: ${v?.naam || ''}.` : 'Nabil begint zo.'}` };
  }
  const groot = () => { const w = venster()?.PIRATENWAND; return (w?.groot || []).filter(q => typeof q === 'number').slice(0, 2); };
  function stuur() { // hooguit tien keer per seconde, en alleen als er iets anders is
    const g = groot(), algemeen = { namen: POT.namen, stand: POT.stand, ronde: bezig?.naam || '', groot: g, uit: [0, 1, 2, 3].filter(i => !levend(i)), nabilStil: ikStil };
    G.stoel.forEach((p, i) => {
      const c = p && lijn(p); if (!c?.open) return; const s = schermVan(i), k = s.klok; let kl = null; if (k) { const e = Date.now() + k.r * 1000, o = schermen[p.uid]?.kl; kl = { e: o && !k.stil && !o.stil && o.van === k.van && Math.abs(o.e - e) < 350 ? o.e : e, van: k.van, stil: k.stil ? k.r : 0 }; }
      const m = { t: 'S', ik: i, s: { ...s, klok: kl }, v: { ...algemeen, mic: hoorbaar(i) } }, js = JSON.stringify(m); if (schermen[p.uid]?.js === js) return; schermen[p.uid] = { js, kl }; c.send(JSON.parse(js)); /* een lijst uit het iframe kent PeerJS niet, een verse kopie wel */ const r = R[p.uid]; if (r) spoorVoor(r, !!s.beeld);
    });
  }
  setInterval(() => { stuur(); if (mozSpoor) beeldMaat(); }, 100);
  function bericht(c, m, i) {
    if (m.t === 'klok') return zend(c, { t: 'klok', a: m.a, b: Date.now() });
    if (m.t === 'doe' && typeof m.w === 'string' && bezig && !laadt) { const later = Number.isFinite(m.op) ? klem((Date.now() - m.op) / 1000, 0, .4) : 0; try { venster()?.RONDE?.doe(i, m.w.slice(0, 12), typeof m.x === 'string' ? m.x.slice(0, 60) : m.x, later); } catch (e) { console.warn('Zet:', e); } stuur(); }
  }

  /* ---------- verbinding met de telefoons (zoals De Snitch) ---------- */
  let dagboek = ls.get('piraat.netlog') || [], logT; const log = (uid, wat) => { dagboek.push(`${new Date().toLocaleTimeString('nl-NL')} ${G.stoel.find(p => p?.uid === uid)?.naam || uid}: ${wat}`); dagboek = dagboek.slice(-400); clearTimeout(logT); logT = setTimeout(() => ls.set('piraat.netlog', dagboek), 2000); };
  const st = (e, t) => zegOp(id(e), t); let peerT;
  function start(config) {
    peer = new Peer({ ...C.broker, config });
    peer.on('open', p => { st('stNet', 'Online, spelers kunnen verbinden'); spel.zetStand({ peer: p }).catch(e => { console.error(e); st('stNet', 'Lobby onbereikbaar. Ververs de pagina.'); }); });
    peer.on('disconnected', () => { st('stNet', 'Opnieuw verbinden…'); setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
    peer.on('error', e => { console.warn('Peer:', e.type); if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) st('stNet', 'Spelserver onbereikbaar'); if (peer.destroyed) { clearTimeout(peerT); peerT = setTimeout(() => start(config), 3000); } });
    peer.on('connection', c => {
      conns.add(c); c.seen = Date.now(); c.on('data', m => { if (m && typeof m === 'object') try { hoor(c, m); } catch (e) { console.warn('Bericht:', e); } });
      c.on('close', () => los(c)); c.on('error', () => los(c)); setTimeout(() => { if (!c.uid) { c.close(); conns.delete(c); } }, 30000);
    });
  }
  const vanWie = c => { const z = zetten.find(z => z.type === 'peer' && z.value === c.peer); return z && spelers.find(p => p.uid === z.uid); };
  // Een verbinding hoort bij een account als die speler (ingelogd en geaccepteerd) zelf dit adres heeft doorgegeven.
  function koppel() {
    for (const c of conns) if (!c.uid) { const p = vanWie(c); if (p) { c.uid = p.uid; if (c.wil) binnen(c); } }
    for (const c of conns) if (c.uid && !spelers.some(p => p.uid === c.uid)) { zend(c, { t: 'weg' }); const i = stoelVan(c.uid); if (i >= 0 && !bezig) G.stoel[i] = null; wacht = wacht.filter(x => x.uid !== c.uid); setTimeout(() => c.close(), 400); }
    teken();
  }
  function binnen(c) {
    const p = spelers.find(p => p.uid === c.uid), nm = String(p?.username || 'Speler').slice(0, 16), i = stoelVan(c.uid);
    if (i >= 0) { const r = R[c.uid] ||= {}; if (r.conn && r.conn !== c) { const o = r.conn; r.conn = null; o.close(); } r.conn = c; r.mk = null; delete schermen[c.uid]; G.stoel[i].camUit = false; zend(c, moz.stand()); log(c.uid, 'verbonden'); if (!(c.media && r.stream && r.call?.peerConnection?.connectionState === 'connected')) bel(c.uid); return na_(); }
    const al = wacht.find(x => x.uid === c.uid); if (al) { if (al.conn !== c) { const o = al.conn; al.conn = c; o.close(); } } else wacht.push({ conn: c, uid: c.uid, naam: nm }); zend(c, { t: 'wacht' }); teken();
  }
  function los(c) { conns.delete(c); wacht = wacht.filter(x => x.conn !== c); const r = R[c.uid]; if (r?.conn === c) { log(c.uid, 'weg'); r.conn = null; delete schermen[c.uid]; setTimeout(() => { if (!r.conn) { r.stream = null; mengen(); teken(); } }, r.call?.peerConnection?.connectionState === 'connected' ? 9000 : 0); } mengen(); teken(); }
  function hoor(c, m) {
    c.seen = Date.now(); if (m.t === 'join') { c.wil = true; c.media = !!m.media; if (c.uid) binnen(c); else koppel(); return; }
    const i = c.uid ? stoelVan(c.uid) : -1; if (i < 0 || R[c.uid]?.conn !== c) return; if (m.t === 'cam') { G.stoel[i].camUit = !m.ok; if (m.ok && !m.zelfde) bel(c.uid); mengen(); return teken(); } bericht(c, m, i);
  }
  setInterval(() => { const nu = Date.now(); for (const x of wacht) { zend(x.conn, { t: 'hi' }); if (nu - (x.conn.seen || nu) > 75000) x.conn.close(); } for (const p of G.stoel) { const c = p && !p.test && R[p.uid]?.conn; if (c) { zend(c, { t: 'hi' }); if (nu - (c.seen || nu) > 20000) c.close(); } } }, 4000);

  /* ---------- beeld naar de telefoons: alle camera's in één beeld (mozaiek.js), en het spel zelf als dat mag ---------- */
  const zwart = (() => { const d = maak('canvas'); d.width = 64; d.height = 36; const x = d.getContext('2d'); setInterval(() => { x.fillStyle = x.fillStyle === '#000000' ? '#000001' : '#000000'; x.fillRect(0, 0, 64, 36); }, 1000); x.fillRect(0, 0, 64, 36); return d.captureStream(1).getVideoTracks()[0]; })();
  const moz = maakMozaiek(() => ({ ids: [...(stream?.getVideoTracks().length ? [0] : []), ...[1, 2, 3, 4].filter(n => levend(n - 1))], groot: groot().map(i => i + 1).filter(n => levend(n - 1)), rustig: false, video: n => vakken[n ? n - 1 : 'host'].v }), () => G.stoel.forEach(p => p && zend(R[p.uid]?.conn, moz.stand())));
  let doekVan = null, doekSpoor = null; const spelSpoor = () => { const d = venster()?.RONDE?.doek || null; if (d !== doekVan) { doekSpoor?.stop(); doekVan = d; doekSpoor = null; try { doekSpoor = d?.captureStream(24).getVideoTracks()[0] || null; if (doekSpoor) doekSpoor.contentHint = 'motion'; } catch (e) { console.warn('Spelbeeld:', e); } } return doekSpoor; };
  /* wie het spel niet mag zien (de blinde stuurman) krijgt het ook niet toegestuurd */
  function spoorVoor(r, mag) { const pc = r.call?.peerConnection; if (!pc) return; const s = pc.getTransceivers().filter(t => t.receiver.track.kind === 'video')[1]?.sender; if (!s) return; const w = mag && spelSpoor() || zwart; if (s.track === w || r.ruilt) return; r.ruilt = true; s.replaceTrack(w).then(() => { r.uk = ''; maten(); }).catch(e => console.warn('Beeld:', e)).finally(() => { r.ruilt = false; }); }
  const TRAP = [[1, 1], [.6, .75], [.35, .5], [.18, .34]], schaal = ([k, h], n) => [Math.round(k * TRAP[n || 0][0]), Math.round(h * TRAP[n || 0][1])];
  function maten() { for (const p of G.stoel) { const r = p && R[p.uid], pc = r?.call?.peerConnection; if (pc?.connectionState !== 'connected') continue; const m = [schaal(C.terug, r.niv), schaal(C.spel, r.niv)], k = m.join(); if (r.uk !== k) { r.uk = k; begrens(pc, m); } } }
  const maat = (r, i) => schaal(groot().includes(i) ? C.groot : C.beeld, r?.niv);
  function beeldMaat() { G.stoel.forEach((p, i) => { const r = p && R[p.uid]; if (!r?.conn?.open) return; const m = maat(r, i), k = m.join(); if (r.mk !== k) { r.mk = k; zend(r.conn, { t: 'maat', m }); } }); }
  function bel(uid) {
    const r = R[uid]; if (!r?.conn || !peer || !ac) return; r.call?.close(); r.uitg ||= ac.createMediaStreamDestination(); mozSpoor = moz.spoor();
    const c = r.call = peer.call(r.conn.peer, new MediaStream([r.uitg.stream.getAudioTracks()[0], mozSpoor, zwart]), { metadata: { maat: maat(r, stoelVan(uid)) } }); r.mk = null; r.uk = ''; r.net = null; r.belT = Date.now(); if (!c) return;
    const pc = c.peerConnection; pc.addEventListener('connectionstatechange', () => { if (r.call !== c) return; const t = pc.connectionState; if (t === 'connected') { r.uk = ''; maten(); delete schermen[uid]; } if (t === 'failed' || t === 'disconnected') { log(uid, 'beeld ' + t); setTimeout(() => { if (r.call === c && r.conn && pc.connectionState !== 'connected') bel(uid); }, t === 'failed' ? 800 : 6000); } });
    c.on('stream', s => { if (r.call !== c || r.stream === s) return; r.stream = s; mengen(); teken(); }); mengen();
  }
  /* elke 3 seconden kijken wat er kwijtraakt. Gaat het twee keer slecht, dan wordt het beeld kleiner: geluid gaat altijd voor. */
  async function meetNet(p) {
    const r = R[p.uid], pc = r?.call?.peerConnection; if (!r?.conn?.open) return; if (pc?.connectionState === 'connected') r.losT = 0; else { r.losT ||= Date.now(); const dood = !pc || pc.connectionState === 'closed'; if (Date.now() - (r.belT || 0) > (dood ? 3500 : 12000) && (dood || Date.now() - r.losT > 5500)) { r.losT = 0; log(p.uid, 'opnieuw gebeld'); bel(p.uid); } return; }
    let S; try { S = await pc.getStats(); } catch { return; } const n = { t: Date.now(), bin: 0, kwijt: 0, uit: 0, rtt: 0, fr: 0 }; S.forEach(x => { if (x.type === 'inbound-rtp' && x.kind === 'video') { n.bin += x.packetsReceived || 0; n.kwijt += x.packetsLost || 0; n.fr = x.framesDecoded || 0; } if (x.type === 'remote-inbound-rtp' && x.kind === 'video') n.uit = Math.max(n.uit, x.fractionLost || 0); if (x.type === 'candidate-pair' && (x.nominated || x.selected) && x.state === 'succeeded') n.rtt = Math.max(n.rtt, (x.currentRoundTripTime || 0) * 1000); });
    const o = r.net; r.net = n; if (!o || n.t - o.t > 9000) return; const bin = n.bin - o.bin, kw = Math.max(0, n.kwijt - o.kwijt), inL = bin + kw > 20 ? kw / (bin + kw) : 0, slecht = inL > .08 || n.uit > .1 || n.rtt > 650, goed = inL < .03 && n.uit < .04 && n.rtt < 400, was = r.niv || 0;
    r.sl = slecht ? (r.sl || 0) + 1 : 0; r.gd = goed ? (r.gd || 0) + 1 : 0; if (r.sl >= 2 && was < 3) { r.niv = was + 1; r.sl = r.gd = 0; } else if (r.gd >= 6 && was) { r.niv = was - 1; r.gd = 0; } if ((r.niv || 0) !== was) { log(p.uid, `verbinding naar trap ${r.niv} (${Math.round(n.rtt)} ms, kwijt ${Math.round(inL * 100)}% in, ${Math.round(n.uit * 100)}% uit)`); teken(); }
    if (n.fr === o.fr && !p.camUit && !p.dicht) { r.vast = (r.vast || 0) + 1; if (r.vast === 2) zend(r.conn, { t: 'camhulp' }); if (r.vast >= 5 && Date.now() - r.belT > 15000) { r.vast = 0; log(p.uid, 'beeld staat stil, opnieuw gebeld'); bel(p.uid); } } else r.vast = 0;
  }
  setInterval(async () => { await Promise.all(G.stoel.filter(p => p && !p.test).map(meetNet)); maten(); }, 3000);

  /* ---------- camera van Nabil ---------- */
  const lijst = async () => { try { for (const d of await navigator.mediaDevices.enumerateDevices()) { const s = d.kind === 'videoinput' ? id('cam') : d.kind === 'audioinput' ? id('mic') : null; if (s && d.deviceId && d.label && ![...s.options].some(o => o.value === d.deviceId)) s.add(new Option(d.label, d.deviceId)); } } catch { } };
  async function pakCam() {
    const o = ls.get('milli.host') || {}, md = navigator.mediaDevices; let s;      // zelfde keuze als bij de andere spellen
    try { s = await openCam(o.cam, o.mic); } catch (e) { if (e?.name === 'NotAllowedError') throw e; const au = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, a = await md.getUserMedia({ audio: { ...au, ...(o.mic ? { deviceId: { exact: o.mic } } : {}) } }).catch(() => md.getUserMedia({ audio: au })); let v; for (const d of (await md.enumerateDevices()).filter(d => d.kind === 'videoinput')) { try { v = await md.getUserMedia({ video: { deviceId: { exact: d.deviceId }, width: { ideal: 960 }, height: { ideal: 540 } } }); break; } catch { } } s = new MediaStream([...(v?.getTracks() || []), ...a.getTracks()]); }
    const was = stream; stream = s; if (!s.getVideoTracks().length) zeg('Je camera is in gebruik door een ander programma. Je geluid werkt wel. Zet in Streamlabs de virtuele camera aan en kies die bij Camera.', 20000);
    await lijst(); for (const [k, t] of [['cam', s.getVideoTracks()[0]], ['mic', s.getAudioTracks()[0]]]) { const d = t?.getSettings().deviceId; if ([...id(k).options].some(x => x.value === d)) id(k).value = d; } zie(id('camAan'), !s.getVideoTracks().length); micB?.disconnect(); micB = bron(s); was?.getTracks().forEach(t => t.stop()); mengen(); teken();
  }
  const camStuk = e => { zie(id('camAan'), true); zeg(camFout(e), 20000); console.error(e); };
  id('camAan').onclick = () => { wek(); pakCam().catch(camStuk); }; for (const k of ['cam', 'mic']) id(k).onchange = () => { ls.set('milli.host', { ...ls.get('milli.host'), cam: id('cam').value, mic: id('mic').value }); pakCam().catch(camStuk); };
  id('ikStil').onclick = () => { ikStil = !ikStil; id('ikStil').setAttribute('aria-pressed', ikStil); zegOp(id('ikStil'), ikStil ? 'Mijn microfoon weer aan' : 'Mijzelf dempen'); mengen(); stuur(); };
  id('rapport').onclick = () => { navigator.clipboard?.writeText(dagboek.join('\n')).then(() => zeg('Rapport gekopieerd.'), () => zeg('Kopiëren lukt hier niet.')); };

  /* ---------- openen ---------- */
  const toon = w => { for (const x of ['laden', 'ipKeus', 'klaarK']) id(x).hidden = x !== w; };
  addEventListener('pointerdown', wek); const open_ = () => { document.body.classList.add('start'); id('open').hidden = true; id('schip').hidden = id('regie').hidden = false; teken(); };
  window.PIRAAT_HOST = { G, POT, laad, naarBord, testers, teken, R, get wacht() { return wacht; }, zitten, get ac() { return ac; }, moz, hoorbaar };
  await new Promise(ok => { toon('klaarK'); id('kOpen').focus(); id('klaarK').onsubmit = e => { e.preventDefault(); wek(); if (!hostvenster.toon()) zeg('Je browser hield het hostvenster tegen. Sta pop-ups toe voor deze site, of klik op Hostvenster.', 20000); ok(); }; });
  if (DEMO) { st('stNet', 'Proefversie, zonder spelers van buiten'); open_(); if (!G.stoel.some(Boolean)) testers(); return; }
  toon('laden'); const inst = await spel.leesInstelling('turn').catch(() => null), turns = inst?.lijst || (inst?.tn && inst.tu ? [{ naam: 'Metered', krap: true, tn: inst.tn, tw: inst.tw, tu: inst.tu }] : []);
  if (!turns.length && !ls.get('milli.zonderIp')) { toon('ipKeus'); await new Promise(ok => { id('ipZo').onclick = () => { ls.set('milli.zonderIp', true); wek(); ok(); }; }); }
  open_(); spel.spelers(l => { spelers = l; koppel(); }); spel.zetten(l => { zetten = l; koppel(); }); pakCam().catch(camStuk);
  // Tussenserver die Nabils IP-adres verbergt: dezelfde instellingen als Wie wil een Millie
  const ijs = t => ({ iceServers: [{ urls: t.tu.split(' '), username: t.tn, credential: t.tw }], iceTransportPolicy: 'relay' });
  async function relayOk(config) { let ok = false, pc; try { pc = new RTCPeerConnection(config); pc.createDataChannel('t'); await new Promise(async r => { setTimeout(r, 10000); pc.onicecandidate = e => { if (e.candidate?.candidate.includes('typ relay')) { ok = true; r(); } }; await pc.setLocalDescription(await pc.createOffer()); }); } catch (e) { console.error(e); } pc?.close(); return ok; }
  let turn = null; if (turns.length) { const ok = await Promise.all(turns.map(t => relayOk(ijs(t)))), w = turns.filter((t, i) => ok[i]); turn = w.find(t => !t.krap) || w[0] || null; }
  st('stIp', !turns.length ? 'Je IP-adres is niet verborgen' : turn ? 'IP-adres verborgen via ' + turn.naam : 'Tussenserver onbereikbaar. Check in Wie wil een Millie bij Verbinding instellen.');
  start(turn || turns[0] ? ijs(turn || turns[0]) : { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] });
  addEventListener('beforeunload', e => { if (bezig) e.preventDefault(); });
}
