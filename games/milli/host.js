// Kant van Nabil: kiest spelers, trekt vragen en is de baas over het spel.
export default async function (spel) {
  await new Promise((ok, nee) => { const s = document.createElement('script'); s.src = 'vragen.js'; s.onload = ok; s.onerror = nee; document.head.append(s); });
  const SK = 'milli.game.' + spel.sid;
  const ss = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { } } };
  const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
  const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const schud = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  let bank, stream, peer, spelers = [], zetten = [], conns = new Set(), G = null, act = null, queue = [], conf = 1, voteT, chatWs, weg = false, zicht = false;
  const fout = t => { $('foutH').textContent = t; $('foutH').hidden = !t; };
  const st = (id, ok, t) => { $(id).className = 'st ' + (ok === null ? '' : ok ? 'ja' : 'nee'); $(id).textContent = t; };

  // Vragenlijst openen met de regiecode
  async function open(pw) {
    const b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), B = MILLI_BANK;
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.toUpperCase().replace(/[^A-Z0-9]/g, '')), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b(B.s), iterations: B.n, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(B.iv) }, key, b(B.d))));
  }

  // Startscherm
  const lijst = async () => {
    try {
      for (const d of await navigator.mediaDevices.enumerateDevices()) {
        const sel = d.kind === 'videoinput' ? $('cam') : d.kind === 'audioinput' ? $('mic') : null;
        if (sel && d.deviceId && d.label && ![...sel.options].some(o => o.value === d.deviceId)) sel.add(new Option(d.label, d.deviceId));
      }
      const o = ls.get('milli.host') || {}; for (const k of ['cam', 'mic']) if ([...$(k).options].some(x => x.value === o[k])) $(k).value = o[k];
    } catch { }
  };
  { const o = ls.get('milli.host') || {}; if (o.pw) $('pw').value = o.pw; if (o.relay === false) $('relay').checked = false; for (const k of ['tu', 'tn', 'tw']) $(k).value = o[k] || ''; if (!o.tu) $('tu').value = MILLI.turn; if (!o.tn) document.querySelector('#formH details').open = true; lijst(); }
  $('laden').hidden = true; $('formH').hidden = false; $('vNabil').muted = true; $('vNabil').classList.add('spiegel');
  const kant = () => { koppel(); if (stream) rij(); };
  spel.spelers(l => { spelers = l; kant(); }); spel.zetten(l => { zetten = l; kant(); });

  $('formH').addEventListener('submit', async e => {
    e.preventDefault(); fout(''); wakeAudio(); volScherm(); $('meeH').disabled = true;
    if ($('relay').checked && !($('tn').value.trim() && $('tw').value)) { $('meeH').disabled = false; document.querySelector('#formH details').open = true; $('tn').focus(); return fout('Vul eerst de TURN-gebruikersnaam en het TURN-wachtwoord van metered.ca in. Zonder die gegevens kunnen spelers niet verbinden.'); }
    try { bank = await open($('pw').value); } catch { $('meeH').disabled = false; return fout('Deze regiecode klopt niet.'); }
    try { stream = await openCam($('cam').value, $('mic').value); } catch (err) { $('meeH').disabled = false; await lijst(); return fout(camFout(err) + (err?.name === 'NotReadableError' ? ' Gebruik je OBS? Start daar de virtuele camera en kies hier OBS Virtual Camera.' : '')); }
    const o = { cam: $('cam').value, mic: $('mic').value, relay: $('relay').checked, tu: $('tu').value.trim(), tn: $('tn').value.trim(), tw: $('tw').value.trim() };
    if ($('onth').checked) o.pw = $('pw').value; ls.set('milli.host', o); lijst();
    $('start').hidden = true; $('zaal').hidden = $('regie').hidden = false; $('vNabil').srcObject = stream;
    G = ss.get(SK);
    if (G?.vote?.open) sluitStem(true);
    if (G) { act = { uid: G.uid, naam: G.naam }; G.tEnd = null; }
    const servers = o.tu && o.tn ? [{ urls: o.tu.split(/[\s,]+/), username: o.tn, credential: o.tw }] : peerjs.util.defaultConfig.iceServers;
    const config = { iceServers: servers, iceTransportPolicy: o.relay ? 'relay' : 'all' };
    ipTest(config, o.relay); start(config); chat(); teken();
  });
  addEventListener('beforeunload', e => { if (G && G.phase !== 'end') e.preventDefault(); });

  async function ipTest(config, relay) {
    if (!relay) return st('stIp', false, 'IP-bescherming uit');
    let ok = false, pc;
    try {
      pc = new RTCPeerConnection(config); pc.createDataChannel('t');
      await new Promise(async r => { setTimeout(r, 10000); pc.onicecandidate = e => { if (e.candidate?.candidate.includes('typ relay')) { ok = true; r(); } }; await pc.setLocalDescription(await pc.createOffer()); });
    } catch { } pc?.close();
    st('stIp', ok, ok ? 'IP-bescherming werkt' : 'Tussenserver onbereikbaar');
    if (!ok) meld('Spelers kunnen nu niet verbinden: de tussenserver die je IP-adres verbergt is onbereikbaar. Ververs en controleer de TURN-gebruikersnaam en het TURN-wachtwoord.');
  }

  // Verbinding met spelers
  function start(config) {
    peer = new Peer({ ...MILLI.broker, config });
    peer.on('open', id => { st('stNet', true, 'Online'); spel.zetStand({ peer: id }).catch(e => { console.error(e); st('stNet', false, 'Lobby onbereikbaar'); meld('Spelers kunnen je niet vinden. Ververs de pagina.'); }); });
    peer.on('disconnected', () => { st('stNet', false, 'Opnieuw verbinden…'); setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
    peer.on('error', e => {
      if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { st('stNet', false, 'Spelserver onbereikbaar'); if (peer.destroyed) setTimeout(() => start(config), 4000); }
    });
    peer.on('connection', c => {
      conns.add(c); c.seen = Date.now();
      c.on('data', m => { if (m && typeof m === 'object') bericht(c, m); });
      c.on('close', () => los(c)); c.on('error', () => los(c));
      setTimeout(() => { if (!c.uid) { c.close(); conns.delete(c); } }, 30000);
    });
  }
  // Een verbinding hoort bij een account als die speler (ingelogd en geaccepteerd) zelf dit adres heeft doorgegeven.
  function koppel() {
    for (const c of conns) if (!c.uid) { const z = zetten.find(z => z.type === 'peer' && z.value === c.peer), p = z && spelers.find(p => p.uid === z.uid); if (p) { c.uid = p.uid; if (c.wil) mee(c); } }
    for (const c of conns) if (c.uid && !spelers.some(p => p.uid === c.uid)) { zend(c, { t: 'weg' }); setTimeout(() => c.close(), 400); }
  }
  function mee(c) {
    const naam = String(spelers.find(p => p.uid === c.uid)?.username || 'Speler').slice(0, 20);
    if (act?.uid === c.uid && G.phase) { if (act.conn && act.conn !== c) { const o = act.conn; act.conn = null; o.close(); } act.conn = c; G.cam = true; bel(); return bij(); }
    const oud = queue.find(x => x.uid === c.uid);
    if (oud) { if (oud.conn !== c) { const o = oud.conn; oud.conn = c; o.close(); } } else queue.push({ conn: c, uid: c.uid, naam });
    rij();
  }
  const zend = (c, m) => { if (c?.open) c.send(m); };
  function los(c) {
    conns.delete(c);
    const n = queue.length; queue = queue.filter(x => x.conn !== c); if (n !== queue.length) rij();
    if (act?.conn === c) { act.conn = null; if (G && G.phase !== 'end') { $('pSpeler').textContent = 'Speler is even weg…'; $('pSpeler').hidden = false; bij(); } knoppen(); }
  }
  function bericht(c, m) {
    c.seen = Date.now();
    if (m.t === 'join') { c.wil = true; if (c.uid) mee(c); else koppel(); return; }
    if (!G || act?.conn !== c) return;
    if (m.t === 'cam') { G.cam = !!m.ok; if (m.ok) bel(); else { $('pSpeler').textContent = 'Camera of microfoon uit'; $('pSpeler').hidden = false; } return bij(); }
    if (m.t === 'stop' && G.right > 0 && !bezig() && (G.phase === 'q' || G.phase === 'reveal')) return einde('stop');
    if (G.phase !== 'q' || bezig() || m.q !== G.nr) return;
    if (m.t === 'pick' && Number.isInteger(m.i) && m.i >= 0 && m.i < 4 && G.q.opts[m.i] !== null) { G.sel = m.i; G.phase = 'lock'; return bij(); }
    if (m.t === 'life' && LIFES.some(l => l[0] === m.k) && G.lives[m.k]) hulp(m.k);
  }
  setInterval(() => {
    const nu = Date.now();
    for (const x of queue) { zend(x.conn, { t: 'hi' }); if (nu - (x.conn.seen || nu) > 75000) x.conn.close(); }
    if (act?.conn) { zend(act.conn, { t: 'hi' }); if (nu - (act.conn.seen || nu) > 20000) act.conn.close(); }
  }, 4000);

  function bel() {
    if (!act?.conn) return; act.call?.close();
    const c = act.call = peer.call(act.conn.peer, stream); if (!c) return;
    $('pSpeler').textContent = 'Camera van de speler laden…'; $('pSpeler').hidden = false;
    c.on('stream', s => { if (act?.call !== c) return; $('vSpeler').srcObject = s; $('vSpeler').play().catch(() => { }); laatZien(); });
  }
  function laatZien() { $('camS').classList.toggle('dicht', !zicht); $('vSpeler').muted = !zicht; const p = $('pSpeler'); if (!$('vSpeler').srcObject) return; p.hidden = zicht; if (!zicht) p.textContent = 'Nog verborgen voor de stream'; knoppen(); }

  // Het spel
  const bezig = () => !!(G.vote?.open || (G.nabil && G.nabil.pick == null) || G.cam === false || G.op);
  const beeld = () => ({ naam: G.naam, timer: G.q ? { left: G.tEnd ? Math.max(0, G.tEnd - Date.now()) : G.tLeft, run: !!G.tEnd } : null, phase: G.phase, level: G.level, right: G.right, nr: G.nr, sel: G.sel, lives: G.lives, how: G.how, score: G.score, busy: bezig(), q: G.q && { text: G.q.text, opts: G.q.opts }, good: G.phase === 'reveal' || G.phase === 'end' ? G.q?.good : undefined, nabil: G.nabil, vote: G.vote && { open: G.vote.open, n: G.vote.n, total: G.vote.total, left: Math.max(0, G.vote.end - Date.now()) } });
  // De klok loopt alleen als de speler echt kan antwoorden
  function klok() {
    const loop = G.phase === 'q' && !bezig() && !G.pauze && !!act?.conn;
    if (loop && !G.tEnd) G.tEnd = Date.now() + G.tLeft;
    if (!loop && G.tEnd) { G.tLeft = Math.max(0, G.tEnd - Date.now()); G.tEnd = null; }
  }
  setInterval(() => { if (G?.tEnd && Date.now() >= G.tEnd) { G.tLeft = 0; G.tEnd = null; G.op = true; bij(); } }, 200);
  function bij() { klok(); ss.set(SK, G); const S = beeld(); zend(act?.conn, { t: 'S', S }); soundFor(S); teken(); }
  function trek() {
    const used = new Set(ls.get('milli.used') || []), alle = bank[G.level]; let vrij = alle.filter(q => !used.has(q[0]));
    if (!vrij.length) { alle.forEach(q => used.delete(q[0])); vrij = alle.filter(q => q[0] !== G.q?.text); meld(`Alle vragen van niveau ${G.level + 1} zijn geweest, ze worden opnieuw gebruikt.`); }
    const q = vrij[rnd(vrij.length)]; used.add(q[0]); ls.set('milli.used', [...used]);
    const o = schud([1, 2, 3, 4]);
    Object.assign(G, { tLeft: MILLI.seconds * 1000, tEnd: null, op: false, phase: 'q', nr: (G.nr || 0) + 1, sel: null, vote: null, nabil: null, q: { text: q[0], opts: o.map(i => q[i]), good: o.indexOf(1) } });
  }
  function hulp(k) {
    G.lives[k] = false;
    if (k === 'pas') trek();
    if (k === 'ff') { const f = schud([0, 1, 2, 3].filter(i => i !== G.q.good)); G.q.opts[f[0]] = G.q.opts[f[1]] = null; G.nabil = G.nabil?.pick != null && G.q.opts[G.nabil.pick] === null ? null : G.nabil; }
    if (k === 'nabil') G.nabil = { pick: null, conf: 0 };
    if (k === 'chat') {
      if (chatWs?.readyState !== 1 || !chatWs.klaar) { G.lives.chat = true; meld('De Twitch-chat is niet verbonden. De hulplijn is niet verbruikt.'); }
      else { G.vote = { open: true, by: {}, n: [0, 0, 0, 0], total: 0, end: Date.now() + MILLI.voteSeconds * 1000 }; clearTimeout(voteT); voteT = setTimeout(() => sluitStem(), MILLI.voteSeconds * 1000); }
    }
    bij();
  }
  function sluitStem(stil) { clearTimeout(voteT); if (!G?.vote?.open) return; G.vote.open = false; if (!stil) bij(); }
  let vt = 0;
  function stem(wie, tekst) {
    if (!G?.vote?.open) return;
    const m = /^\W*([a-d])\W*$/i.exec(tekst); if (!m) return;
    const i = m[1].toLowerCase().charCodeAt(0) - 97, v = G.vote; if (G.q.opts[i] === null) return;
    if (Object.hasOwn(v.by, wie)) v.n[v.by[wie]]--; else v.total++;
    v.by[wie] = i; v.n[i]++;
    if (!vt) vt = setTimeout(() => { vt = 0; if (G?.vote?.open) { const S = beeld(); zend(act?.conn, { t: 'S', S }); teken(); } }, 500);
  }
  function onthul() {
    if (G.phase !== 'lock') return;
    if (G.sel !== G.q.good) return einde('fout');
    G.right++; if (G.right === N) return einde('win'); G.phase = 'reveal'; bij();
  }
  function einde(how) { sluitStem(true); if (G.nabil?.pick == null) G.nabil = null; G.how = how; G.score = how === 'fout' || how === 'tijd' ? vast(G.right) : verdiend(G.right); G.phase = 'end'; bij(); }
  function kies(x) {
    if (G) return; queue = queue.filter(y => y !== x); act = x; zicht = false; prev = null; $('vSpeler').srcObject = null;
    G = { uid: x.uid, naam: x.naam, right: 0, level: 0, nr: 0, phase: 'intro', q: null, sel: null, cam: true, vote: null, nabil: null, score: 0, lives: { ff: true, chat: true, nabil: true, pas: true } };
    laatZien(); bel(); rij(); bij();
  }
  function klaar(uit) {
    clearTimeout(voteT); if (uit) { zend(act?.conn, { t: 'weg' }); } else zend(act?.conn, { t: 'klaar' });
    const a = act; act = null; G = null; ss.set(SK, null); $('vSpeler').srcObject = null; setTimeout(() => { a?.call?.close(); if (uit) a?.conn?.close(); }, 400); teken(); rij();
  }

  // Twitch-chat meelezen (anoniem, alleen lezen)
  function chat() {
    const w = chatWs = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
    w.onopen = () => { w.send('NICK justinfan' + (10000 + rnd(80000))); w.send('JOIN #' + MILLI.channel); };
    w.onmessage = e => { for (const r of String(e.data).split('\r\n')) {
      if (r.startsWith('PING')) w.send('PONG' + r.slice(4));
      else if (/ (366|ROOMSTATE|JOIN) /.test(r) && !r.includes('PRIVMSG')) { w.klaar = true; st('stChat', true, 'Chat verbonden'); }
      else { const m = /^:(\w+)!\S+ PRIVMSG #\S+ :(.*)$/.exec(r); if (m) stem(m[1], m[2].trim()); }
    } };
    w.onclose = () => { st('stChat', false, 'Chat niet verbonden'); setTimeout(chat, 4000); };
  }

  // Tekenen
  function rij() {
    queue.forEach((x, i) => zend(x.conn, { t: 'queue', pos: i + 1, n: queue.length }));
    $('wTel').textContent = `Klaar om te spelen: ${queue.length}`;
    const uit = spelers.filter(p => p.uid !== act?.uid && !queue.some(x => x.uid === p.uid)).map(p => p.username);
    $('nogUit').textContent = uit.length ? 'Nog geen camera aan: ' + uit.slice(0, 8).join(', ') + (uit.length > 8 ? ` en ${uit.length - 8} anderen` : '') : '';
    $('rijen').hidden = !!G; $('rijen').innerHTML = '';
    queue.forEach(x => { const li = document.createElement('li'), s = document.createElement('span'), d = document.createElement('div'); s.textContent = x.naam;
      const a = document.createElement('button'); a.type = 'button'; a.className = 'knop s'; a.textContent = 'Laat spelen'; a.onclick = () => kies(x); d.append(a); li.append(s, d); $('rijen').append(li); });
    if (!G) knoppen();
  }
  function teken() {
    $('nSpeler').textContent = G ? G.naam : 'Speler';
    if (G) drawBoard(beeld(), 'host');
    else { drawBoard({ phase: 'intro', level: 0, right: 0, lives: { ff: true, chat: true, nabil: true, pas: true } }, 'host'); $('vraag').textContent = 'Wie wil een millie'; $('pSpeler').textContent = 'Wie durft?'; $('pSpeler').hidden = false; $('camS').classList.remove('dicht'); }
    const u = new Set(ls.get('milli.used') || []); $('stVr').textContent = 'Nieuwe spellen over: ' + Math.min(...bank.map(l => l.filter(q => !u.has(q[0])).length));
    knoppen(); if (!$('wTel').textContent) rij();
  }
  function knoppen() {
    const k = $('knoppen'); k.innerHTML = ''; weg = false;
    const b = (t, f, c = '') => { const x = document.createElement('button'); x.type = 'button'; x.className = 'knop s ' + c; x.textContent = t; x.onclick = f; k.append(x); return x; };
    const p = t => { const x = document.createElement('b'); x.textContent = t; k.append(x); };
    if (!G) return p(queue.length ? 'Kies wie er mag spelen.' : 'Accepteer spelers in de lobby. Wie zijn camera aanzet, komt hieronder te staan.');
    if (G.phase === 'intro') b('Start vraag 1', () => { trek(); bij(); });
    if (G.phase === 'q') {
      if (G.op) { p('De tijd is om!'); b(`Geef ${MILLI.extraSeconds} seconden extra`, () => { G.op = false; G.tLeft = MILLI.extraSeconds * 1000; bij(); }); b('Stop het spel', () => einde('tijd'), 'licht'); }
      else if (G.vote?.open) b('Stop stemmen', () => sluitStem());
      else if (G.nabil && G.nabil.pick == null) {
        p('Jouw gok:'); LET.forEach((l, i) => { if (G.q.opts[i] !== null) b(l, () => { G.nabil = { pick: i, conf }; bij(); }, 'kl'); });
        const s = document.createElement('select'); s.setAttribute('aria-label', 'Hoe zeker ben je?'); CONF.forEach((c, i) => s.add(new Option(c, i, false, i === conf))); s.onchange = () => { conf = +s.value; }; k.append(s);
      } else b(G.pauze ? 'Klok weer aan' : 'Klok op pauze', () => { G.pauze = !G.pauze; bij(); }, 'licht');
    }
    if (G.phase === 'lock') b('Onthul het antwoord', onthul);
    if (G.phase === 'reveal') b('Volgende vraag', () => { G.level++; trek(); bij(); });
    if (G.phase === 'end') b('Volgende speler', () => klaar());
    if (act?.conn) b(zicht ? 'Verberg speler' : 'Toon speler', () => { zicht = !zicht; laatZien(); }, zicht ? 'licht' : '');
    if (G.phase !== 'end') { const x = b('Verwijder speler', () => { if (weg) klaar(true); else { weg = true; x.textContent = 'Zeker weten?'; } }, 'licht'); }
  }
}
