// Kant van Nabil: zet spelers op een stoel, is de baas over het spel en stuurt ieders beeld en geluid door.
// Alles loopt via Nabil: spelers zien en horen elkaar, maar krijgen nooit elkaars IP-adres of het goede antwoord.
// Het blok #regie (alle knoppen) verhuist naar een los venster (regie.html), zodat de kijkers alleen het spel zien.
export default async function (spel) {
  const C = DRERRIE, DEMO = !!spel.demo, SK = 'drerrie.game.' + spel.sid, Rg = document.getElementById('regie');
  const $ = id => id === 'regie' ? Rg : document.getElementById(id) || Rg.querySelector('#' + id);   // ook als de knoppen in het andere venster staan
  let zegT; const meld = t => { const e = $('zeg'); e.textContent = t; e.hidden = false; clearTimeout(zegT); zegT = setTimeout(() => { e.hidden = true; }, 8000); };
  const kast = o => ({ get: k => { try { return JSON.parse(o.getItem(k)); } catch { return null; } }, set: (k, v) => { try { o.setItem(k, JSON.stringify(v)); } catch { } } });
  const ss = kast(sessionStorage), ls = kast(localStorage);
  const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const schud = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const st = (id, ok, t) => { $(id).className = 'st ' + (ok === null ? '' : ok ? 'ja' : 'nee'); $(id).textContent = t; };
  const leeg = () => ({ id: Date.now(), fase: 'intro', stoel: [null, null, null], beurt: -1, vanaf: null, straks: 0, pauze: false, nr: 0, qi: 0, lijst: [], q: null, gehad: [], eruit: -1, afval: null, win: -1, fx: null, prijs: undefined });
  let bank = null, tekst = null, stream = null, peer, spelers = [], zetten = [], conns = new Set(), queue = [], R = {}, G = leeg(), stuk = null, krap = false, weg = false, geeft = false;

  /* ---------- vragen ---------- */
  const LEES = {
    r1: t => t.split('\n').map(l => l.split('|').map(x => x.trim())).filter(p => p.length === 2 && p[0] && p[1]).map(([q, a]) => ({ q, a: a.split('/').map(x => x.trim()).filter(Boolean) })),
    r2: t => t.split('\n').map(l => l.split('|').map(g => { const i = g.lastIndexOf(':'); return { n: g.slice(0, i).trim(), w: g.slice(i + 1).split(',').map(x => x.trim()).filter(Boolean) }; })).filter(p => p.length === 3 && p.every(g => g.n && g.w.length === 4) && new Set(p.flatMap(g => g.w.map(w => w.toLowerCase()))).size === 12).map(g => ({ q: g[0].n + g[0].w, g })),
    r3: t => t.split('\n').map(l => l.split('|').map(x => x.trim())).filter(p => p.length === 6 && p.every(Boolean)).map(([q, ...a]) => ({ q, a: a.map(x => x.split('/').map(y => y.trim()).filter(Boolean)) }))
  };
  const maakBank = t => { const b = { r1: LEES.r1(t.r1 || ''), r2: LEES.r2(t.r2 || ''), r3: LEES.r3(t.r3 || '') }; return b.r1.length && b.r2.length && b.r3.length ? b : null; };
  // vragen.js is versleuteld. Openen kan met de regiecode, of vanzelf met de lijst die al in de database staat.
  async function open(sleutels) {
    if (!window.DRERRIE_BANK) await new Promise((ok, nee) => { const s = document.createElement('script'); s.src = 'vragen.js?v=47'; s.onload = ok; s.onerror = nee; document.head.append(s); });
    const B = window.DRERRIE_BANK, b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)); let K = null;
    for (const [soort, w] of sleutels) { const D = B.k[soort]; try {
      const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(w), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b(B.s), iterations: D.n, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      K = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(D.iv) }, key, b(D.d)); break; } catch { } }
    if (!K) throw new DOMException('', 'OperationError');
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(B.iv) }, await crypto.subtle.importKey('raw', K, 'AES-GCM', false, ['decrypt']), b(B.d))));
  }
  const metCode = pw => open([['code', pw.toUpperCase().replace(/[^A-Z0-9]/g, '')]]);
  // Nieuwe startlijst: vragen die Nabil zelf heeft toegevoegd blijven staan, en vragen die hij had weggehaald komen niet terug
  const regels = t => (t || '').split('\n').map(l => l.trim()).filter(Boolean);
  const samen = (oud, n) => { const t = { versie: n.versie };
    for (const r of ['r1', 'r2', 'r3']) { const start = new Set(regels(n.oud[r])), had = new Set(regels(oud[r])), nieuw = regels(n[r]), set = new Set(nieuw), weg = l => start.has(l) && !had.has(l) && (r !== 'r2' || (oud.versie || 1) === n.versie - 1);
      t[r] = [...nieuw.filter(l => !weg(l)), ...regels(oud[r]).filter(l => !start.has(l) && !set.has(l))].join('\n'); }
    return t; };
  // De oude vragen tellen als geweest, zodat eerst alle nieuwe aan de beurt komen
  function nieuweLijst(oud, n) { const t = samen(oud, n); for (const r of ['r1', 'r2', 'r3']) LEES[r](n.oud[r] || '').forEach(x => used.add(code(x.q))); ls.set('drerrie.geweest', [...used]); spel.zetInstelling('drerrieGebruikt', { h: [...used].join(' ') }).catch(console.error); return t; }
  // Welke vragen al zijn geweest, als korte codes, ook in de cloud zodat het op elke computer klopt
  const code = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); };
  const used = new Set(ls.get('drerrie.geweest') || []); let gebT;
  const vrij = r => bank[r].filter(x => !used.has(code(x.q)));
  function trek(r, n) {
    let l = schud(vrij(r)).slice(0, n);
    if (l.length < n) { bank[r].forEach(x => used.delete(code(x.q))); l = [...l, ...schud(bank[r].filter(x => !l.includes(x))).slice(0, n - l.length)]; meld('Alle vragen van ' + ({ r1: 'ronde 1', r2: 'ronde 2', r3: 'de finale' })[r] + ' zijn geweest. Ze worden opnieuw gebruikt.'); }
    return l;
  }
  function geweest(x) { used.add(code(x.q)); if (DEMO) return; ls.set('drerrie.geweest', [...used]); clearTimeout(gebT); gebT = setTimeout(() => spel.zetInstelling('drerrieGebruikt', { h: [...used].join(' ') }).catch(console.error), 1500); }

  // Nakijken: hoofdletters, accenten, lidwoorden en kleine typfouten maken niet uit
  const CIJF = 'nul een twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien twintig'.split(' ');
  const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`.]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^(de|het|een|the|la|le) (?=.)/, '').split(' ').map(w => { const i = CIJF.indexOf(w); return i >= 0 ? String(i) : w; }).join(' ');
  function lev(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; let v = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (a[i - 1] !== b[j - 1])); v = n; } return v[b.length]; }
  const klopt = (typ, goed) => { const i = norm(typ); return !!i && goed.some(g => {
    const n = norm(g); if (i === n || i.replace(/ /g, '') === n.replace(/ /g, '')) return true;
    if (/^\d+$/.test(n)) return i.split(' ').filter(w => /^\d+$/.test(w)).join() === n;
    if (n.length >= 3 && (' ' + i + ' ').includes(' ' + n + ' ')) return true;
    return !/\d/.test(n) && lev(i, n) <= (n.length >= 9 ? 2 : n.length >= 5 ? 1 : 0);
  }); };

  /* ---------- klok en spelregels ---------- */
  const sp = i => G.stoel[i], mee = () => [0, 1, 2].filter(i => sp(i));
  const over1 = i => { const p = sp(i); return p && G.vanaf && G.beurt === i ? Math.max(0, p.t - Math.max(0, Date.now() - G.vanaf) / 1000) : p?.t ?? 0; };
  const ronde = () => ['r1', 'r2', 'r3'].includes(G.fase), bezig = () => ronde() && !G.klaar && G.beurt >= 0;
  const daar = i => { const p = sp(i); return !!p && (p.test || (!!R[p.uid]?.conn && !p.camUit)); };
  function zetVast() { if (!G.vanaf) return; const nu = Date.now(); sp(G.beurt).t = over1(G.beurt); G.straks = Math.max(0, G.vanaf - nu); G.vanaf = null; }
  function klok() { const loop = bezig() && !G.pauze && daar(G.beurt); if (loop && !G.vanaf) { G.vanaf = Date.now() + G.straks; G.straks = 0; } if (!loop) zetVast(); }
  const fx = (k, i = -1, t = '') => { G.fx = { n: (G.fx?.n || 0) + 1, k, i, t }; };
  setInterval(() => { if (G.vanaf && bezig() && over1(G.beurt) <= 0) doe(() => { const i = G.beurt; sp(i).t = 0; if (G.fase !== 'r3') return door('tijd'); G.slot = { n: sp(i).naam }; wint(mee().find(j => j !== i)); }); }, 100);
  function doe(f) { zetVast(); f(); bij(); }
  const laagste = l => l.reduce((a, b) => sp(b).t < sp(a).t ? b : a, l[0]);
  function beurt(i, straks) { G.beurt = i; G.straks = straks * 1000; G.sel = []; G.hart = C.hartjes; if (G.fase !== 'r3') sp(i).t = Math.max(sp(i).t, C.minBeurt); }
  function vraag() {
    const x = G.lijst[G.qi], m = mee(); G.nr++; G.klaar = false; G.gepast = []; G.pogingen = []; G.pog = null; G.gevonden = []; G.pauze = false; geweest(x); let i;
    if (G.fase === 'r1') i = m[G.qi % m.length];
    else if (G.fase === 'r2') { let l = m.filter(j => !G.gehad.includes(j)); if (!l.length) { G.gehad = []; l = m; } i = laagste(l); G.gehad.push(i); const w = schud(x.g.flatMap((g, k) => g.w.map(t => [t, k]))); G.woorden = w.map(y => y[0]); G.groep = w.map(y => y[1]); }
    else i = laagste(m);
    beurt(i, C.lezen[G.fase]); fx('vraag');
  }
  // Voor wie de volgende vraag is: dezelfde regels als in vraag()
  function volgend() {
    const m = mee(), f = G.fase; if (!m.length) return -1; if (f === 'r1i') return m[0]; if (f === 'r2i' || f === 'r3i') return laagste(m);
    if (!ronde() || !G.klaar) return -1; if (f === 'r3') return laagste(m); if (G.qi + 1 >= G.lijst.length) return -1;
    if (f === 'r1') return m[(G.qi + 1) % m.length]; const l = m.filter(j => !G.gehad.includes(j)); return laagste(l.length ? l : m);
  }
  function begin(r) { G.fase = r; G.qi = 0; G.gehad = []; G.lijst = trek(r, r === 'r1' ? C.vragen : r === 'r2' ? C.puzzels : 6); if (r === 'r3') mee().forEach(i => { sp(i).t = Math.max(sp(i).t, C.minFinale); }); vraag(); }
  function volgende() {
    if (G.qi + 1 < G.lijst.length) { G.qi++; return vraag(); }
    if (G.fase === 'r3') { G.lijst = trek('r3', 6); G.qi = 0; return vraag(); }
    G.beurt = -1; G.fase = G.fase === 'r1' ? 'r2i' : mee().length > 2 ? 'uit' : 'r3i'; fx(G.fase === 'uit' ? 'vraag' : 'intro');
  }
  function door(wat) {   // pas, fout of tijd om: zelfde vraag gaat naar de volgende
    const i = G.beurt; G.gepast.push(i); fx(wat === 'pas' ? 'pas' : 'fout', i, { pas: 'PAS', fout: 'FOUT', tijd: 'TIJD OM', harten: '2X FOUT' }[wat]);
    const n = [1, 2].map(k => (i + k) % 3).find(j => mee().includes(j) && !G.gepast.includes(j));
    n == null ? G.klaar = true : beurt(n, C.wissel);
  }
  function goed1(i) { sp(i).t += C.goed; G.klaar = true; G.pog = null; fx('goed', i, '+' + C.goed); }
  function goedN(k) {   // verband (ronde 2) of antwoord (finale) gevonden
    const i = G.beurt; G.gevonden.push([k, i]); G.pog = null; G.sel = [];
    if (G.fase === 'r2') { sp(i).t += C.verband; fx('verband', i, '+' + C.verband); if (G.gevonden.length === 3) G.klaar = true; return; }
    const o = mee().find(j => j !== i); sp(o).t = Math.max(0, sp(o).t - C.aftrek); fx('raak', o, '-' + C.aftrek);
    if (!sp(o).t) { const x = G.lijst[G.qi]; G.slot = { w: x.a[k][0], o: x.q }; return wint(i); } if (G.gevonden.length === 5) G.klaar = true;
  }
  function wint(i) { G.win = i; G.fase = 'einde'; G.klaar = true; G.beurt = -1; G.prijs = undefined; fx('win', i, 'WINNAAR'); }
  // Afvallen: eerst spanning, dan bekend, dan afscheid, en daarna gaat de speler echt weg
  let afT;
  function valAf(i) { G.eruit = i; G.afval = { uid: sp(i).uid, naam: sp(i).naam, test: sp(i).test }; G.fase = 'zoek'; fx('afvallen'); clearTimeout(afT); const g = G; afT = setTimeout(() => { if (G === g && G.fase === 'zoek') doe(bekend); }, C.onthulling * 1000); }
  function bekend() { G.fase = 'dag'; fx('eruit', G.eruit, 'ERUIT'); }
  function uitzwaaien() { G.fase = 'weg'; fx('zwaai'); clearTimeout(afT); const g = G; afT = setTimeout(() => { if (G === g && G.fase === 'weg') vertrek(); }, 4250); }
  // De opening: het filmpje speelt, daarna komt ronde 1 vanzelf
  function opening() { G.fase = 'open'; G.stoel.forEach(p => { if (p) p.t = C.start; }); fx('open'); clearTimeout(afT); const g = G; afT = setTimeout(() => { if (G === g && G.fase === 'open') doe(ronde1); }, 5850); }
  function ronde1() { clearTimeout(afT); G.fase = 'r1i'; fx('intro'); }
  function vertrek() { const p = sp(G.eruit); G.stoel[G.eruit] = null; naarRij(p); sporen(); doe(() => { G.fase = 'r3i'; fx('intro'); }); rij(); }

  // Wat een speler stuurt. Alleen wie aan de beurt is telt, en alleen voor de vraag die nu in beeld staat.
  function zet(i, m) {
    if (!bezig() || G.pauze || G.beurt !== i || m.q !== G.nr) return;
    if (m.t === 'pas') return doe(() => door('pas'));
    if (m.t === 'antw' && typeof m.v === 'string') {
      const t = m.v.trim().slice(0, 60), x = G.lijst[G.qi]; if (!t) return;
      if (G.fase === 'r1') return doe(() => { if (klopt(t, x.a)) return goed1(i); G.pogingen.push({ i, tekst: t }); G.pog = { i, tekst: t }; door('fout'); });
      if (G.fase === 'r3') return doe(() => {
        const al = G.gevonden.map(g => g[0]), k = x.a.findIndex((a, j) => !al.includes(j) && klopt(t, a)); if (k >= 0) return goedN(k);
        G.pog = { i, tekst: t }; if (!x.a.some(a => klopt(t, a))) fx('fout', i);
      });
    }
    if (G.fase === 'r2' && m.t === 'sel' && Array.isArray(m.w)) {
      const al = G.gevonden.map(g => g[0]), w = [...new Set(m.w)].filter(k => Number.isInteger(k) && k >= 0 && k < 12 && !al.includes(G.groep[k])).slice(0, 4);
      if (w.length < 4) { G.sel = w; return bij(); }
      return doe(() => { const k = G.groep[w[0]]; if (w.every(y => G.groep[y] === k)) return goedN(k); G.sel = []; if (--G.hart > 0) return fx('hart', i); door('harten'); });
    }
  }
  function beeld(ik) {
    const x = ronde() ? G.lijst[G.qi] : null, toon = G.klaar; let v = null;
    if (G.fase === 'r1') v = { tekst: x.q, antw: toon ? x.a[0] : '' };
    if (G.fase === 'r2') { const al = G.gevonden.map(g => g[0]); v = { woorden: G.woorden, groep: G.groep.map(k => toon || al.includes(k) ? k : -1), namen: x.g.map((g, k) => toon || al.includes(k) ? g.n : '') }; }
    if (G.fase === 'r3') { const w = Object.fromEntries(G.gevonden); v = { tekst: x.q, slots: x.a.map((a, k) => toon || w[k] != null ? a[0] : ''), wie: x.a.map((_, k) => w[k] ?? null) }; }
    return { ik, fase: G.fase, cfg: { vragen: C.vragen, goed: C.goed, verband: C.verband, aftrek: C.aftrek, hartjes: C.hartjes }, beurt: G.beurt, klaar: !!G.klaar, pauze: G.pauze, nr: G.nr, qi: G.qi, qn: G.lijst.length, v, sel: G.sel, gepast: G.gepast, pog: G.pog, hart: G.hart, eruit: G.eruit, afval: G.afval?.naam, win: G.win, slot: G.fase === 'einde' ? G.slot : undefined, volgt: volgend(), prijs: G.prijs || undefined, fx: G.fx, vol: { ...volume },
      klok: { run: !!G.vanaf, straks: G.vanaf ? Math.max(0, G.vanaf - Date.now()) : 0 },
      sp: G.stoel.map((p, i) => p && { naam: p.naam, t: over1(i), test: p.test, dicht: p.dicht || undefined, stil: p.stil || undefined, weg: !p.test && !R[p.uid]?.conn || undefined, camUit: p.camUit || undefined }) };
  }
  function bij() { klok(); ss.set(SK, G); G.stoel.forEach((p, i) => { if (p && !p.test) zend(R[p.uid]?.conn, { t: 'S', S: beeld(i) }); }); zetS(beeld()); effecten(); teken(); }

  /* ---------- verbinding ---------- */
  const zend = (c, m) => { if (c?.open) c.send(m); };
  function start(config) {
    peer = new Peer({ ...C.broker, config });
    peer.on('open', id => { st('stNet', true, 'Online'); spel.zetStand({ peer: id }).catch(e => { console.error(e); st('stNet', false, 'Lobby onbereikbaar'); meld('Spelers kunnen je niet vinden. Ververs de pagina.'); }); });
    peer.on('disconnected', () => { st('stNet', false, 'Opnieuw verbinden…'); setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
    peer.on('error', e => { if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { st('stNet', false, 'Spelserver onbereikbaar'); if (peer.destroyed) setTimeout(() => start(config), 4000); } });
    peer.on('connection', c => {
      conns.add(c); c.seen = Date.now();
      c.on('data', m => { if (m && typeof m === 'object') bericht(c, m); });
      setTimeout(() => { if (conns.has(c) && !c.open) mislukt(c); }, 9000); c.on('open', () => { if (stuk) { stuk = null; rij(); } });
      c.on('close', () => los(c)); c.on('error', () => los(c));
      setTimeout(() => { if (!c.uid) { c.close(); conns.delete(c); } }, 30000);
    });
  }
  const vanWie = c => { const z = zetten.find(z => z.type === 'peer' && z.value === c.peer); return z && spelers.find(p => p.uid === z.uid); };
  function mislukt(c) { const p = vanWie(c); if (p) { stuk = p.username; rij(); } }
  // Een verbinding hoort bij een account als die speler (ingelogd en geaccepteerd) zelf dit adres heeft doorgegeven.
  function koppel() {
    for (const c of conns) if (!c.uid) { const p = vanWie(c); if (p) { c.uid = p.uid; if (c.wil) binnen(c); } }
    for (const c of conns) if (c.uid && !spelers.some(p => p.uid === c.uid)) { zend(c, { t: 'weg' }); const i = stoelVan(c.uid); if (i >= 0 && G.fase === 'intro') G.stoel[i] = null; setTimeout(() => c.close(), 400); }
  }
  const stoelVan = uid => G.stoel.findIndex(p => p?.uid === uid);
  function binnen(c) {
    const naam = String(spelers.find(p => p.uid === c.uid)?.username || 'Speler').slice(0, 20), i = stoelVan(c.uid);
    if (i >= 0) { const r = R[c.uid] ||= {}; if (r.conn && r.conn !== c) { const o = r.conn; r.conn = null; o.close(); } r.conn = c; sp(i).camUit = false; bel(c.uid); return bij(); }
    const oud = queue.find(x => x.uid === c.uid);
    if (oud) { if (oud.conn !== c) { const o = oud.conn; oud.conn = c; o.close(); } } else queue.push({ conn: c, uid: c.uid, naam });
    rij();
  }
  function los(c) {
    conns.delete(c); const n = queue.length; queue = queue.filter(x => x.conn !== c); if (n !== queue.length) rij();
    const r = R[c.uid]; if (r?.conn === c) { r.conn = null; r.stream = null; sporen(); bij(); }
  }
  function bericht(c, m) {
    c.seen = Date.now();
    if (m.t === 'join') { c.wil = true; if (c.uid) binnen(c); else koppel(); return; }
    const i = c.uid ? stoelVan(c.uid) : -1; if (i < 0 || R[c.uid]?.conn !== c) return;
    if (m.t === 'cam') { sp(i).camUit = !m.ok; if (m.ok) bel(c.uid); return bij(); }
    zet(i, m);
  }
  setInterval(() => {
    const nu = Date.now();
    for (const x of queue) { zend(x.conn, { t: 'hi' }); if (nu - (x.conn.seen || nu) > 75000) x.conn.close(); }
    for (const p of G.stoel) { const c = p && R[p.uid]?.conn; if (c) { zend(c, { t: 'hi' }); if (nu - (c.seen || nu) > 20000) c.close(); } }
  }, 4000);

  // Beeld en geluid. Elke speler krijgt één verbinding met drie vakken: Nabil en de twee anderen. Wie er in een vak zit, kan wisselen zonder opnieuw te bellen.
  let zwartT, stilT;
  function vulling(kind) {
    if (kind === 'video') { if (!zwartT) { const c = document.createElement('canvas'); c.width = 32; c.height = 18; const x = c.getContext('2d'); x.fillRect(0, 0, 32, 18); zwartT = c.captureStream(1).getVideoTracks()[0]; } return zwartT.clone(); }
    if (!stilT) { const a = new AudioContext(); stilT = a.createMediaStreamDestination().stream.getAudioTracks()[0]; } return stilT.clone();
  }
  const bron = (i, k, kind) => { const j = k ? (i + k) % 3 : -1, p = j < 0 ? null : sp(j), s = j < 0 ? stream : p && !p.dicht && !(kind === 'audio' && p.stil) ? R[p.uid]?.stream : null; return s?.getTracks().find(t => t.kind === kind && t.readyState === 'live') || null; };
  const maten = () => krap ? [[140, 270], [80, 180], [80, 180]] : [[420, 360], [220, 270], [220, 270]];
  function bel(uid) {
    const r = R[uid]; if (!r?.conn || !peer) return; r.call?.close();
    const s = new MediaStream([0, 1, 2].flatMap(() => [vulling('audio'), vulling('video')])), c = r.call = peer.call(r.conn.peer, s, { metadata: { ruim: !krap } }); if (!c) return;
    const pc = c.peerConnection; pc.addEventListener('connectionstatechange', () => { if (r.call !== c) return; if (pc.connectionState === 'connected') begrens(pc, maten()); if (pc.connectionState === 'failed') setTimeout(() => { if (r.call === c && r.conn) bel(uid); }, 1500); });
    c.on('stream', s => { if (r.call !== c || r.stream === s) return; r.stream = s; sporen(); teken(); }); sporen();
  }
  function sporen() {
    G.stoel.forEach((p, i) => {
      const pc = p && R[p.uid]?.call?.peerConnection; if (!pc || pc.signalingState === 'closed') return;
      for (const kind of ['audio', 'video']) pc.getTransceivers().filter(t => t.receiver.track.kind === kind).slice(0, 3).forEach((t, k) => {
        const n = bron(i, k, kind); if (t.sender.track !== n) t.sender.replaceTrack(n).then(() => pc.connectionState === 'connected' && begrens(pc, maten())).catch(e => console.error('Spoor:', e)); });
    });
  }

  /* ---------- camera van Nabil ---------- */
  const lijst = async () => { try { for (const d of await navigator.mediaDevices.enumerateDevices()) { const sel = d.kind === 'videoinput' ? $('cam') : d.kind === 'audioinput' ? $('mic') : null; if (sel && d.deviceId && d.label && ![...sel.options].some(o => o.value === d.deviceId)) sel.add(new Option(d.label, d.deviceId)); } } catch { } };
  async function pakCam() {
    const o = ls.get('milli.host') || {}, md = navigator.mediaDevices;   // zelfde keuze als bij Wie wil een Millie
    let s; try { s = await openCam(o.cam, o.mic); } catch (e) {
      if (e?.name === 'NotAllowedError') throw e;
      const au = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      const a = await md.getUserMedia({ audio: { ...au, ...(o.mic ? { deviceId: { exact: o.mic } } : {}) } }).catch(() => md.getUserMedia({ audio: au }));
      let v; for (const d of (await md.enumerateDevices()).filter(d => d.kind === 'videoinput')) { try { v = await md.getUserMedia({ video: { deviceId: { exact: d.deviceId }, width: { ideal: 960 }, height: { ideal: 540 } } }); break; } catch { } }
      s = new MediaStream([...(v?.getTracks() || []), ...a.getTracks()]);
    }
    const oud = stream; stream = s; film($('vNabil'), s); const ok = s.getVideoTracks().length > 0; $('pNabil').textContent = ok ? '' : 'Camera bezet'; $('pNabil').hidden = ok;
    if (!ok) { $('camInst').open = true; meld('Je camera is in gebruik door een ander programma. Je geluid werkt wel. Zet in Streamlabs de virtuele camera aan en kies die bij Jouw camera en microfoon.'); }
    await lijst(); for (const [k, t] of [['cam', s.getVideoTracks()[0]], ['mic', s.getAudioTracks()[0]]]) { const id = t?.getSettings().deviceId; if ([...$(k).options].some(x => x.value === id)) $(k).value = id; }
    $('camAan').hidden = ok; sporen(); oud?.getTracks().forEach(t => t.stop());
  }
  const camStuk = e => { $('camInst').open = true; $('camAan').hidden = false; $('pNabil').textContent = 'Geen camera en microfoon'; $('pNabil').hidden = false; meld(camFout(e)); console.error(e); };
  $('camAan').onclick = () => { wakeAudio(); pakCam().catch(camStuk); };
  for (const k of ['cam', 'mic']) $(k).onchange = () => { ls.set('milli.host', { ...ls.get('milli.host'), cam: $('cam').value, mic: $('mic').value }); pakCam().catch(camStuk); };

  /* ---------- bediening ---------- */
  function zitten(x) { const i = G.stoel.findIndex(p => !p); if (i < 0 || G.fase !== 'intro') return; queue = queue.filter(y => y !== x); G.stoel[i] = { uid: x.uid, naam: x.naam, t: C.start, test: x.test }; if (!x.test) { R[x.uid] = { conn: x.conn }; bel(x.uid); } sporen(); rij(); bij(); }
  function opstaan(i) { const p = sp(i); G.stoel[i] = null; naarRij(p); sporen(); rij(); bij(); }
  function naarRij(p) { if (!p || p.test) return; const r = R[p.uid]; delete R[p.uid]; r?.call?.close(); if (r?.conn) { zend(r.conn, { t: 'klaar', prijs: G.fase === 'einde' && G.prijs && sp(G.win)?.uid === p.uid }); if (spelers.some(q => q.uid === p.uid)) queue.push({ conn: r.conn, uid: p.uid, naam: p.naam }); } }
  function nieuw(zelfde) {
    const oud = G.stoel; clearTimeout(afT);
    if (zelfde) { const g = leeg(); g.fx = G.fx; g.nr = G.nr; g.stoel = oud.map(p => p && { uid: p.uid, naam: p.naam, t: C.start, test: p.test, dicht: p.dicht, stil: p.stil, camUit: p.camUit }); const af = G.afval; G = g; const x = af && (af.test ? af : queue.find(y => y.uid === af.uid)); if (x) zitten(x); }
    else { oud.forEach(naarRij); const g = leeg(); g.fx = G.fx; g.nr = G.nr; G = g; }
    $('cadeau').hidden = true; sporen(); rij(); bij();
  }
  // Dempen: niemand hoort die speler dan nog, ook je stream en de andere spelers niet
  const echte = () => G.stoel.filter(p => p && !p.test), alleStil = () => echte().length > 0 && echte().every(p => p.stil);
  function demp(l, aan) { l.forEach(p => { p.stil = aan; }); sporen(); bij(); }
  const dempAlle = () => demp(echte(), !alleStil());
  $('micAlle').onclick = e => { e.currentTarget.blur(); dempAlle(); };
  document.querySelectorAll('.stoel .mic').forEach(b => { b.onclick = () => { b.blur(); const p = sp(+b.dataset.i); if (p && !p.test) demp([p], !p.stil); }; });
  function verberg(i) { const p = sp(i); if (!p || p.test) return; p.dicht = !p.dicht; sporen(); bij(); }
  function rekenGoed() { if (!bezig()) return; doe(() => { if (G.fase === 'r1') return goed1(G.beurt); const al = G.gevonden.map(g => g[0]), k = [0, 1, 2, 3, 4].find(k => !al.includes(k)); goedN(k); }); }
  $('dempAl').onclick = e => { e.currentTarget.blur(); dempAlle(); };
  addEventListener('pointerdown', () => { wakeAudio(); [0, 1, 2].forEach(i => { const v = $('v' + i); if (v.srcObject && v.paused) v.play().catch(() => { }); }); });
  const toets = e => {
    const a = e.target.ownerDocument?.activeElement; if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('vrD').open || /INPUT|SELECT|TEXTAREA/.test(a?.tagName) && a.type !== 'checkbox') return; wakeAudio();
    if (e.code === 'Space') { e.preventDefault(); a?.blur?.(); Rg.querySelector('#knoppen .knop:not(.licht)')?.click(); }
    if (e.code === 'KeyP') Rg.querySelector('#knoppen [data-k=pauze]')?.click(); if (e.code === 'KeyG') Rg.querySelector('#knoppen [data-k=goed]')?.click();
    if (e.code === 'KeyM') dempAlle();
    if (/^Digit[1-3]$/.test(e.code)) verberg(+e.code.at(-1) - 1);
  };
  addEventListener('keydown', toets); addEventListener('click', wakeAudio);   // iPhones geven geluid pas vrij bij een klik

  /* ---------- de knoppen in een los venster ---------- */
  let venster = null;
  const terugHalen = () => { if (Rg.ownerDocument !== document) $('zaal').append(Rg); venster = null; $('openRegie').hidden = false; };
  window.drerrieRegie = w => {
    if (venster && venster !== w && !venster.closed) return; venster = w; w.document.body.append(Rg); $('openRegie').hidden = true;
    w.addEventListener('keydown', toets); w.addEventListener('pointerdown', wakeAudio); w.addEventListener('pagehide', () => { if (venster === w) terugHalen(); });
  };
  setInterval(() => { if (venster?.closed) terugHalen(); }, 1000);
  function openRegie() {
    if (venster && !venster.closed) return venster.focus(); const p = ls.get('drerrie.venster') || {}, b = p.w > 300 ? p.w : Math.min(960, screen.availWidth), h = p.h > 300 ? p.h : Math.min(900, screen.availHeight - 60);
    let w = null; try { w = window.open('regie.html', 'drerrie-regie', `popup,width=${b},height=${h},left=${p.x ?? (screen.availLeft || 0) + 20},top=${p.y ?? (screen.availTop || 0) + 20}`); } catch { }
    if (!w) meld('Je browser hield het regievenster tegen. Sta pop-ups toe voor deze site en klik rechtsonder in beeld op Open het regievenster.');
  }
  $('openRegie').onclick = e => { e.currentTarget.blur(); openRegie(); };
  $('volledig').onclick = e => { e.currentTarget.blur(); volScherm(true); };
  document.addEventListener('fullscreenchange', () => { $('volledig').textContent = document.fullscreenElement ? 'Klein scherm' : 'Volledig scherm'; });

  const MODI = [['spel', 'Spel'], ['cams', "Camera's"], ['host', 'Alleen ik']]; let modus = 'spel';
  function zetModus(m) { modus = m; $('stage').dataset.m = m; for (const b of $('modi').children) b.setAttribute('aria-pressed', b.dataset.m === m); }
  $('modi').replaceChildren(...MODI.map(([m, t]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.m = m; b.textContent = t; b.onclick = () => { zetModus(m); b.blur(); }; return b; })); zetModus('spel');

  let tel; window.drerrieBeeld = () => ({ S: beeld(), modus, nabil: stream, pN: $('pNabil').hidden ? '' : $('pNabil').textContent, sp: G.stoel.map(p => p && R[p.uid]?.stream || null) });
  function openTel(stil) {
    if (tel && !tel.closed) { tel.focus(); return true; }
    const h = Math.min(960, screen.availHeight - 80), w = Math.round(h * 9 / 16);
    const van = stil ? window : Rg.ownerDocument.defaultView || window;   // een pop-up mag alleen vanuit het venster waarin geklikt is
    tel = van.open(new URL('?tel=1&v=47', location.origin + location.pathname), 'drerrie-tel', `popup,width=${w},height=${h},left=${Math.max(0, (screen.availLeft || 0) + screen.availWidth - w - 20)},top=${(screen.availTop || 0) + 10}`);
    if (!tel && !stil) meld('Je browser hield de telefoonversie tegen. Sta pop-ups toe voor deze site en probeer het opnieuw.'); return !!tel;
  }
  $('telKnop').onclick = () => { ls.set('milli.telOok', true); openTel(); };

  /* ---------- cadeau voor de winnaar ---------- */
  function vraagCadeau() { $('cadEerder').replaceChildren(...(ls.get('milli.cadeaus') || []).map(c => new Option(c))); $('cadWie').textContent = 'Wat heeft ' + sp(G.win).naam + ' gewonnen?'; $('cadWat').value = ''; $('cadeau').hidden = false; $('cadWat').focus(); }
  $('cadNiet').onclick = () => { $('cadeau').hidden = true; G.prijs = null; bij(); };
  $('cadeau').onsubmit = async e => {
    e.preventDefault(); const p = $('cadWat').value.trim(), g = G, w = sp(G.win); if (!p || !w || geeft) return $('cadWat').focus(); geeft = true;
    try { await spel.geefCadeau(g.id, w.uid, w.naam, p); g.prijs = p; $('cadeau').hidden = true; ls.set('milli.cadeaus', [p, ...(ls.get('milli.cadeaus') || []).filter(x => x !== p)].slice(0, 12)); }
    catch (err) { console.error(err); meld('Het cadeau is niet opgeslagen. Probeer het opnieuw.'); } geeft = false; bij();
  };

  /* ---------- tekenen ---------- */
  const knop = (t, f, c = '', k) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'knop s ' + c; x.textContent = t; x.onclick = () => { x.blur(); f(); }; if (k) x.dataset.k = k; return x; };
  function rij() {
    queue.forEach(x => zend(x.conn, { t: 'queue', bezig: G.fase !== 'intro', dag: G.afval?.uid === x.uid && G.fase !== 'intro' }));
    $('wTel').textContent = 'In de wachtkamer: ' + queue.length; const kan = G.fase === 'intro' && G.stoel.some(p => !p);
    $('rijen').replaceChildren(...queue.map(x => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = x.naam; li.append(s); if (kan) li.append(knop('Zet in het spel', () => zitten(x))); return li; }));
    const uit = spelers.filter(p => stoelVan(p.uid) < 0 && !queue.some(x => x.uid === p.uid)).map(p => p.username);
    $('nogUit').textContent = stuk && !queue.length ? stuk + ' kan geen verbinding maken. Check in Wie wil een Millie bij Verbinding instellen.' : uit.length ? 'Nog geen camera aan: ' + uit.slice(0, 8).join(', ') + (uit.length > 8 ? ` en ${uit.length - 8} anderen` : '') : '';
    knoppen();
  }
  function teken() {
    if (!S) zetS(beeld()); drawStudio();
    G.stoel.forEach((p, i) => { const v = $('v' + i); film(v, p && R[p.uid]?.stream || null); v.muted = !!(p?.dicht || p?.stil); });
    const a = alleStil(); $('micAlle').hidden = !echte().length; $('micAlle').classList.toggle('uit', a); $('micAlle').ariaLabel = $('dempAl').textContent = a ? 'Iedereen weer laten praten' : 'Iedereen dempen'; $('dempAl').hidden = !echte().length;
    $('stVr').textContent = `${bank.r1.length} vragen, ${bank.r2.length} puzzels en ${bank.r3.length} finalevragen. Nieuwe spellen over: ${Math.min(Math.floor(vrij('r1').length / C.vragen), Math.floor(vrij('r2').length / C.puzzels), Math.floor(vrij('r3').length / 6))}`;
    knoppen(); tekenSp();
  }
  let kK = '';
  function knoppen() {
    const L = [], b = (...a) => L.push(a), n = G.stoel.filter(Boolean).length, f = G.fase, w = i => sp(i)?.naam;
    let t = 'Regie', uitleg = '';
    if (f === 'intro') { if (n >= 2) b(n === 3 ? 'Start het spel' : 'Start met 2 spelers', () => { doe(opening); rij(); }, n === 3 ? '' : 'licht'); else uitleg = queue.length ? 'Zet spelers in het spel. Jullie kunnen dan meteen praten.' : 'Wachten tot spelers hun camera aanzetten…'; if (n < 3) b('Testspeler erbij', () => zitten({ uid: 'test' + Date.now(), naam: 'Testspeler ' + (n + 1), test: true }), 'licht'); }
    if (f === 'open') { t = 'De opening'; uitleg = 'Daarna begint ronde 1 vanzelf.'; b('Sla de opening over', () => doe(ronde1), 'licht'); }
    if (/^r\di$/.test(f)) { t = f === 'r1i' ? 'Ronde 1' : f === 'r2i' ? 'Ronde 2' : 'Finale'; b(f === 'r3i' ? 'Begin de finale' : 'Begin ' + t.toLowerCase(), () => doe(() => begin(f.slice(0, 2)))); }
    if (ronde()) {
      t = f === 'r1' ? `Vraag ${G.qi + 1} van ${G.lijst.length}` : f === 'r2' ? `Puzzel ${G.qi + 1} van ${G.lijst.length}` : 'Finale';
      if (G.klaar) b(G.qi + 1 < G.lijst.length || f === 'r3' ? (f === 'r2' ? 'Volgende puzzel' : 'Volgende vraag') : f === 'r1' ? 'Naar ronde 2' : 'Naar de uitslag', () => doe(volgende));
      else {
        uitleg = daar(G.beurt) ? w(G.beurt) + ' is aan de beurt' : w(G.beurt) + ' is weg. De klok staat stil.';
        if (f === 'r1' || sp(G.beurt).test) b('Reken goed', rekenGoed, 'licht', 'goed'); b('Pas voor ' + w(G.beurt), () => doe(() => door('pas')), 'licht'); b(G.pauze ? 'Klok weer aan' : 'Klok op pauze', () => doe(() => { G.pauze = !G.pauze; }), G.pauze ? '' : 'licht', 'pauze');
      }
      if (f === 'r1') G.pogingen.forEach((p, k) => { if (!p.ok) b(`“${p.tekst}” van ${w(p.i)} toch goed`, () => doe(() => { p.ok = true; goed1(p.i); }), 'licht'); });
    }
    if (f === 'uit') { t = 'Einde van ronde 2'; const m = mee(), l = laagste(m), gelijk = m.filter(i => Math.ceil(sp(i).t) === Math.ceil(sp(l).t)); if (gelijk.length > 1) { uitleg = 'Gelijkspel! Jij kiest wie eruit gaat.'; gelijk.forEach(i => b(w(i) + ' valt af', () => doe(() => valAf(i)), 'licht')); } else b('Laat zien wie eruit gaat', () => doe(() => valAf(l))); }
    if (f === 'zoek') { t = 'Spannend…'; } if (f === 'dag') { t = 'Afscheid'; b('Zwaai ' + w(G.eruit) + ' uit', () => doe(uitzwaaien)); } if (f === 'weg') t = 'Dag ' + w(G.eruit) + '!';
    if (f === 'einde') { t = w(G.win) + ' wint!'; if (G.prijs === undefined && (DEMO || !sp(G.win).test)) b('Geef een cadeau', vraagCadeau); b('Nieuwe spelers', () => nieuw(false), G.prijs === undefined && (DEMO || !sp(G.win).test) ? 'licht' : ''); b('Zelfde spelers opnieuw', () => nieuw(true), 'licht'); }
    if (!['intro', 'einde'].includes(f)) b(weg ? 'Zeker weten?' : 'Stop dit spel', () => { if (weg) { weg = false; nieuw(false); } else { weg = true; knoppen(); setTimeout(() => { weg = false; knoppen(); }, 4000); } }, 'licht');
    $('regT').textContent = t; const k = JSON.stringify([uitleg, L.map(x => [x[0], x[2]]), G.nr, G.id, f, G.beurt]); if (k === kK) return; kK = k;
    const u = document.createElement('b'); u.textContent = uitleg; $('knoppen').replaceChildren(...(uitleg ? [u] : []), ...L.map(a => knop(...a)));
  }
  let sK = '';
  function tekenSp() {
    const k = JSON.stringify([G.stoel.map(p => p && [p.uid, p.dicht]), G.fase === 'intro']); if (k === sK) return; sK = k;
    $('spLijst').replaceChildren(...G.stoel.flatMap((p, i) => { if (!p) return []; const d = document.createElement('div'), n = document.createElement('b'); n.textContent = (i + 1) + '. ' + p.naam; d.append(n); d.style.setProperty('--k', KLEUR[i]);
      if (G.fase === 'intro') d.append(knop('Eruit', () => opstaan(i), 'licht')); else if (G.fase !== 'einde') d.append(knop('-10', () => doe(() => { sp(i).t = Math.max(1, sp(i).t - 10); }), 'licht'), knop('+10', () => doe(() => { sp(i).t += 10; }), 'licht'));
      if (!p.test) d.append(knop(p.dicht ? 'Toon' : 'Verberg', () => verberg(i), p.dicht ? 'rood' : 'licht')); return [d]; }));
  }

  /* ---------- Twitch-chat in beeld (anoniem, alleen lezen) ---------- */
  function chatRegel(wie, tekst, tag) {
    const d = document.createElement('p'), b = document.createElement('b'); d.dataset.u = wie; d.dataset.id = tag.id || '';
    b.textContent = (tag['display-name'] || wie) + ': '; b.style.setProperty('--k', /^#[0-9a-f]{6}$/i.test(tag.color) ? tag.color : ['#ff8a1f', '#ffc64a', '#ff6b6b', '#6be0a0', '#7ab8ff', '#d79bff'][[...wie].reduce((a, c) => a + c.charCodeAt(0), 0) % 6]); d.append(b);
    const t = [...tekst.replace(/^\u0001ACTION (.*)\u0001$/, '$1')], em = [];
    for (const x of (tag.emotes || '').split('/')) { const [id, p] = x.split(':'); for (const q of (p || '').split(',')) { const [i, j] = q.split('-').map(Number); if (/^\w+$/.test(id) && j >= i) em.push([i, j, id]); } }
    let n = 0; for (const [i, j, id] of em.sort((a, c) => a[0] - c[0])) { if (i < n) continue; d.append(t.slice(n, i).join('')); const im = new Image(); im.src = `https://static-cdn.jtvnw.net/emoticons/v2/${id}/default/dark/2.0`; im.alt = t.slice(i, j + 1).join(''); d.append(im); n = j + 1; }
    d.append(t.slice(n).join('')); $('chatIn').append(d); while ($('chatIn').children.length > 40) $('chatIn').firstChild.remove();
  }
  function chat() {
    const w = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
    w.onopen = () => { w.send('CAP REQ :twitch.tv/tags twitch.tv/commands'); w.send('NICK justinfan' + (10000 + rnd(80000))); w.send('JOIN #' + C.channel); };
    w.onmessage = e => { for (const ruw of String(e.data).split('\r\n')) {
      const sp = ruw[0] === '@' ? ruw.indexOf(' ') : -1, r = ruw.slice(sp + 1), tag = {};
      if (sp > 0) for (const x of ruw.slice(1, sp).split(';')) { const i = x.indexOf('='); tag[x.slice(0, i)] = x.slice(i + 1); }
      if (r.startsWith('PING')) w.send('PONG' + r.slice(4));
      else if (/^\S+ CLEARCHAT /.test(r)) { const u = / :(\w+)$/.exec(r)?.[1]; for (const d of [...$('chatIn').children]) if (!u || d.dataset.u === u) d.remove(); }
      else if (/^\S+ CLEARMSG /.test(r)) { for (const d of [...$('chatIn').children]) if (d.dataset.id === tag['target-msg-id']) d.remove(); }
      else if (/ (366|ROOMSTATE|JOIN) /.test(r) && !r.includes('PRIVMSG')) st('stChat', true, 'Chat verbonden');
      else { const m = /^:(\w+)!\S+ PRIVMSG #\S+ :(.*)$/.exec(r); if (m) chatRegel(m[1], m[2], tag); }
    } };
    w.onclose = () => { st('stChat', false, 'Chat niet verbonden'); setTimeout(chat, 4000); };
  }

  /* ---------- vragenlijst aanpassen ---------- */
  $('vrOpen').onclick = () => { $('t1').value = tekst.r1; $('t2').value = tekst.r2; $('t3').value = tekst.r3; $('vrFout').hidden = true; $('vrD').showModal(); };
  $('vrOk').onclick = async () => {
    const t = { r1: $('t1').value, r2: $('t2').value, r3: $('t3').value, versie: tekst.versie }, f = m => { $('vrFout').textContent = m; $('vrFout').hidden = false; };
    for (const [r, n] of [['r1', 'ronde 1'], ['r2', 'ronde 2'], ['r3', 'de finale']]) { const slecht = t[r].split('\n').filter(l => l.trim() && !LEES[r](l).length); if (slecht.length) return f(`Deze regel van ${n} klopt niet: ${slecht[0].slice(0, 120)}`); }
    const b = maakBank(t); if (!b) return f('Elke ronde heeft minstens één vraag nodig.');
    try { await spel.zetInstelling('drerrie', t); tekst = t; bank = b; teken(); $('vrD').close(); meld('De vragenlijst is opgeslagen.'); } catch (e) { console.error(e); f('Opslaan lukte niet. Probeer het opnieuw.'); }
  };

  /* ---------- het 3D-beeld achter alles ---------- */
  async function bouwZaal() {
    try {
      $('laadBalk').hidden = false; const stap = q => { $('laadBalk').value = q; return new Promise(r => setTimeout(r, 16)); }; await stap(.1);
      const [{ Zaal }, { tijd }] = await Promise.all([import('./wereld/zaal.js?v=47'), import('./wereld/kern.js?v=47')]); await stap(.45);
      const doek = $('beeld3d'), z = new Zaal(doek), p = z.p; let scherp = 1; p.pr = 1; z.maat(480, 270); await stap(.6);
      // alles één keer klein tekenen, dan hapert er straks geen filmpje
      const L = ['open', 'r1i', 'r2i', 'r3i', 'weg', 'einde']; for (let i = 0; i < L.length; i++) { z.speel(L[i], { i: i % 3, wie: [0, 1, 2] }); for (const d of [.3, 1.4, 1]) { tijd.nu += d; z.update(d); } await stap(.6 + .06 * (i + 1)); } z.rust('spel');
      const maat = () => { const r = $('stage').getBoundingClientRect(); if (r.width < 40) return; p.pr = Math.min(devicePixelRatio || 1, 1920 / r.width, 2) * scherp; z.maat(Math.round(r.width), Math.round(r.height)); }; new ResizeObserver(maat).observe($('stage'));
      let vorig = performance.now(), n = 0, som = 0;
      const lus = nu => {
        requestAnimationFrame(lus); const d = nu - vorig, snel = z.film && z.f0 < 6; if (!snel && d < 31 || d < 12) return; vorig = nu;   // rustig beeld: 30 keer per seconde is genoeg, dan blijft er kracht over voor de camera's
        const dt = Math.min(snel ? 1 : .06, d / 1000); tijd.nu += dt; z.update(dt);
        if (d < 400) { som += d; if (++n >= 45) { if (som / n > 48 && scherp > .5) { scherp *= .75; maat(); } n = som = 0; } }
      };
      requestAnimationFrame(lus); ZAAL = z; doek.hidden = false; await stap(1); window.drerrieZaal = z;
    } catch (e) { console.error('3D:', e); $('beeld3d').hidden = true; ZAAL = null; haalFilms(); meld('Het 3D-beeld kon niet laden. Het spel werkt gewoon, met een vaste achtergrond.'); }
  }

  /* ---------- proefversie (?demo): speler 1 speel je zelf in het kader, de andere twee speelt de computer ---------- */
  function proef() {
    document.body.classList.add('demo'); for (const id of ['proef', 'popH', 'tabs', 'proefK']) $(id).hidden = false; for (const id of ['telKnop', 'camInst', 'vrInst', 'openRegie', 'plekChat']) $(id).hidden = true; $('chatAan').closest('label').hidden = true; Rg.querySelector('.sts').hidden = true;
    const NAAM = ['Appie', 'Samira', 'Moes'], smal = matchMedia('(max-width:900px)'), F = $('proefF'); NAAM.forEach((naam, i) => zitten({ uid: 'test' + i, naam, test: true })); $('vanzelf').checked = smal.matches;
    // Op een telefoon zie je de stream of het scherm van de speler, op een computer allebei
    const tab = t => { document.body.classList.toggle('tabT', t); $('tabT').setAttribute('aria-selected', t); $('tabS').setAttribute('aria-selected', !t); scrollTo(0, 0); }; $('tabS').onclick = () => tab(false); $('tabT').onclick = () => tab(true);
    // Meteen naar een moment springen
    const spring = wat => { clearTimeout(afT); $('cadeau').hidden = true; doe(() => {
      NAAM.forEach((naam, i) => { G.stoel[i] = { uid: 'test' + i, naam, t: [74, 41, 88][i], test: true }; }); Object.assign(G, { beurt: -1, vanaf: null, straks: 0, klaar: false, pauze: false, sel: [], gepast: [], gevonden: [], pog: null, eruit: -1, afval: null, win: -1, prijs: undefined, slot: undefined });
      if (wat === 'open') return opening(); if (wat === 'r2i') { G.fase = 'r2i'; return fx('intro'); } if (wat === 'uit') { G.fase = 'uit'; return fx('vraag'); }
      G.eruit = 1; G.afval = { uid: 'test1', naam: NAAM[1], test: true }; G.stoel[1] = null; if (wat === 'r3i') { G.fase = 'r3i'; return fx('intro'); } sp(2).t = 0; G.slot = { w: 'Snor', o: 'Professor Drerrie' }; wint(0);
    }); rij(); };
    $('sprong').replaceChildren(...[['open', 'De opening'], ['r2i', 'De puzzel'], ['uit', 'Wie valt af?'], ['r3i', 'De finale'], ['einde', 'De winnaar']].map(([k, t]) => knop(t, () => { wakeAudio(); spring(k); }, 'licht')));
    let klaar = false, oud = '', wacht = 0, nr = '', stil = '', sinds = 0; const naarKader = () => { if (klaar) F.contentWindow.postMessage({ drerrie: { t: 'S', S: beeld(0) } }, '*'); };
    addEventListener('message', e => { if (e.source !== F.contentWindow || !e.data?.drerrie) return; if (e.data.drerrie.t === 'klaar') { klaar = true; return naarKader(); } zet(0, e.data.drerrie); }); F.src = '?demo&speler';
    setInterval(() => {
      const b = beeld(0), k = JSON.stringify([b.fase, b.beurt, b.klaar, b.pauze, b.nr, b.v, b.sel, b.gepast, b.pog, b.hart, b.fx?.n, b.volgt, b.prijs, b.klok.run, b.vol, b.sp.map((p, i) => p && [p.naam, b.klok.run && b.beurt === i ? 0 : p.t])]); if (k !== oud) { oud = k; naarKader(); }
      const zelf = !smal.matches || document.body.classList.contains('tabT'); $('tabT').classList.toggle('stip', bezig() && G.beurt === 0 && !zelf);
      // de computer als host: drukt na een tijdje zelf op de oranje knop
      const st = [G.fase, G.klaar, G.nr, filmN].join(); if (st !== stil) { stil = st; sinds = Date.now(); }
      if ($('vanzelf').checked && !filmN && !bezig() && !['intro', 'open', 'zoek', 'weg', 'einde'].includes(G.fase) && Date.now() - sinds > (G.klaar ? 3000 : 5000)) { stil = ''; return ($('knoppen').querySelector('.knop:not(.licht)') || $('knoppen').querySelector('.knop'))?.click(); }
      if (!bezig() || G.beurt < (zelf ? 1 : 0) || G.pauze || !G.vanaf) return; const nu = [G.nr, G.beurt, G.gevonden.length, G.pogingen?.length].join(); if (nu !== nr) { nr = nu; wacht = Date.now() + 1800 + rnd(3200); } if (Date.now() < wacht) return; nr = '';
      const i = G.beurt, x = G.lijst[G.qi], q = G.nr, goed = rnd(100) < 62; if (!goed) return zet(i, rnd(2) && G.fase !== 'r2' ? { t: 'antw', v: ['Geen idee', 'Een walrus?', 'Banaan', 'Mijn oma'][rnd(4)], q } : { t: 'pas', q });
      if (G.fase === 'r1') return zet(i, { t: 'antw', v: x.a[0], q }); const al = G.gevonden.map(g => g[0]), vrij = (G.fase === 'r2' ? [0, 1, 2] : [0, 1, 2, 3, 4]).filter(k => !al.includes(k)), g = vrij[rnd(vrij.length)];
      zet(i, G.fase === 'r2' ? { t: 'sel', w: G.groep.map((y, j) => y === g ? j : -1).filter(j => j >= 0), q } : { t: 'antw', v: x.a[g][0], q });
    }, 250);
    bij();
  }

  /* ---------- openen ---------- */
  const toon = id => { for (const x of ['laden', 'ipKeus', 'klaarK', 'formH']) $(x).hidden = x !== id; };
  const [vr, geb, inst] = await Promise.all([spel.leesInstelling('drerrie'), spel.leesInstelling('drerrieGebruikt').catch(() => null), spel.leesInstelling('turn').catch(() => null)]);
  tekst = vr; bank = vr && maakBank(vr); (geb?.h || '').split(' ').filter(Boolean).forEach(c => used.add(c));
  const VERSIE = 3;
  if (bank && (vr.versie || 1) < VERSIE) try {
    const t = nieuweLijst(vr, await open(['r1', 'r2', 'r3'].map(r => [r, vr[r].replace(/\r/g, '').trim()]))); tekst = t; bank = maakBank(t);
    await spel.zetInstelling('drerrie', t).catch(e => console.error('De nieuwe vragen zijn nog niet opgeslagen', e));
  } catch (e) { console.warn('Nieuwe vragen vragen om de regiecode', e); }
  if (!bank || (tekst.versie || 1) < VERSIE) {
    toon('formH'); if (bank) $('formHt').textContent = 'Er zijn nieuwe vragen';
    await new Promise(ok => { $('formH').onsubmit = async e => {
      e.preventDefault(); $('foutH').hidden = true; $('meeH').disabled = true; let t;
      try { const n = await metCode($('pw').value); t = bank ? nieuweLijst(tekst, n) : { r1: n.r1, r2: n.r2, r3: n.r3, versie: n.versie }; await spel.zetInstelling('drerrie', t); tekst = t; bank = maakBank(t); ok(); }
      catch (err) { console.error(err); $('foutH').textContent = t ? 'Opslaan lukte niet. Probeer het opnieuw.' : 'Deze regiecode klopt niet.'; $('foutH').hidden = false; }
      $('meeH').disabled = false;
    }; });
  }
  const turns = DEMO ? [] : inst?.lijst || (inst?.tn && inst.tu ? [{ naam: 'Metered', krap: true, tn: inst.tn, tw: inst.tw, tu: inst.tu }] : []);
  if (!DEMO && !turns.length && !ls.get('milli.zonderIp')) { toon('ipKeus'); await new Promise(ok => { $('ipZo').onclick = () => { ls.set('milli.zonderIp', true); ok(); }; }); }
  const mobiel = matchMedia('(pointer:coarse)').matches; $('telOok').closest('label').hidden = $('telKnop').hidden = mobiel; $('telOok').checked = !mobiel && ls.get('milli.telOok') !== false;
  if (!DEMO) G = ss.get(SK) || G;
  // Deze klik is ook nodig om het geluid van de spelers te mogen doorgeven en om de losse vensters te mogen openen
  if (!DEMO) await new Promise(ok => { toon('klaarK'); $('kOpen').focus(); $('klaarK').onsubmit = e => { e.preventDefault(); wakeAudio(); if (!mobiel) { openRegie(); ls.set('milli.telOok', $('telOok').checked); if ($('telOok').checked) openTel(true); } ok(); }; });
  toon('laden'); $('ladenT').textContent = 'De denkzaal wordt opgebouwd…'; if (mobiel) haalFilms(); else await bouwZaal();   // op een telefoon of tablet geen zwaar 3D-beeld, maar de opgenomen filmpjes
  G.vanaf = null; if (G.fase === 'open') G.fase = 'r1i'; if (G.fase === 'zoek') G.fase = 'dag'; if (bezig()) G.pauze = true;   // na verversen staat de klok stil tot Nabil hem weer aanzet
  $('vNabil').muted = true; $('vNabil').classList.add('spiegel'); $('start').hidden = true; $('zaal').hidden = $('regie').hidden = $('hoek').hidden = false; wakeAudio();
  $('stage').classList.add('hst'); zetStaand(); $('plekChat').hidden = false;
  $('chatAan').checked = ls.get('milli.chat') !== false; const cz = () => { $('plekChat').classList.toggle('leeg', !$('chatAan').checked); ls.set('milli.chat', $('chatAan').checked); }; $('chatAan').onchange = cz; cz();
  $('volM').value = volume.m; $('volE').value = volume.e; $('volM').oninput = $('volE').oninput = () => { zetVolume(+$('volM').value, +$('volE').value); bij(); }; $('volM').onchange = $('volE').onchange = e => e.target.blur();
  if (DEMO) return proef();
  bij(); if (G.fase === 'weg') vertrek(); if (!mobiel && $('telOok').checked && !tel) meld('Je browser hield de telefoonversie tegen. Klik op Telefoonversie voor TikTok openen.'); spel.spelers(l => { spelers = l; koppel(); rij(); }); spel.zetten(l => { zetten = l; koppel(); rij(); }); chat(); pakCam().catch(camStuk);

  // Tussenserver die Nabils IP-adres verbergt: dezelfde instellingen als Wie wil een Millie
  const ijs = t => ({ iceServers: [{ urls: t.tu.split(' '), username: t.tn, credential: t.tw }], iceTransportPolicy: 'relay' });
  async function relayOk(config) { let ok = false, pc; try { pc = new RTCPeerConnection(config); pc.createDataChannel('t'); await new Promise(async r => { setTimeout(r, 10000); pc.onicecandidate = e => { if (e.candidate?.candidate.includes('typ relay')) { ok = true; r(); } }; await pc.setLocalDescription(await pc.createOffer()); }); } catch (e) { console.error(e); } pc?.close(); return ok; }
  let turn = null;
  if (turns.length) { const ok = await Promise.all(turns.map(t => relayOk(ijs(t)))), w = turns.filter((t, i) => ok[i]); turn = w.find(t => !t.krap) || w[0] || null; krap = !!turn?.krap; }
  if (!turns.length) st('stIp', null, 'IP-adres niet verborgen');
  else { st('stIp', !!turn, turn ? 'IP-adres verborgen via ' + turn.naam : 'Tussenserver onbereikbaar'); if (!turn) meld('Spelers kunnen nu niet verbinden. Je gratis data is waarschijnlijk op. Check in Wie wil een Millie bij Verbinding instellen.'); else if (krap) meld('Let op: je speelt op het kleine gratis plan van ' + turn.naam + '. Met drie camera\'s is dat snel op. Stel in Wie wil een Millie ExpressTURN in.'); }
  start(turn || turns[0] ? ijs(turn || turns[0]) : { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] });
  addEventListener('beforeunload', e => { if (!['intro', 'einde'].includes(G.fase)) e.preventDefault(); });
}
