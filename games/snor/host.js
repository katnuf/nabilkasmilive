// Kant van Nabil: zet spelers op een stoel, laat het spel lopen en geeft ieders geluid door.
// Alles loopt via Nabil: spelers horen elkaar, maar krijgen nooit elkaars IP-adres of elkaars geheime info.
// Wie de snor is, staat alleen in het geheugen (regel.S) en komt pas bij de onthulling in beeld.
const el = id => document.getElementById(id);
export default async function (spel) {
  const C = SNOR, SK = 'snor.game.' + spel.sid;
  const kast = o => ({ get: k => { try { return JSON.parse(o.getItem(k)); } catch { return null; } }, set: (k, v) => { try { o.setItem(k, JSON.stringify(v)); } catch { } } });
  const ss = kast(sessionStorage), ls = kast(localStorage);
  const kans = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 2 ** 32; };
  const st = (id, ok, t) => { el(id).className = 'st ' + (ok === null ? '' : ok ? 'ja' : 'nee'); el(id).textContent = t; };
  const leeg = () => ({ id: Date.now(), stoel: [], prijs: {} });
  const oud = ss.get(SK);
  let G = oud?.G || leeg(), vuil = true, stream = null, peer, spelers = [], zetten = [], conns = new Set(), queue = [], R = {}, stuk = null, turn = null, krap = false, zeker = null, geeft = false;

  /* ---------- het spel zelf ---------- */
  const regel = maakSpel({ inhoud: INHOUD, kans, wijzig: () => { vuil = true; }, S: oud?.S || null }), fase = () => regel.S.fase, lobby = () => fase() === 'lobby';
  if (!oud) { const i = ls.get('snor.inst'), g = ls.get('snor.gehad'); regel.S.inst = { ...regel.S.inst, overleg: C.overleg, test: C.test, ...i }; const oudste = ['kluis', 'doolhof', 'tekenen', 'toren', 'schatting', 'volgorde', 'klok']; if (i?.spellen) regel.S.inst.spellen = [...i.spellen, ...Object.keys(SPELLEN).filter(k => !(i.bekend || oudste).includes(k))]; if (g) Object.assign(regel.S, g); }
  const bots = maakBots(regel, () => G.stoel.map((p, i) => p.test ? 0 : i + 1).filter(Boolean), kans);
  let bewaard = 0;
  setInterval(() => { regel.tik(); if (!['lobby', 'finale'].includes(fase())) bots(); if (vuil) { vuil = false; stuur(); } if (Date.now() - bewaard > 1200) { bewaard = Date.now(); ss.set(SK, { G, S: regel.S }); } }, 50);

  const stand = p => ({ stil: p.stil || undefined, dicht: p.dicht || undefined, test: p.test || undefined, camUit: p.camUit || undefined, los: !p.test && !R[p.uid]?.conn || undefined });
  function beeld() {
    const b = regel.beeld(); b.spelers = lobby() ? G.stoel.map((p, i) => ({ id: i + 1, naam: p.naam, kleur: KLEUREN[i], uit: false, weg: false })) : b.spelers;
    b.spelers = b.spelers.map(p => ({ ...p, ...stand(G.stoel[p.id - 1]) })); return b;
  }
  // Een tekening groeit snel: stuur elke speler alleen de lijnen die er nieuw bij zijn
  function nieuweLijnen(r, v) {
    const g = v.game; if (!g?.lijn) return; const k = v.seq + '/' + g.b + '/' + g.rev, L = g.lijn; if (r.tek?.k !== k) r.tek = { k, n: 0, p: 0 };
    const T = r.tek, x = { k }, i = Math.max(0, T.n - 1), eind = L.at(-1)?.p.length || 0; delete g.lijn;
    if (L.length !== T.n || eind !== T.p) { if (T.n) { x.i = i; x.p = T.p; x.l = [{ k: L[i].k, p: L[i].p.slice(T.p) }, ...L.slice(i + 1)]; } else { x.i = 0; x.p = 0; x.l = L; } }
    T.n = L.length; T.p = eind; g.erbij = x;
  }
  function stuur() {
    // wie roept, licht op in de studio, maar niet op de telefoons
    V = beeld(); V.camG = camG; off = 0; zetPlek(); const dr = fase() === 'spel' && (regel.S.game.druk || regel.S.game.wie); if (dr) V.riep = { p: dr.p, n: dr.n }; studio(); cams(); beeldMaat(); maten();
    // iedereen krijgt hetzelfde beeld als de kijkers, plus alleen zijn eigen geheime info
    const sh = { d: design, k: knipN, a: animAan, i: introT, m: ikStil };
    G.stoel.forEach((p, i) => { const r = R[p.uid]; if (p.test || !r?.conn?.open) return; const v = lobby() ? { ...regel.beeld(), ik: { id: i + 1 } } : regel.voor(i + 1); v.spelers = V.spelers; v.camG = camG; v.sh = sh; if (v.game) v.game = { ...v.game }; nieuweLijnen(r, v); zend(r.conn, { t: 'V', v }); });
    el('st').classList.toggle('kies', !V.pauze && fase() === 'spel' || fase() === 'uitslag' && !V.uitslag?.klaar); if (kijkId) kijkRonde(); teken();
  }
  const bij = () => { vuil = true; };
  // Wie groot in beeld komt, stuurt even een scherper beeld: met wie we meekijken, wie geschoren is en iedereen die daarop reageert.
  // Voor de onthulling doen allebei de finalisten dat, zodat niemand eraan kan zien wie de snor is.
  function beeldMaat() {
    const f = fase(), weg = f === 'uitslag' && V.uitslag?.klaar ? V.uitslag.nu.p : null;
    G.stoel.forEach((p, i) => {
      const r = R[p.uid], id = i + 1, uit = regel.S.spelers[i]?.uit; if (!r?.conn?.open) return;
      const m = V.pauze ? camG === id ? scherp(r, krap ? [260, 360] : [1100, 640]) : maat(r) : lobby() ? maat(r) : f === 'finale' && !uit ? scherp(r, krap ? [260, 360] : [1300, 720]) : id === kijkId ? scherp(r, krap ? [260, 360] : [1100, 640]) : weg?.includes(id) ? scherp(r, krap ? [260, 360] : [1000, 640]) : weg && !uit && !krap ? scherp(r, [520, 420]) : maat(r), k = m.join();
      if (r.mk !== k) { r.mk = k; zend(r.conn, { t: 'maat', m }); }
    });
  }

  /* ---------- de plek: beginnen en eindigen in de kapsalon, en elke ronde ergens anders ---------- */
  let wissel = ls.get('snor.wissel') !== false && ls.get('snor.design') !== 'klassiek', hand = null, vast = ls.get('snor.design') || C.design;
  function plekVan(ronde) {
    const L = Object.keys(DESIGNS).filter(d => d !== 'klassiek' && d !== C.design); let z = G.id % 2147483647 || 1; const r = () => (z = z * 48271 % 2147483647) / 2147483647;
    for (let i = L.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L[ronde % L.length];
  }
  function zetPlek() {
    const f = fase(), k = ['lobby', 'rol', 'finale'].includes(f) ? f : 'r' + regel.S.ronde; if (hand && hand.k !== k) hand = null;
    const was = design; zetDesign(hand ? hand.id : !wissel ? vast : k[0] === 'r' && k !== 'rol' ? plekVan(regel.S.ronde) : C.design); if (design !== was) toonDesign();
    if (wissel && ['test', 'rol'].includes(f)) laadDecor(plekVan(regel.S.ronde + (f === 'test')));
  }
  const toonDesign = () => el('designs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === design));
  // Zelf kiezen geldt tot de volgende ronde. Klassiek, of wisselen uit: dan blijft het staan.
  function kiesDesign(id) { if (id === 'klassiek') { wissel = false; ls.set('snor.wissel', false); el('wissel').checked = false; } if (wissel) { const f = fase(); hand = { id, k: ['lobby', 'rol', 'finale'].includes(f) ? f : 'r' + regel.S.ronde }; } else { hand = null; vast = id; ls.set('snor.design', id); } zetPlek(); toonDesign(); bij(); }

  /* ---------- meekijken met een speler tijdens een spel ---------- */
  let kijkId = null, kijkL = {}, camG = null, ikStil = false;
  const getal_ = x => Number.isFinite(+x) ? +x : 0, netjes = l => ({ r: getal_(l.r) | 0, ...(l.v !== undefined && { v: Math.round(getal_(l.v)) }), vak: getal_(l.vak) | 0, k: getal_(l.k) | 0, ...(Array.isArray(l.n) && { n: [0, 1].map(i => Math.max(0, Math.min(100, getal_(l.n[i])))) }), ...(Array.isArray(l.d) && { d: [0, 1].map(i => Math.max(0, Math.min(1, getal_(l.d[i])))) }) });
  function kijkNaar(id) {
    if (id === kijkId) return; const zeg = (n, aan) => { const p = G.stoel[n - 1]; zend(p && R[p.uid]?.conn, { t: 'kijk', aan }); };
    if (kijkId) zeg(kijkId, false); kijkId = id; kijkL = {}; if (id) zeg(id, true); beeldMaat(); kijkRonde(); kK = ''; teken();
  }
  function kijkRonde() {
    if (kijkId && (fase() !== 'spel' || regel.S.pauze || regel.S.spelers[kijkId - 1]?.uit)) return kijkNaar(null);
    const v = kijkId && regel.meekijk(kijkId); if (!v || v.game.sub === 'toon') return toonKijk(null);   // bij een antwoord zien we even het grote scherm
    toonKijk({ v, l: kijkL }); const p = G.stoel[kijkId - 1]; film(el('kVid'), !p || p.dicht ? null : R[p.uid]?.stream || null); const t = p?.dicht ? 'Even verborgen' : p?.camUit ? 'Camera uit' : ''; el('kP').textContent = t; el('kP').hidden = !t;
  }
  setInterval(() => { if (kijkId) kijkRonde(); }, 90); setInterval(() => { const p = kijkId && G.stoel[kijkId - 1]; if (p) zend(R[p.uid]?.conn, { t: 'kijk', aan: true }); }, 5000);
  // Klik op een speler (of toets zijn nummer): tijdens een spel kijk je mee, bij de uitslag komt hij aan de beurt
  function kiesSpeler(id) { if (regel.S.pauze) { camG = camG === id || id && !V?.spelers[id - 1] ? null : id; return bij(); } const p = regel.S.spelers[id - 1]; if (!p || p.uit) return; if (fase() === 'spel') kijkNaar(id === kijkId ? null : id); if (fase() === 'uitslag') regel.host({ t: 'wie', id }); }
  function volgende(d) { const a = regel.S.spelers.filter(p => !p.uit).map(p => p.id); if (a.length) kijkNaar(a[(a.indexOf(kijkId) + d + a.length) % a.length]); }

  /* ---------- verbinding ---------- */
  const zend = (c, m) => { if (c?.open) c.send(m); };
  let peerT; function start(config) {
    peer = new Peer({ ...C.broker, config });
    peer.on('open', id => { st('stNet', true, 'Online'); spel.zetStand({ peer: id }).catch(e => { console.error(e); st('stNet', false, 'Lobby onbereikbaar'); meld('Spelers kunnen je niet vinden. Ververs de pagina.'); }); });
    peer.on('disconnected', () => { st('stNet', false, 'Opnieuw verbinden…'); setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
    peer.on('error', e => { console.warn('Peer:', e.type); if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { st('stNet', false, 'Spelserver onbereikbaar'); } if (peer.destroyed) { clearTimeout(peerT); peerT = setTimeout(() => start(config), 3000); } });
    peer.on('connection', c => {
      conns.add(c); c.seen = Date.now();
      c.on('data', m => { if (m && typeof m === 'object') try { bericht(c, m); } catch (e) { console.warn('Bericht:', e); } });
      setTimeout(() => { if (conns.has(c) && !c.open) { const p = vanWie(c); if (p) { stuk = p.username; rij(); } } }, 9000); c.on('open', () => { if (stuk) { stuk = null; rij(); } });
      c.on('close', () => los(c)); c.on('error', () => los(c));
      setTimeout(() => { if (!c.uid) { c.close(); conns.delete(c); } }, 30000);
    });
  }
  const vanWie = c => { const z = zetten.find(z => z.type === 'peer' && z.value === c.peer); return z && spelers.find(p => p.uid === z.uid); };
  const stoelVan = uid => G.stoel.findIndex(p => p.uid === uid);
  // Een verbinding hoort bij een account als die speler (ingelogd en geaccepteerd) zelf dit adres heeft doorgegeven.
  function koppel() {
    for (const c of conns) if (!c.uid) { const p = vanWie(c); if (p) { c.uid = p.uid; if (c.wil) binnen(c); } }
    for (const c of conns) if (c.uid && !spelers.some(p => p.uid === c.uid)) { zend(c, { t: 'weg' }); const i = stoelVan(c.uid); if (i >= 0 && lobby()) G.stoel.splice(i, 1); setTimeout(() => c.close(), 400); }
  }
  function binnen(c) {
    const naam = String(spelers.find(p => p.uid === c.uid)?.username || 'Speler').slice(0, 20), i = stoelVan(c.uid);
    if (i >= 0) { const r = R[c.uid] ||= {}; if (r.conn && r.conn !== c) { const o = r.conn; r.conn = null; o.close(); } r.conn = c; r.tek = null; r.mk = null; G.stoel[i].camUit = false; zend(c, moz.stand()); if (lobby()) zend(c, { t: 'stoel', n: G.stoel.length }); log(c.uid, 'terug'); if (!(c.media && r.stream && r.call?.peerConnection?.connectionState === 'connected')) bel(c.uid); return bij(); }
    const oud = queue.find(x => x.uid === c.uid);
    if (oud) { if (oud.conn !== c) { const o = oud.conn; oud.conn = c; o.close(); } } else queue.push({ conn: c, uid: c.uid, naam });
    rij();
  }
  function los(c) {
    conns.delete(c); const n = queue.length; queue = queue.filter(x => x.conn !== c); if (n !== queue.length) rij();
    const r = R[c.uid]; if (r?.conn === c) { log(c.uid, 'weg'); r.conn = null; if (r.call?.peerConnection?.connectionState !== 'connected') r.stream = null; else setTimeout(() => { if (!r.conn) { r.stream = null; mengen(); bij(); } }, 9000); mengen(); bij(); }
  }
  function bericht(c, m) {
    c.seen = Date.now();
    if (m.t === 'join') { c.wil = true; c.media = !!m.media; c.wat = String(m.wat || '').slice(0, 160); if (c.uid) binnen(c); else koppel(); return; }
    const i = c.uid ? stoelVan(c.uid) : -1, r = R[c.uid]; if (i < 0 || r?.conn !== c) return;
    if (m.t === 'cam') { G.stoel[i].camUit = !m.ok; if (m.ok && !m.zelfde) bel(c.uid); return bij(); }
    if (m.t === 'alles') { r.tek = null; return bij(); }
    if (m.t === 'live') { if (i + 1 === kijkId && m.l && typeof m.l === 'object') kijkL = netjes(m.l); return; }
    if (m.t === 'doe' && m.a && typeof m.a === 'object') regel.doe(i + 1, m.a);
  }
  setInterval(() => {
    const nu = Date.now();
    for (const x of queue) { zend(x.conn, { t: 'hi' }); if (nu - (x.conn.seen || nu) > 75000) x.conn.close(); }
    for (const p of G.stoel) { const c = R[p.uid]?.conn; if (c) { zend(c, { t: 'hi' }); if (nu - (c.seen || nu) > 20000) c.close(); } }
  }, 4000);

  /* ---------- beeld en geluid ----------
     Elke speler stuurt zijn camera en microfoon naar Nabil en krijgt één verbinding terug: het geluid van Nabil en alle anderen samen (zonder zichzelf),
     en één beeld met alle camera's in vakjes (mozaiek.js). Zo blijft je upload klein, ook met tien spelers, en ziet niemand elkaars IP-adres. */
  let micB = null, samen = ls.get('snor.samen') !== false;
  const levend = p => !p.test && !p.dicht && !p.camUit && R[p.uid]?.stream, vid = id => id ? document.querySelector(`#sp${id} video`) : el('vNabil');
  function wieGroot() { const v = V; return !v ? [] : v.pauze ? camG === null ? [] : [camG] : lobby() ? [] : v.fase === 'finale' ? v.onthuld ? [v.snor] : v.over : v.fase === 'uitslag' && v.uitslag?.nu ? v.uitslag.nu.p : []; }
  const moz = maakMozaiek(() => samen && G.stoel.length ? { ids: [...(stream?.getVideoTracks().length ? [0] : []), ...G.stoel.map((p, i) => levend(p) ? i + 1 : 0).filter(Boolean)], groot: wieGroot(), rustig: klein(), video: vid } : null, () => G.stoel.forEach(p => zend(R[p.uid]?.conn, moz.stand())));
  // Hoe goed is elke verbinding? r.niv: 0 = goed, 3 = heel slecht. zuinig = jouw computer kan het niet bijhouden. Hoe slechter, hoe kleiner het beeld: geluid gaat altijd voor.
  let zuinig = 0; const TRAP = [[1, 1, 15], [.55, .75, 12], [.3, .5, 10], [.14, .34, 6]], klein = () => !regel.S.pauze && ['rol', 'spel', 'test'].includes(fase());
  // [kbps, hoogte, beelden per seconde] van het verzamelbeeld naar een speler. Tijdens een spel zijn de camera's bij de spelers klein, dan kan het met veel minder.
  function uitMaat(r) { const [f, h, b] = TRAP[Math.min(3, Math.max(r?.niv || 0, zuinig))], k = klein(), basis = krap ? 60 : k ? 200 : G.stoel.length > 6 ? 360 : 520; return [Math.round(basis * f), Math.round((krap ? 240 : k ? 490 : MOZ.H + MOZ.S) * h), Math.min(b, k ? 10 : 15)]; }
  // [kbps, hoogte] van de camera van een speler naar jou
  const maat = r => { const [k, h] = C.beeld[krap ? 2 : G.stoel.length > 7 ? 1 : 0], n = r?.niv || 0; return n ? [Math.round(k * [1, .7, .45, .25][n]), Math.round(h * [1, .8, .6, .45][n])] : [k, h]; };
  const scherp = (r, m) => (r?.niv || 0) > 1 ? maat(r) : r?.niv ? [Math.round(m[0] * .6), Math.round(m[1] * .75)] : m;
  function bel(uid) {
    const r = R[uid]; if (!r?.conn || !peer || !ac) return; r.call?.close(); r.uitg ||= ac.createMediaStreamDestination();
    const c = r.call = peer.call(r.conn.peer, new MediaStream([r.uitg.stream.getAudioTracks()[0], moz.spoor()]), { metadata: { maat: maat(r) } }); r.mk = null; r.uk = ''; r.net = null; r.belT = Date.now(); if (!c) return;
    const pc = c.peerConnection; pc.addEventListener('connectionstatechange', () => {
      if (r.call !== c) return; const t = pc.connectionState; if (t === 'connected') { r.uk = ''; maten(); }
      if (t === 'failed' || t === 'disconnected') { log(uid, 'beeld ' + t); setTimeout(() => { if (r.call === c && r.conn && pc.connectionState !== 'connected') bel(uid); }, t === 'failed' ? 800 : 6000); }
    });
    c.on('stream', s => { if (r.call !== c || r.stream === s) return; r.stream = s; mengen(); bij(); }); mengen();
  }
  // Alleen iets veranderen als het echt anders moet, elke keer opnieuw instellen geeft een hapering
  function maten() { for (const p of G.stoel) { const r = R[p.uid], pc = r?.call?.peerConnection; if (pc?.connectionState !== 'connected') continue; const m = uitMaat(r), k = m.join(); if (r.uk !== k) { r.uk = k; begrens(pc, m); } } }
  /* ---------- de verbinding bewaken ----------
     Elke 3 seconden kijken we per speler wat er kwijtraakt en hoe lang het duurt. Gaat het twee keer slecht, dan wordt het beeld kleiner; gaat het een tijd goed, dan weer groter.
     Staat een camera stil, dan vragen we de telefoon om hem opnieuw te starten, en helpt dat niet dan bellen we opnieuw. */
  const NET = ['goed', 'matig', 'slecht', 'heel slecht']; let dagboek = ls.get('snor.netlog') || [], logT;
  function log(uid, wat) { const n = G.stoel.find(p => p.uid === uid)?.naam || spelers.find(p => p.uid === uid)?.username || uid; dagboek.push(`${new Date().toLocaleTimeString('nl-NL')} ${n}: ${wat}`); if (dagboek.length > 500) dagboek = dagboek.slice(-400); clearTimeout(logT); logT = setTimeout(() => ls.set('snor.netlog', dagboek), 2000); }
  async function meetNet(p, i) {
    const r = R[p.uid], pc = r?.call?.peerConnection; if (!r?.conn?.open) return 0;
    // wel contact, maar geen beeldverbinding (meer)? Dan opnieuw bellen
    if (pc?.connectionState === 'connected') r.losT = 0; else { r.losT ||= Date.now(); const dood = !pc || pc.connectionState === 'closed'; if (Date.now() - (r.belT || 0) > (dood ? 3500 : 12000) && (dood || Date.now() - r.losT > 5500)) { r.losT = 0; log(p.uid, 'geen beeldverbinding, opnieuw gebeld'); bel(p.uid); } return 0; } const c = r.call; let S; try { S = await pc.getStats(); } catch { return 0; } if (r.call !== c) return 0;
    const n = { t: Date.now(), bin: 0, kwijt: 0, fr: 0, ab: 0, rtt: 0, uit: 0, cpu: 0, kan: 0 };
    S.forEach(x => {
      if (x.type === 'inbound-rtp' && x.kind === 'video') { n.bin += x.packetsReceived || 0; n.kwijt += x.packetsLost || 0; n.fr = x.framesDecoded || 0; n.h = x.frameHeight || 0; } if (x.type === 'inbound-rtp' && x.kind === 'audio') n.ab = x.packetsReceived || 0;
      if (x.type === 'remote-inbound-rtp' && x.kind === 'video') n.uit = x.fractionLost || 0; if (x.type === 'outbound-rtp' && x.kind === 'video') n.cpu = +(x.qualityLimitationReason === 'cpu');
      if (x.type === 'candidate-pair' && (x.nominated || x.selected) && x.state === 'succeeded') { n.rtt = Math.max(n.rtt, (x.currentRoundTripTime || 0) * 1000); n.kan = x.availableOutgoingBitrate || 0; }
    });
    const o = r.net; r.net = n; if (!o || n.t - o.t > 9000) return n.cpu; const bin = n.bin - o.bin, kw = Math.max(0, n.kwijt - o.kwijt), inL = bin + kw > 20 ? kw / (bin + kw) : 0, doel = uitMaat(r)[0] * 1000;
    const slecht = inL > .08 || n.uit > .1 || n.rtt > 650 || n.kan && n.kan < doel * .7, goed = inL < .03 && n.uit < .04 && n.rtt < 400 && (!n.kan || n.kan > doel);
    r.sl = slecht ? (r.sl || 0) + 1 : 0; r.gd = goed ? (r.gd || 0) + 1 : 0; const was = r.niv || 0; if (r.sl >= 2 && was < 3) { r.niv = was + 1; r.sl = 0; r.gd = 0; } else if (r.gd >= 6 && was) { r.niv = was - 1; r.gd = 0; }
    n.tekst = `${Math.round(n.rtt)} ms, kwijt ${Math.round(inL * 100)}% in / ${Math.round(n.uit * 100)}% uit`; if ((r.niv || 0) !== was) { log(p.uid, `verbinding ${NET[r.niv]} (${n.tekst})`); kK = lK = ''; teken(); }
    // staat het beeld stil?
    if (n.fr === o.fr && !p.camUit && !p.dicht) { r.vast = (r.vast || 0) + 1; if (r.vast === 2) { log(p.uid, n.ab > o.ab ? 'camera staat stil' : 'beeld en geluid staan stil'); zend(r.conn, { t: 'camhulp' }); } if (r.vast >= 5 && Date.now() - r.belT > 15000) { r.vast = 0; log(p.uid, 'opnieuw gebeld'); bel(p.uid); } } else r.vast = 0;
    return n.cpu;
  }
  let druk = 0, rust = 0; setInterval(async () => {
    const L = G.stoel.filter(p => !p.test); if (!L.length) return; const u = await Promise.all(L.map(meetNet)), vol_ = u.filter(Boolean).length > L.length / 2;
    if (vol_) { rust = 0; if (++druk >= 2 && zuinig < 2) { zuinig++; druk = 0; dagboek.push(new Date().toLocaleTimeString('nl-NL') + ' je computer heeft het druk, beeld naar spelers kleiner'); } } else { druk = 0; if (zuinig && ++rust > 20) { zuinig--; rust = 0; } } beeldMaat(); maten();
  }, 3000);
  function bron(s) { const t = s?.getAudioTracks()[0]; return t && ac ? ac.createMediaStreamSource(new MediaStream([t])) : null; }
  function mengen() {
    if (!ac) return; for (const r of Object.values(R)) { if (r.van !== r.stream) { r.bron?.disconnect(); r.bron = bron(r.stream); r.oor = r.bron && ac.createAnalyser(); r.van = r.stream; } else r.bron?.disconnect(); } micB?.disconnect();
    for (const r of Object.values(R)) r.oor && r.bron?.connect(r.oor); if (micB) micB.connect(micOor ||= ac.createAnalyser());
    for (const p of G.stoel) { const r = R[p.uid]; if (!r?.uitg) continue; if (!ikStil) micB?.connect(r.uitg); for (const q of G.stoel) { const b = q !== p && !q.stil && !q.dicht && R[q.uid]?.bron; if (b) b.connect(r.uitg); } }
  }
  let micOor = null, praatS = '', praatT = {}; const pb = new Float32Array(1024);
  const hardop = a => { if (!a) return false; a.fftSize = 1024; a.getFloatTimeDomainData(pb); let s = 0; for (const x of pb) s += x * x; return s / 1024 > 2e-5; };
  setInterval(() => {
    if (!G.stoel.length || !ac) return; const nu = Date.now(), geheim = fase() === 'spel' && ['doolhof', 'inbraak', 'koor', 'gedachte'].includes(regel.S.game.id), l = [];
    if (!geheim) [[0, !ikStil && micOor], ...G.stoel.map((p, i) => [i + 1, !p.stil && !p.dicht && R[p.uid]?.oor])].forEach(([id, a]) => { if (hardop(a)) praatT[id] = nu; if (nu - (praatT[id] || 0) < 420) l.push(id); });
    const s = l.join(); if (s !== praatS) { praatS = s; G.stoel.forEach(p => zend(R[p.uid]?.conn, { t: 'pr', l })); }
  }, 130);
  function cams() { if (V?.onthuld) { const p = G.stoel[V.snor - 1]; filmSnor(p && !p.dicht && R[p.uid]?.stream || null); } G.stoel.forEach((p, i) => { const v = document.querySelector(`#sp${i + 1} video`); if (!v) return; film(v, p.dicht ? null : R[p.uid]?.stream || null); v.muted = !!(p.stil || p.dicht); }); }

  /* ---------- camera van Nabil ---------- */
  const lijst = async () => { try { for (const d of await navigator.mediaDevices.enumerateDevices()) { const sel = d.kind === 'videoinput' ? el('cam') : d.kind === 'audioinput' ? el('mic') : null; if (sel && d.deviceId && d.label && ![...sel.options].some(o => o.value === d.deviceId)) sel.add(new Option(d.label, d.deviceId)); } } catch { } };
  async function pakCam() {
    const o = ls.get('milli.host') || {}, md = navigator.mediaDevices;   // zelfde keuze als bij de andere spellen
    let s; try { s = await openCam(o.cam, o.mic); } catch (e) {
      if (e?.name === 'NotAllowedError') throw e;
      const au = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      const a = await md.getUserMedia({ audio: { ...au, ...(o.mic ? { deviceId: { exact: o.mic } } : {}) } }).catch(() => md.getUserMedia({ audio: au }));
      let v; for (const d of (await md.enumerateDevices()).filter(d => d.kind === 'videoinput')) { try { v = await md.getUserMedia({ video: { deviceId: { exact: d.deviceId }, width: { ideal: 960 }, height: { ideal: 540 } } }); break; } catch { } }
      s = new MediaStream([...(v?.getTracks() || []), ...a.getTracks()]);
    }
    const oud = stream; stream = s; const ok = s.getVideoTracks().length > 0; film(el('vNabil'), ok ? s : null); el('pNabil').textContent = ok ? '' : 'Camera bezet'; el('pNabil').hidden = ok;
    if (!ok) { if (!document.body.classList.contains('groot')) el('camInst').open = true; meld('Je camera is in gebruik door een ander programma. Je geluid werkt wel. Zet in Streamlabs de virtuele camera aan en kies die bij Jouw camera en microfoon.'); }
    await lijst(); for (const [k, t] of [['cam', s.getVideoTracks()[0]], ['mic', s.getAudioTracks()[0]]]) { const id = t?.getSettings().deviceId; if ([...el(k).options].some(x => x.value === id)) el(k).value = id; }
    el('camAan').hidden = ok; micB?.disconnect(); micB = bron(s); mengen(); oud?.getTracks().forEach(t => t.stop()); s.getAudioTracks().forEach(t => { t.enabled = !ikStil; });
  }
  const camStuk = e => { if (!document.body.classList.contains('groot')) el('camInst').open = true; el('camAan').hidden = false; el('pNabil').textContent = 'Geen camera'; el('pNabil').hidden = false; meld(camFout(e)); console.error(e); };
  el('camAan').onclick = () => { wakeAudio(); pakCam().catch(camStuk); };
  for (const k of ['cam', 'mic']) el(k).onchange = () => { ls.set('milli.host', { ...ls.get('milli.host'), cam: el('cam').value, mic: el('mic').value }); pakCam().catch(camStuk); };

  /* ---------- stoelen en wachtkamer ---------- */
  const nieuweMaat = () => { maten(); G.stoel.forEach(p => { if (lobby()) zend(R[p.uid]?.conn, { t: 'stoel', n: G.stoel.length }); }); };
  function zitten(x) { if (G.stoel.length >= C.max || !lobby()) return; queue = queue.filter(y => y !== x); G.stoel.push({ uid: x.uid, naam: x.naam, test: x.test }); if (!x.test) { R[x.uid] = { conn: x.conn }; zend(x.conn, moz.stand()); bel(x.uid); } nieuweMaat(); mengen(); rij(); bij(); }
  function naarRij(p) { if (p.test) return; const r = R[p.uid]; delete R[p.uid]; r?.call?.close(); r?.bron?.disconnect(); if (r?.conn) { zend(r.conn, { t: 'klaar', prijs: !!G.prijs[p.uid] }); if (spelers.some(q => q.uid === p.uid)) queue.push({ conn: r.conn, uid: p.uid, naam: p.naam }); } }
  function opstaan(i) { const [p] = G.stoel.splice(i, 1); naarRij(p); nieuweMaat(); mengen(); rij(); bij(); }
  const TEST = ['Appie', 'Truus', 'Moes', 'Bep', 'Joop', 'Fatih', 'Loes', 'Karim', 'Greet', 'Hans'];
  const testers = n => { for (let i = 0; i < n; i++) { const naam = TEST.find(t => !G.stoel.some(p => p.naam === t)); zitten({ uid: 'test' + Date.now() + i, naam, test: true }); } };
  // De intro speelt eerst. Pas daarna krijgt iedereen te zien wie hij is.
  let introT = 0, introK;
  function startIntro() { if (introT) return; if (regel.S.pauze) alleCams(false); if (!animAan) return begin(); introT = Date.now(); muziek(null); speelFilm('intro', introT); introK = setTimeout(begin, INTRO); bij(); teken(); }
  function begin() { clearTimeout(introK); if (introT && Date.now() - introT < INTRO - 200) { stopFilm(); stil('intro', .3); stil('naam', .1); } introT = 0; if (!lobby() || G.stoel.length < C.min) return bij(); ls.set('snor.gehad', { gebruikt: regel.S.gebruikt, volg: regel.S.volg, ronde: regel.S.ronde }); G.id = Date.now(); G.prijs = {}; G.stoel.forEach(p => { delete p.weg; }); regel.host({ t: 'nieuw', namen: G.stoel.map(p => p.naam) }); rij(); }
  function klaar(zelfde) {
    ls.set('snor.gehad', { gebruikt: regel.S.gebruikt, volg: regel.S.volg, ronde: regel.S.ronde });
    const oud = G.stoel; regel.host({ t: 'lobby' }); if (zelfde) { G.id = Date.now(); G.prijs = {}; } else { oud.forEach(naarRij); G = leeg(); }
    el('cadeau').hidden = true; nieuweMaat(); mengen(); rij(); bij();
  }
  function rij() {
    queue.forEach(x => zend(x.conn, { t: 'queue', bezig: !lobby() })); el('wTel').textContent = 'In de wachtkamer: ' + queue.length; const kan = lobby() && G.stoel.length < C.max;
    el('rijen').replaceChildren(...queue.map(x => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = x.naam; li.append(s); if (kan) li.append(knop('Zet in het spel', () => zitten(x))); return li; }));
    const uit = spelers.filter(p => stoelVan(p.uid) < 0 && !queue.some(x => x.uid === p.uid)).map(p => p.username);
    el('nogUit').textContent = stuk && !queue.length ? stuk + ' kan geen verbinding maken. Check in Wie wil een Millie bij Verbinding instellen.' : uit.length ? 'Nog geen camera aan: ' + uit.slice(0, 8).join(', ') + (uit.length > 8 ? ` en ${uit.length - 8} anderen` : '') : '';
    teken();
  }

  /* ---------- dempen en verbergen ---------- */
  const echte = () => G.stoel.filter(p => !p.test), alleStil = () => echte().length > 0 && echte().every(p => p.stil);
  function demp(l, aan) { l.forEach(p => { p.stil = aan; }); mengen(); bij(); }
  const dempAlle = () => demp(echte(), !alleStil());
  // Jezelf dempen: de spelers horen je dan niet. Je microfoon in Streamlabs is iets anders, die staat daar los van.
  function dempIk() { ikStil = !ikStil; stream?.getAudioTracks().forEach(t => { t.enabled = !ikStil; }); el('hostcam').classList.toggle('stil', ikStil); mengen(); bij(); }
  el('ikStil').onclick = e => { e.currentTarget.blur(); dempIk(); }; el('micIk').onclick = e => { e.stopPropagation(); e.currentTarget.blur(); dempIk(); };
  // Alle camera's: het spel staat stil en iedereen staat groot in beeld. Klik op iemand om hem nog groter te maken.
  const kanCams = () => G.stoel.length > 0 && !introT && !(fase() === 'finale' && !regel.S.onthuld);
  function alleCams(aan = !regel.S.pauze) { if (aan && !kanCams()) return; camG = null; if (aan) { kijkNaar(null); stopFilm(); stil('span'); } regel.host({ t: 'pauze', aan }); bij(); }
  el('alleCam').onclick = e => { e.currentTarget.blur(); alleCams(); };
  el('hostcam').addEventListener('click', () => { if (regel.S.pauze) kiesSpeler(0); });
  el('dempAlle').onclick = e => { e.currentTarget.blur(); dempAlle(); };
  el('kijk').addEventListener('click', () => kijkNaar(null));
  el('rij').addEventListener('click', e => { const b = e.target.closest('[data-demp]'); if (!b) { const s = e.target.closest('.sp'); if (s) kiesSpeler(+s.id.slice(2)); return; } b.blur(); const p = G.stoel[b.dataset.demp - 1]; if (p) demp([p], !p.stil); });

  /* ---------- regie ---------- */
  const knop = (t, f, c = '') => { const x = document.createElement('button'); x.type = 'button'; x.className = 'knop s ' + c; x.textContent = t; x.onclick = () => { x.blur(); f(); }; return x; };
  const vraagZeker = (k, f) => () => { if (zeker === k) { zeker = null; f(); } else { zeker = k; setTimeout(() => { if (zeker === k) { zeker = null; teken(); } }, 4000); } teken(); };
  let kK = '', lK = '';
  function teken() {
    const L = [], b = (t, f, c) => L.push([t, f, c]), f = fase(), n = G.stoel.length, S = regel.S, over = S.spelers.filter(p => !p.uit), v = V || beeld(), g = v.game, h = t => () => regel.host({ t });
    let t = f === 'lobby' ? 'Regie' : `Ronde ${Math.min(S.ronde + 1, S.plan.length)} van ${S.plan.length}`, u = '';
    const nm = i => G.stoel[i - 1]?.naam;
    if (f === 'lobby') {
      if (introT) { u = 'De intro loopt. Daarna krijgt iedereen zijn rol te zien.'; b('Sla de intro over', begin, 'licht'); }
      else if (n >= C.min) b(`Start met ${n} spelers`, startIntro); else u = queue.length ? 'Zet spelers in het spel. Jullie kunnen dan meteen praten.' : `Er zijn minstens ${C.min} spelers nodig. Wachten tot spelers hun camera aanzetten…`;
      if (!introT && queue.length > 1 && n < C.max) b('Zet iedereen in het spel', () => [...queue].forEach(zitten), n >= C.min ? 'licht' : '');
      if (!introT && n < C.max) b('Testspeler erbij', () => testers(1), 'licht'); if (n < C.min - 1) b(`Vul aan tot ${C.min} met testspelers`, () => testers(C.min - n), 'licht');
    }
    if (f === 'rol') { u = `Gekeken: ${S.klaar.length} van de ${over.length}.`; b(v.opnieuw ? 'Verder met deze ronde' : 'Start ronde 1', h('verder'), S.klaar.length < over.length ? 'licht' : ''); }
    if (f === 'intro') { u = SPELLEN[g.id] + ': leg het spel uit en begin als iedereen klaar is.'; b('Begin het spel', h('verder')); b('Ander spel kiezen', h('ander'), 'licht'); }
    if (f === 'spel') { u = kijkId ? 'Pijltjes: volgende speler.' : 'Klik op een speler om mee te kijken.'; if (kijkId) b('Terug naar het spel', () => kijkNaar(null)); b(['tekenen', 'schatting', 'volgorde', 'klok', 'getuige', 'koor', 'gedachte', 'vast', 'lijn'].includes(g.id) ? 'Sla dit stukje over' : g.id === 'toren' ? 'Laat dit blik vallen' : 'Rond dit spel af', vraagZeker('spel', h('verder')), 'licht'); }
    if (f === 'resultaat') { u = `${eur(g.geld)} verdiend.`; b('Naar het overleg', h('verder')); }
    if (f === 'overleg') { u = 'Laat iedereen praten. Daarna start de test vanzelf.'; b('Start de test', h('verder')); b('30 seconden erbij', h('tijd'), 'licht'); }
    if (f === 'test') { u = `Klaar: ${S.klaar.length} van de ${over.length}. Is iedereen klaar, dan komt de uitslag vanzelf.`; b('Test sluiten', vraagZeker('test', h('verder')), 'licht'); b('30 seconden erbij', h('tijd'), 'licht'); }
    if (f === 'uitslag') { const af = v.uitslag?.klaar, bezig = v.uitslag?.nu && v.uitslag.nu.af === null; u = af ? 'Zwaai af: ' + S.uitslag.weg.map(nm).join(' en ') + '.' : bezig ? 'Even spannend…' : 'Klik op een speler.'; if (af) b(over.length - S.uitslag.weg.length <= 2 ? 'Naar de onthulling' : 'Volgende ronde', h('verder')); else { if (!bezig) b('Willekeurige speler', h('wie')); b('Toon meteen wie weg is', vraagZeker('meteen', h('verder')), 'licht'); } }
    if (f === 'finale') {
      if (!S.onthuld) { t = 'De onthulling'; b(S.toonOp - Date.now() > ONTHUL ? 'Onthul nu' : 'Direct onthullen', h('verder'), S.toonOp - Date.now() > ONTHUL ? '' : 'licht'); }
      else { t = nm(S.snor) + ' is de snor'; const kan = [...S.winnaars, S.snor].map(i => G.stoel[i - 1]).filter(p => p && !p.test && !G.prijs[p.uid]); kan.forEach((p, i) => b('Cadeau voor ' + p.naam, () => vraagCadeau(p), i ? 'licht' : '')); b('Nieuwe spelers', () => klaar(false), kan.length ? 'licht' : ''); b('Zelfde spelers opnieuw', () => klaar(true), 'licht'); }
    }
    if (S.pauze) { L.length = 0; t = "Alle camera's"; u = 'Het spel staat stil. Klik op iemand om hem groot te maken.'; b('Terug naar het spel', () => alleCams(false)); }
    if (!S.pauze && !['lobby', 'finale'].includes(f)) b('Stop dit spel', vraagZeker('stop', () => klaar(true)), 'licht');
    const naamZ = { 'Stop dit spel': 'stop', 'Test sluiten': 'test', 'Toon meteen wie weg is': 'meteen' }; L.forEach(x => { if (zeker && (naamZ[x[0]] === zeker || (zeker === 'spel' && /^(Sla dit|Laat dit|Rond dit)/.test(x[0])))) x[0] = 'Zeker weten?'; });
    el('regT').textContent = t; const k = JSON.stringify([u, L.map(x => [x[0], x[2]]), S.seq, G.id, !!S.pauze]);
    if (k !== kK) { kK = k; const p = document.createElement('p'); p.textContent = u; el('knoppen').replaceChildren(...(u ? [p] : []), ...L.map(a => knop(...a))); }
    const kn = (id, t, kort, aan) => { const e = el(id); if (e.dataset.t === t) return; e.dataset.t = t; e.replaceChildren(...[t, kort].map(t => { const x = document.createElement('span'); x.textContent = t; return x; })); e.classList.toggle('rood', aan); };
    kn('ikStil', ikStil ? 'Mijn microfoon weer aan' : 'Mijzelf dempen', ikStil ? 'Mic aan' : 'Demp mij', ikStil); kn('alleCam', S.pauze ? 'Terug naar het spel' : "Alle camera's", S.pauze ? 'Terug' : "Camera's", !!S.pauze); el('alleCam').hidden = !kanCams() && !S.pauze;
    const dp = alleStil() ? ['Iedereen weer laten praten', 'Dempen uit'] : ['Iedereen dempen', 'Dempen']; if (el('dempAlle').dataset.t !== dp[1]) { el('dempAlle').dataset.t = dp[1]; el('dempAlle').replaceChildren(...dp.map(t => { const x = document.createElement('span'); x.textContent = t; return x; })); el('dempAlle').classList.toggle('rood', alleStil()); }
    el('spT').textContent = `Spelers (${n})${queue.length ? `, ${queue.length} ${queue.length === 1 ? 'wacht' : 'wachten'}` : ''}`; el('spT').classList.toggle('let', lobby() && queue.length > 0); el('dempAlle').hidden = !echte().length; el('wacht').hidden = !lobby() && !queue.length;
    if (v.spelers.length !== G.stoel.length) return bij();   // het beeld loopt nog één tel achter
    const lk = JSON.stringify([v.spelers, f === 'lobby', f === 'finale', zeker, G.stoel.map(p => R[p.uid]?.niv || 0)]); if (lk === lK) return; lK = lk;
    el('lijstje').replaceChildren(...v.spelers.map((q, i) => { const p = G.stoel[i], d = document.createElement('div'), nmE = document.createElement('b'); nmE.textContent = `${i + 1}. ${q.naam}${q.los ? ' (weg)' : ''}`; const nv = !p.test && !q.los && R[p.uid]?.niv; if (nv) { const x = document.createElement('small'); x.className = 'nv n' + nv; x.textContent = ' ' + NET[nv]; x.title = R[p.uid].net?.tekst || ''; nmE.append(x); } d.append(nmE); d.classList.toggle('uit', q.uit);
      if (f === 'lobby') d.append(knop('Eruit', () => opstaan(i), 'licht')); else if (!q.uit && f !== 'finale') d.append(knop(zeker === 'w' + q.id ? 'Zeker?' : 'Eruit', vraagZeker('w' + q.id, () => regel.host({ t: 'weg', id: q.id })), zeker === 'w' + q.id ? 'rood' : 'licht'));
      if (!p.test) d.append(knop(p.dicht ? 'Toon' : 'Verberg', () => { p.dicht = !p.dicht; mengen(); bij(); }, p.dicht ? 'rood' : 'licht')); return d; }));
  }
  // Spellen aan of uit en de tijden
  const I = () => regel.S.inst, bewaarInst = () => ls.set('snor.inst', { ...I(), bekend: Object.keys(SPELLEN) });
  el('inst').append(...Object.entries(SPELLEN).map(([k, n]) => { const l = document.createElement('label'), c = document.createElement('input'), s = document.createElement('span'); l.className = 'check'; c.type = 'checkbox'; c.id = 'sp-' + k; c.checked = I().spellen.includes(k); s.textContent = n; l.append(c, s); c.onchange = () => { const L = c.checked ? [...I().spellen, k] : I().spellen.filter(x => x !== k); if (!L.length) { c.checked = true; return; } regel.host({ t: 'inst', inst: { spellen: L } }); bewaarInst(); c.blur(); }; return l; }),
    ...[['overleg', 'Overleg in seconden', 10, 900], ['test', 'Test in seconden', 20, 300]].map(([k, n, a, z]) => { const l = document.createElement('label'), c = document.createElement('input'); c.type = 'number'; c.id = 'in-' + k; c.min = a; c.max = z; c.value = I()[k]; c.onchange = () => { c.value = Math.max(a, Math.min(z, +c.value || I()[k])); regel.host({ t: 'inst', inst: { [k]: +c.value } }); bewaarInst(); }; l.append(n, c); return l; }));

  addEventListener('pointerdown', () => { wakeAudio(); document.querySelectorAll('#rij video').forEach(v => { if (v.srcObject && v.paused) v.play().catch(() => { }); }); });
  addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return; wakeAudio();
    if (e.code === 'Space') { e.preventDefault(); document.activeElement?.blur(); document.querySelector('#knoppen .knop:not(.licht)')?.click(); } if (e.code === 'KeyM') dempAlle(); if (e.code === 'KeyJ') dempIk(); if (e.code === 'KeyC') alleCams();
    const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code); if (n) kiesSpeler(+n[1] || 10); if (fase() === 'spel' && kijkId && ['ArrowRight', 'ArrowLeft'].includes(e.code)) { e.preventDefault(); volgende(e.code === 'ArrowRight' ? 1 : -1); }
  });
  // In het grote beeld staat alle bediening in de balk bovenin. Spelers, Spellen en Camera klappen daar uit naar beneden, één tegelijk.
  // Het design: kiezen met één klik, ook tijdens het spel
  el('mvol').value = mvol; el('mvol').oninput = () => zetMuziek(+el('mvol').value); el('mvol').onchange = e => e.target.blur();
  el('wissel').checked = wissel; el('wissel').onchange = e => { wissel = e.target.checked; ls.set('snor.wissel', wissel); hand = null; if (wissel && vast === 'klassiek') { vast = C.design; ls.set('snor.design', vast); } e.target.blur(); bij(); };
  el('anim').checked = animAan; el('anim').onchange = e => { animAan = e.target.checked; ls.set('snor.anim', animAan); if (!animAan) stopFilm(); e.target.blur(); bij(); };
  el('samen').checked = samen; el('samen').onchange = e => { samen = e.target.checked; ls.set('snor.samen', samen); G.stoel.forEach(p => zend(R[p.uid]?.conn, samen ? moz.stand() : { t: 'moz', n: -1 })); e.target.blur(); };
  el('designs').append(...Object.entries(DESIGNS).map(([k, n]) => { const b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; b.dataset.d = k; s.textContent = n; if (k !== 'klassiek') b.style.backgroundImage = `url(decor/${k}.webp?v=41)`; b.append(s); b.onclick = () => { kiesDesign(k); b.blur(); }; return b; }));
  toonDesign(); el('hapert').checked = ls.get('snor.hapert') !== false; el('hapert').onchange = e => { ls.set('snor.hapert', e.target.checked); e.target.blur(); };
  const hapert = () => setTimeout(() => { if (el('hapert').checked && V && ['lobby', 'intro', 'spel', 'resultaat', 'overleg', 'test'].includes(V.fase)) { knip(); bij(); } hapert(); }, 25000 + Math.random() * 45000); hapert();
  el('rapport').onclick = async e => { e.currentTarget.blur(); const t = ['Verbindingsrapport Wie is de Snor?', new Date().toLocaleString('nl-NL'), navigator.userAgent, `tussenserver: ${turn?.naam || 'geen'}, spelers: ${G.stoel.length}, zuinig: ${zuinig}`, ...G.stoel.map(p => p.test ? '' : `${p.naam}: ${NET[R[p.uid]?.niv || 0]}, ${R[p.uid]?.net?.tekst || 'geen meting'}, ${R[p.uid]?.conn?.wat || ''}`).filter(Boolean), '', ...dagboek.slice(-250)].join('\n'); try { await navigator.clipboard.writeText(t); meld('Het rapport staat op je klembord. Plak het in de chat.'); } catch { const b = new Blob([t], { type: 'text/plain' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'verbinding.txt'; a.click(); } };
  const lades = [...document.querySelectorAll('.regie .la')], isGroot = () => document.body.classList.contains('groot');
  function zetGroot(aan) { if (isGroot() === aan) return; document.body.classList.toggle('groot', aan); lades.forEach(d => { d.open = !aan && d.id === 'dSp'; }); }
  function vergroot(aan = !isGroot()) { zetGroot(aan); if (aan) { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => { }); } else if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); }
  lades.forEach(d => d.addEventListener('toggle', () => { if (d.open && isGroot()) lades.forEach(x => { if (x !== d) x.open = false; }); }));
  addEventListener('pointerdown', e => { if (isGroot() && !e.target.closest('.la')) lades.forEach(d => { d.open = false; }); });
  el('groot').onclick = e => { vergroot(); e.currentTarget.blur(); }; document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) zetGroot(false); });
  let muisT; addEventListener('mousemove', () => { document.body.classList.add('muis'); clearTimeout(muisT); muisT = setTimeout(() => document.body.classList.remove('muis'), 4000); });

  let tel; window.snorBeeld = () => ({ V, ikStil, design, knipN, introT, animAan, kijk: KIJK, kS: KIJK ? el('kVid').srcObject : null, kP: el('kP').textContent, nabil: stream?.getVideoTracks().length ? stream : null, pN: el('pNabil').hidden ? '' : el('pNabil').textContent, sp: Object.fromEntries(G.stoel.map((p, i) => [i + 1, R[p.uid]?.stream || null])) });
  function openTel() {
    if (tel && !tel.closed) return tel.focus(); const h = Math.min(960, screen.availHeight - 80), w = Math.round(h * 9 / 16);
    tel = window.open(new URL('?tel=1&v=41', location.origin + location.pathname), 'snor-tel', `popup,width=${w},height=${h},left=${Math.max(0, (screen.availLeft || 0) + screen.availWidth - w - 20)},top=${(screen.availTop || 0) + 10}`);
    if (!tel) meld('Je browser hield de telefoonversie tegen. Sta pop-ups toe voor deze site en probeer het opnieuw.');
  }
  el('telKnop').onclick = openTel;

  /* ---------- cadeau: voor de winnaar, of voor de snor ---------- */
  let voorWie = null;
  function vraagCadeau(p) { voorWie = p; el('cadEerder').replaceChildren(...(ls.get('milli.cadeaus') || []).map(c => new Option(c))); el('cadWie').textContent = 'Wat krijgt ' + p.naam + '?'; el('cadWat').value = ''; el('cadeau').hidden = false; el('cadWat').focus(); }
  el('cadNiet').onclick = () => { el('cadeau').hidden = true; };
  el('cadeau').onsubmit = async e => {
    e.preventDefault(); const p = el('cadWat').value.trim(), g = G, w = voorWie; if (!p || !w || geeft) return el('cadWat').focus(); geeft = true;
    try { await spel.geefCadeau(g.id + stoelVan(w.uid), w.uid, w.naam, p); g.prijs[w.uid] = p; el('cadeau').hidden = true; meld(`${w.naam} krijgt: ${p}`); ls.set('milli.cadeaus', [p, ...(ls.get('milli.cadeaus') || []).filter(x => x !== p)].slice(0, 12)); }
    catch (err) { console.error(err); meld('Het cadeau is niet opgeslagen. Probeer het opnieuw.'); } geeft = false; bij();
  };

  /* ---------- openen ---------- */
  const toon = id => { for (const x of ['laden', 'ipKeus', 'klaarK']) el(x).hidden = x !== id; };
  const inst = await spel.leesInstelling('turn').catch(() => null);
  const turns = inst?.lijst || (inst?.tn && inst.tu ? [{ naam: 'Metered', krap: true, tn: inst.tn, tw: inst.tw, tu: inst.tu }] : []);
  if (!turns.length && !ls.get('milli.zonderIp')) { toon('ipKeus'); await new Promise(ok => { el('ipZo').onclick = () => { ls.set('milli.zonderIp', true); ok(); }; }); }
  const mobiel = matchMedia('(pointer:coarse)').matches; el('telOok').closest('label').hidden = el('telKnop').hidden = mobiel; el('telOok').checked = !mobiel && ls.get('milli.telOok') !== false;
  // Deze klik is ook nodig om het geluid van de spelers te mogen doorgeven
  await new Promise(ok => { toon('klaarK'); el('kOpen').focus(); el('klaarK').onsubmit = e => { e.preventDefault(); wakeAudio(); if (!mobiel) { ls.set('milli.telOok', el('telOok').checked); if (el('telOok').checked) openTel(); } ok(); }; });
  rijKlaar = cams; el('vNabil').classList.add('spiegel'); el('start').hidden = true; el('studio').hidden = el('regie').hidden = false; schaal(); laadFilm();
  el('vol').value = vol; el('vol').oninput = () => zetVolume(+el('vol').value); el('vol').onchange = e => e.target.blur();
  bij(); spel.spelers(l => { spelers = l; koppel(); rij(); }); spel.zetten(l => { zetten = l; koppel(); rij(); }); pakCam().catch(camStuk);

  // Tussenserver die Nabils IP-adres verbergt: dezelfde instellingen als Wie wil een Millie
  const ijs = t => ({ iceServers: [{ urls: t.tu.split(' '), username: t.tn, credential: t.tw }], iceTransportPolicy: 'relay' });
  async function relayOk(config) { let ok = false, pc; try { pc = new RTCPeerConnection(config); pc.createDataChannel('t'); await new Promise(async r => { setTimeout(r, 10000); pc.onicecandidate = e => { if (e.candidate?.candidate.includes('typ relay')) { ok = true; r(); } }; await pc.setLocalDescription(await pc.createOffer()); }); } catch (e) { console.error(e); } pc?.close(); return ok; }
  turn = null;
  if (turns.length) { const ok = await Promise.all(turns.map(t => relayOk(ijs(t)))), w = turns.filter((t, i) => ok[i]); turn = w.find(t => !t.krap) || w[0] || null; krap = !!turn?.krap; }
  if (!turns.length) st('stIp', null, 'IP-adres niet verborgen');
  else { st('stIp', !!turn, turn ? 'IP-adres verborgen via ' + turn.naam : 'Tussenserver onbereikbaar'); if (!turn) meld('Spelers kunnen nu niet verbinden. Je gratis data is waarschijnlijk op. Check in Wie wil een Millie bij Verbinding instellen.'); else if (krap) meld('Let op: je speelt op het kleine gratis plan van ' + turn.naam + '. Met zoveel camera\'s is dat snel op. Stel in Wie wil een Millie ExpressTURN in.'); }
  start(turn || turns[0] ? ijs(turn || turns[0]) : { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] });
  addEventListener('beforeunload', e => { if (!lobby() && !regel.S.onthuld) e.preventDefault(); });
}
