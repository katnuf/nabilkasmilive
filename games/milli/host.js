// Kant van Nabil: kiest spelers, trekt vragen en is de baas over het spel.
export default async function (spel) {
  const laad = f => new Promise((ok, nee) => { const s = document.createElement('script'); s.src = f + '?v=49'; s.onload = ok; s.onerror = nee; document.head.append(s); });
  await laad('vragen.js'); await laad('extra.js').catch(e => console.error(e));
  const SK = 'milli.game.' + spel.sid;
  const ss = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { } } };
  const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
  const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const schud = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  let bank, stream, peer, spelers = [], zetten = [], conns = new Set(), G = null, act = null, queue = [], voteT, chatWs, weg = false, zicht = true, herlaad = false, stuk = null, krap = false;
  const st = (id, ok, t) => { $(id).className = 'st ' + (ok === null ? '' : ok ? 'ja' : 'nee'); $(id).textContent = t; };

  // Vragenlijst openen met de regiecode
  async function open(pw, B = MILLI_BANK) {
    const b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.toUpperCase().replace(/[^A-Z0-9]/g, '')), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b(B.s), iterations: B.n, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(B.iv) }, key, b(B.d))));
  }

  // Camera en microfoon van Nabil. Is de camera bezet (OBS, Streamlabs), dan de volgende proberen, anders alleen geluid.
  const lijst = async () => {
    try {
      for (const d of await navigator.mediaDevices.enumerateDevices()) {
        const sel = d.kind === 'videoinput' ? $('cam') : d.kind === 'audioinput' ? $('mic') : null;
        if (sel && d.deviceId && d.label && ![...sel.options].some(o => o.value === d.deviceId)) sel.add(new Option(d.label, d.deviceId));
      }
    } catch { }
  };
  async function pakCam() {
    const o = ls.get('milli.host') || {}, md = navigator.mediaDevices;
    let s; try { s = await openCam(o.cam, o.mic); } catch (e) {
      if (e?.name === 'NotAllowedError') throw e;
      const au = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      const a = await md.getUserMedia({ audio: { ...au, ...(o.mic ? { deviceId: { exact: o.mic } } : {}) } }).catch(() => md.getUserMedia({ audio: au }));
      let v; for (const d of (await md.enumerateDevices()).filter(d => d.kind === 'videoinput')) { try { v = await md.getUserMedia({ video: { deviceId: { exact: d.deviceId }, width: { ideal: 960 }, height: { ideal: 540 } } }); break; } catch { } }
      s = new MediaStream([...(v?.getTracks() || []), ...a.getTracks()]);
    }
    const nietMeer = stream; stream = s; $('vNabil').srcObject = s;
    const beeld = s.getVideoTracks().length > 0; $('pNabil').textContent = beeld ? '' : 'Camera bezet'; $('pNabil').hidden = beeld;
    if (!beeld) { $('camInst').open = true; meld('Je camera is in gebruik door een ander programma. Je geluid werkt wel. Zet in OBS of Streamlabs de virtuele camera aan en kies die bij Camera en microfoon.'); }
    await lijst();
    for (const [k, t] of [['cam', s.getVideoTracks()[0]], ['mic', s.getAudioTracks()[0]]]) { const id = t?.getSettings().deviceId; if ([...$(k).options].some(x => x.value === id)) $(k).value = id; }
    $('camAan').hidden = beeld; meter(s);
    if (act?.conn) bel(); nietMeer?.getTracks().forEach(t => t.stop());
  }
  $('camAan').onclick = () => { wakeAudio(); pakCam().catch(camStuk); };
  // Laat zien of de microfoon van Nabil geluid oppikt
  let mt2;
  function meter(s) {
    clearInterval(mt2); if (!s.getAudioTracks().length) return; wakeAudio(); if (!ac) return;
    const an = ac.createAnalyser(), src = ac.createMediaStreamSource(s), d = new Uint8Array(512); an.fftSize = 512; src.connect(an); let top = 0;
    mt2 = setInterval(() => { an.getByteTimeDomainData(d); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x - 128)); top = Math.max(m, top * .8); $('micT').textContent = top > 4 ? 'Je microfoon doet het' : 'Praat even om je microfoon te testen'; }, 200);
  }
  const camStuk = e => { $('camInst').open = true; $('camAan').hidden = false; $('pNabil').textContent = 'Geen camera en microfoon'; $('pNabil').hidden = false; meld(camFout(e)); console.error(e); };
  for (const k of ['cam', 'mic']) $(k).onchange = () => { ls.set('milli.host', { ...ls.get('milli.host'), cam: $('cam').value, mic: $('mic').value }); pakCam().catch(camStuk); };
  // Volume geldt meteen voor Nabil en voor de speler
  let hardT; function hard(m, e) { zetVolume(m, e); $('volM').value = m; $('volE').value = e; $('volMt').textContent = m; $('volEt').textContent = e; clearTimeout(hardT); hardT = setTimeout(() => { if (G) bij(); }, 150); }
  $('groot').onclick = e => { wakeAudio(); vergroot(); e.currentTarget.blur(); };
  const toets = e => {
    const bron = e.target.ownerDocument?.activeElement; if (e.repeat || e.ctrlKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(bron?.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); bron?.blur(); ($('klaarzone').hidden ? $('knoppen').querySelector('.knop:not(.licht):not(.kl)') : $('klaarzone').querySelector('.knop'))?.click(); }
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { e.preventDefault(); hard(Math.max(0, Math.min(100, volume.m + (e.code === 'ArrowUp' ? 5 : -5))), volume.e); }
    if (/^Digit[1-4]$/.test(e.code)) zetModus(MODI[+e.code.at(-1) - 1][0]);
    if (/^Key[A-D]$/.test(e.code)) gok(e.code.charCodeAt(3) - 65);
    if (e.code === 'KeyV' && act?.conn) wisselZicht();
  };
  addEventListener('keydown', toets);

  // De bediening in een eigen venster (regie.html), zodat de kijkers alleen het spel zien. Dicht = alles komt terug in de balk bovenaan.
  const Rg = $('regie'); let venster = null, paneel = null;
  const terugHalen = () => { if (Rg.ownerDocument !== document) { const c = $('cadeau'); $('zaal').append(Rg); $('stage').append(c); } venster = null; regieDoc = null; document.body.classList.remove('los'); };
  const regieIn = w => {
    paneel = w;
    if (venster && venster !== w && !venster.closed) return; venster = w; const c = $('cadeau'); w.document.body.append(Rg); Rg.querySelector('#knoppen').after(c); regieDoc = w.document; document.body.classList.add('los', 'groot');
    w.addEventListener('keydown', toets); w.addEventListener('pointerdown', () => wakeAudio()); w.addEventListener('pagehide', () => { if (venster === w) terugHalen(); });
  };
  setInterval(() => { if (venster?.closed) terugHalen(); }, 1000);
  function openRegie(stil) {
    if (paneel && !paneel.closed) { paneel.focus(); return true; }
    const p = ls.get('milli.venster') || {}, b = p.w > 300 ? p.w : Math.min(980, screen.availWidth), h = p.h > 300 ? p.h : Math.min(860, screen.availHeight - 60);
    let w = null; try { w = paneel = window.open('regie.html?v=49', 'milli-regie', `popup,width=${b},height=${h},left=${p.x ?? (screen.availLeft || 0) + 20},top=${p.y ?? (screen.availTop || 0) + 20}`); } catch { }
    if (!w && !stil) meld('Je browser hield het venster tegen. Sta pop-ups toe voor deze site en klik op Hostpaneel openen.'); return !!w;
  }
  $('losKnop').onclick = () => openRegie();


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
      setTimeout(() => { if (conns.has(c) && !c.open) mislukt(c); }, 9000); c.on('open', () => { if (stuk) { stuk = null; rij(); } });
      c.on('close', () => los(c)); c.on('error', () => los(c));
      setTimeout(() => { if (!c.uid) { c.close(); conns.delete(c); } }, 30000);
    });
  }
  // Speler is wel gevonden, maar beeld en geluid komen niet door
  function mislukt(c) { const z = zetten.find(z => z.type === 'peer' && z.value === c.peer), p = z && spelers.find(p => p.uid === z.uid); if (!p || G) return; stuk = { peer: c.peer, naam: p.username }; rij(); }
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
    if (m.t === 'stop' && m.q === G.nr && cadIs()[G.right - 1] && !bezig() && (G.phase === 'q' || G.phase === 'reveal')) return einde('stop');
    if (m.t === 'door' && m.q === G.nr && G.phase === 'reveal') return volgende();
    if (G.phase !== 'q' || bezig() || m.q !== G.nr) return;
    if (m.t === 'pick' && Number.isInteger(m.i) && m.i >= 0 && m.i < 4 && G.q.opts[m.i] !== null) { if (G.sel === m.i) return; G.sel = m.i; return bij(); }
    if (m.t === 'life' && LIFES.some(l => l[0] === m.k) && G.lives[m.k]) hulp(m.k);
  }
  setInterval(() => {
    const nu = Date.now();
    for (const x of queue) { zend(x.conn, { t: 'hi' }); if (nu - (x.conn.seen || nu) > 75000) x.conn.close(); }
    if (act?.conn) { zend(act.conn, { t: 'hi' }); if (nu - (act.conn.seen || nu) > 20000) act.conn.close(); }
  }, 4000);

  function bel() {
    if (!act?.conn || !stream) return; act.call?.close();
    const c = act.call = peer.call(act.conn.peer, stream, { metadata: { ruim: !krap } }); if (!c) return; stil();
    krap ? zuinig(c, 140, 270) : zuinig(c, 500, 360);   /* de speler ziet Nabil klein in beeld */
    $('pSpeler').textContent = 'Camera van de speler laden…'; $('pSpeler').hidden = false;
    c.on('stream', s => { if (act?.call !== c) return; $('vSpeler').srcObject = s; $('vSpeler').play().catch(() => { }); laatZien(); });
  }
  // Speler verborgen? Dan gaan ook het beeld en geluid van Nabil niet meer naar hem toe, tot Nabil hem weer toont. Kijkers merken daar niks van.
  function stil() {
    const c = act?.call, pc = c?.peerConnection; if (!pc || !stream) return;
    for (const t of pc.getTransceivers()) t.sender.replaceTrack(zicht ? stream.getTracks().find(x => x.kind === t.receiver.track.kind) || null : null).then(() => zicht && pc.zuinig?.()).catch(e => { console.error(e); if (!zicht) c.close(); });
  }
  function wisselZicht() {
    zicht = !zicht; if (G) G.dicht = !zicht;
    if (zicht && !act?.call?.open) bel(); else stil();
    laatZien(); if (G) bij();
  }
  function laatZien() { $('camS').classList.toggle('dicht', !zicht); $('vSpeler').muted = !zicht; const p = $('pSpeler'); if (!$('vSpeler').srcObject) return; p.hidden = zicht; if (!zicht) p.textContent = 'Even verborgen'; knoppen(); }

  // Het spel
  const bezig = () => !!(G.vote?.open || (G.nabil && G.nabil.pick == null) || G.cam === false || G.op || G.flits || G.riser || G.show);
  const beeld = () => ({ naam: G.naam, dicht: !zicht || undefined, cad: cadIs(), flits: G.flits || undefined, halve: G.flits === 'ff' ? G.halve : undefined, show: G.show ? { k: G.show.k, left: Math.max(0, G.show.end - Date.now()) } : undefined, riser: G.riser || undefined, won: G.won || undefined, vol: { m: volume.m, e: volume.e }, op: G.op || undefined, timer: G.q ? { left: G.tEnd ? Math.max(0, G.tEnd - Date.now()) : G.tLeft, run: !!G.tEnd } : null, phase: G.phase, level: G.level, right: G.right, nr: G.nr, sel: G.sel, lives: G.lives, how: G.how, score: G.score, prijs: G.prijs || undefined, busy: bezig(), q: G.q && { text: G.q.text, opts: G.q.opts }, good: G.phase === 'reveal' || G.phase === 'end' ? G.q?.good : undefined, nabil: G.nabil, vote: G.vote && { open: G.vote.open, n: G.vote.n, total: G.vote.total, left: Math.max(0, G.vote.end - Date.now()) } });
  // De klok loopt alleen als de speler echt kan antwoorden
  function klok() {
    const loop = G.phase === 'q' && G.sel == null && !bezig() && !G.pauze && !!act?.conn;
    if (loop && !G.tEnd) G.tEnd = Date.now() + G.tLeft;
    if (!loop && G.tEnd) { G.tLeft = Math.max(0, G.tEnd - Date.now()); G.tEnd = null; }
  }
  setInterval(() => { if (G?.tEnd && Date.now() >= G.tEnd) { G.tLeft = 0; G.tEnd = null; G.op = true; bij(); } }, 200);
  function volgende() { if (G?.phase !== 'reveal') return; G.level++; trek(); if (G.level === N - 1) speelShow('laatste'); else bij(); }
  // Openingsshow bij de start en de animatie bij de laatste vraag: pas als die klaar is, loopt de klok en mag de speler kiezen
  let showT; function speelShow(k) { const ms = MILLI.showSeconds * 1000; clearTimeout(showT); if (ms > 0) { G.show = { k, end: Date.now() + ms }; const g = G; showT = setTimeout(() => { if (G === g) naShow(); }, ms); } bij(); }
  function naShow() { clearTimeout(showT); if (G?.show) { G.show = null; bij(); } }
  // Vraag Nabil: één klik op A, B, C of D
  function gok(i) { if (!G?.nabil || G.nabil.pick != null || !G.q || G.q.opts[i] == null) return; G.nabil = { pick: i }; bij(); }
  $('nabilKies').onclick = e => { const b = e.target.closest('button'); if (b) gok(+b.dataset.i); };

  // Beeld kiezen: alles, alleen Nabil, alleen de speler of allebei groot. Gebeurt er iets in het spel, dan springt het beeld terug naar Main.
  const MODI = [['main', 'Main'], ['cam1', 'Camera 1'], ['cam2', 'Camera 2'], ['cams', "Camera's"]]; let modus = 'main', mk = '';
  function zetModus(m) { modus = m; $('stage').dataset.m = m; for (const b of $('modi').children) b.setAttribute('aria-pressed', b.dataset.m === m); }
  $('modi').replaceChildren(...MODI.map(([m, t]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.m = m; b.textContent = t; b.onclick = () => { zetModus(m); b.blur(); }; return b; })); zetModus('main');
  function modusBij() { const k = [G.nr, G.riser, G.flits, G.op, G.nabil?.pick, G.phase === 'end'].join('|'); if (k !== mk) { mk = k; if (G.phase === 'q' || G.phase === 'end') zetModus('main'); } }

  // Telefoonversie: een tweede venster dat dit spel staand laat zien (telefoon.js haalt hier steeds het beeld op)
  let tel; const zichtbaar = id => $(id).hidden ? '' : $(id).textContent;
  window.milliGok = gok;
  window.milliBeeld = () => ({ S: G ? beeld() : null, cad: cadIs(), modus, dicht: !!G && !zicht, nabil: stream || null, speler: G ? $('vSpeler').srcObject : null, pS: zichtbaar('pSpeler'), pN: zichtbaar('pNabil') });
  function openTel(stil) {
    if (tel && !tel.closed) { tel.focus(); return true; }
    const h = Math.min(960, screen.availHeight - 80), w = Math.round(h * 9 / 16);
    tel = window.open(new URL('?tel=1&v=49', location.origin + location.pathname), 'milli-tel', `popup,width=${w},height=${h},left=${Math.max(0, (screen.availLeft || 0) + screen.availWidth - w - 20)},top=${(screen.availTop || 0) + 10}`);
    if (!tel && !stil) meld('Je browser hield de telefoonversie tegen. Sta pop-ups toe voor deze site en klik op Telefoonversie openen.');
    return !!tel;
  }
  $('telKnop').onclick = () => { ls.set('milli.telOok', true); openTel(); };
  addEventListener('keydown', () => wakeAudio());
  addEventListener('pointerdown', () => { wakeAudio(); if ($('vSpeler').srcObject && $('vSpeler').paused) $('vSpeler').play().catch(() => { }); });

  function bij() { klok(); modusBij(); ss.set(SK, G); const S = beeld(); zend(act?.conn, { t: 'S', S }); soundFor(S); teken(); }
  // Welke vragen al zijn geweest: als korte codes, ook in de cloud zodat het op elke computer klopt
  const code = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); };
  const used = new Set((ls.get('milli.used') || []).map(code).concat(ls.get('milli.geweest') || [])); let gebT;
  const vrijeVragen = l => l.filter(q => !used.has(code(q[0])));
  function bewaarGebruikt() { ls.set('milli.geweest', [...used]); clearTimeout(gebT); gebT = setTimeout(() => spel.zetInstelling('gebruikt', { h: [...used].join(' ') }).catch(console.error), 1500); }
  const soort = t => (t.match(/^(Wat betekent|Wie schreef|Wie componeerde|Wie regisseerde|\S+ \S+ \S+)/) || [t])[0];
  function trek() {
    const alle = bank[G.level]; let vrij = vrijeVragen(alle);
    if (!vrij.length) { alle.forEach(q => used.delete(code(q[0]))); vrij = alle.filter(q => q[0] !== G.q?.text); meld(`Alle vragen van niveau ${G.level + 1} zijn geweest, ze worden opnieuw gebruikt.`); }
    // De leuke vragen (bekende mensen, series, straattaal, raadsels) staan vooraan in elk niveau: die komen twee van de drie keer
    const isLeuk = q => alle.indexOf(q) < (alle.leuk || 0), l = vrij.filter(isLeuk), g = vrij.filter(q => !isLeuk(q)); if (l.length && g.length) vrij = rnd(3) ? l : g;
    // Liever niet twee keer hetzelfde soort vraag in één spel
    const gehad = G.soorten || (G.soorten = []), anders = vrij.filter(q => !gehad.includes(soort(q[0]))); if (anders.length) vrij = anders;
    const q = vrij[rnd(vrij.length)]; gehad.push(soort(q[0])); used.add(code(q[0])); bewaarGebruikt();
    const o = schud([1, 2, 3, 4]);
    Object.assign(G, { tLeft: MILLI.seconds * 1000, tEnd: null, op: false, phase: 'q', nr: (G.nr || 0) + 1, sel: null, vote: null, nabil: null, half: false, q: { text: q[0], opts: o.map(i => q[i]), good: o.indexOf(1) } });
  }
  // 50-50: welke twee vallen weg. Dat is al bekend bij het begin, want de animatie laat het zien
  const kiesHalve = () => { G.halve = schud([0, 1, 2, 3].filter(i => i !== G.q.good)).slice(0, 2).sort(); };
  function halveer() { for (const i of G.halve) G.q.opts[i] = null; G.half = true; if (G.q.opts[G.sel] === null) G.sel = null; G.nabil = G.nabil?.pick != null && G.q.opts[G.nabil.pick] === null ? null : G.nabil; }
  function startStem() { G.vote = { open: true, by: {}, n: [0, 0, 0, 0], total: 0, end: Date.now() + MILLI.voteSeconds * 1000 }; clearTimeout(voteT); voteT = setTimeout(() => sluitStem(), MILLI.voteSeconds * 1000); }
  // Eerst groot in beeld "Hulplijn ingeschakeld", daarna pas de hulplijn zelf
  function hulp(k) {
    if (k === 'chat' && (chatWs?.readyState !== 1 || !chatWs.klaar)) return meld('De Twitch-chat is niet verbonden. De hulplijn is niet verbruikt.');
    if (k === 'ff') kiesHalve();
    G.lives[k] = false; G.flits = k; bij(); const g = G; setTimeout(() => { if (G === g && G.flits === k) zetHulp(k); }, MILLI.flitsSeconds * 1000);
  }
  function zetHulp(k) {
    G.flits = null;
    // Pas: hulplijnen die al waren ingezet, gaan mee naar de nieuwe vraag. De chat en Nabil denken dan opnieuw mee
    if (k === 'pas') { const half = G.half, chat = !!G.vote, nabil = !!G.nabil; trek(); if (half) { kiesHalve(); halveer(); } if (nabil) G.nabil = { pick: null }; if (chat && chatWs?.klaar) startStem(); }
    if (k === 'ff') halveer();
    if (k === 'nabil') G.nabil = { pick: null };
    if (k === 'chat') startStem();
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
    if (G.phase !== 'q' || G.sel == null || bezig()) return;
    // Eerst de spanning, dan pas goed of fout. Vanaf nu kan de speler niet meer wisselen.
    G.riser = true; bij(); const g = G; setTimeout(() => { if (G === g && G.riser) uitslag(); }, (GEL.riser?.[1] || 0) * 1000);
  }
  function uitslag() {
    G.riser = false;
    if (G.sel !== G.q.good) return einde('fout');
    G.right++; if (G.right === N) return einde('win'); G.phase = 'reveal'; bij();
  }
  function einde(how) { sluitStem(true); G.flits = G.show = null; G.op = false; if (G.nabil?.pick == null) G.nabil = null; G.how = how; G.score = how === 'fout' || how === 'tijd' ? 0 : verdiend(G.right); G.phase = 'end'; const cv = cadVan(); G.won = how === 'win' || cv >= 0; bij(); if (cv >= 0) geefVast(cv); }
  // Na elk spel vult Nabil in wat de speler heeft gewonnen. Het cadeau komt op het account van de speler te staan.
  function vraagCadeau() {
    const oud = ls.get('milli.cadeaus') || []; $('cadEerder').replaceChildren(...oud.map(c => new Option(c)));
    $('cadWie').textContent = 'Wat heeft ' + G.naam + ' gewonnen?'; $('cadWat').value = ''; $('cadeau').hidden = false; $('cadWat').focus();
  }
  $('cadNiet').onclick = () => { $('cadeau').hidden = true; if (G) { G.prijs = null; bij(); } };
  $('cadeau').onsubmit = async e => {
    e.preventDefault(); const p = $('cadWat').value.trim(), g = G; if (!g || !p) return $('cadWat').focus();
    const k = e.target.querySelector('.knop'); k.disabled = true;
    try {
      await geef(g, p); $('cadeau').hidden = true;
      ls.set('milli.cadeaus', [p, ...(ls.get('milli.cadeaus') || []).filter(x => x !== p)].slice(0, 12)); if (G === g) bij();
    } catch (err) { console.error(err); meld('Het cadeau is niet opgeslagen. Probeer het opnieuw.'); }
    k.disabled = false;
  };
  const geef = async (g, p) => { await spel.geefCadeau(g.id, g.uid, g.naam, p); g.prijs = p; };
  // Cadeaus van vandaag: per vraag een vinkje (is er nog) en een naam. Blijft bewaard op deze computer.
  const cads = MILLI.ladder.map((_, i) => ({ is: false, wat: '', ...(ls.get('milli.cads') || [])[i] }));
  const cadIs = () => cads.map(c => c.is), cadNaam = i => cads[i].wat.trim() || 'Cadeau ' + (i + 1);
  const cadVan = () => G?.phase === 'end' && ['stop', 'win'].includes(G.how) && G.right && cads[G.right - 1].is ? G.right - 1 : -1;
  function tekenCads() {
    $('cadRijen').replaceChildren(...cads.map((c, i) => {
      const r = document.createElement('div'), v = document.createElement('input'), t = document.createElement('input'), n = document.createElement('label');
      v.type = 'checkbox'; v.id = 'cad' + i; v.checked = c.is; n.htmlFor = v.id; n.textContent = i + 1; t.type = 'text'; t.maxLength = 80; t.value = c.wat; t.placeholder = 'Cadeau ' + (i + 1); t.setAttribute('aria-label', 'Naam van cadeau ' + (i + 1));
      v.onchange = () => { c.is = v.checked; bewaar(); }; t.oninput = () => { c.wat = t.value; if (t.value.trim() && !v.checked) c.is = v.checked = true; bewaar(); };
      r.append(v, n, t); return r;
    }));
  }
  function bewaar() { ls.set('milli.cads', cads); if (G) bij(); else { teken(); rij(); } }
  // Claimt de speler een cadeau van de lijst, dan staat het meteen op zijn account
  let geeft = false;
  async function geefVast(i) {
    if (geeft) return; const g = G; geeft = true; knoppen();
    try { await geef(g, cadNaam(i)); cads[i].is = false; cads[i].wat = ''; geeft = false; tekenCads(); bewaar(); }
    catch (err) { console.error(err); geeft = false; meld('Het cadeau is niet opgeslagen. Probeer het opnieuw.'); knoppen(); }
  }
  function kies(x) {
    if (G) return; queue = queue.filter(y => y !== x); act = x; zicht = true; wakeAudio(); prev = null; $('vSpeler').srcObject = null;
    G = { id: Date.now(), uid: x.uid, naam: x.naam, right: 0, level: 0, nr: 0, phase: 'intro', q: null, sel: null, cam: true, vote: null, nabil: null, score: 0, lives: { ff: true, chat: true, nabil: true, pas: true } }; mk = '';
    laatZien(); bel(); rij(); bij();
  }
  function klaar(uit) {
    clearTimeout(voteT); if (uit) { zend(act?.conn, { t: 'weg' }); } else zend(act?.conn, { t: 'klaar' });
    const a = act; act = null; G = null; ss.set(SK, null); $('vSpeler').srcObject = null; setTimeout(() => { a?.call?.close(); if (uit) a?.conn?.close(); }, 400); teken(); rij();
  }

  // Chat in het streambeeld. Verwijderde berichten en bans verdwijnen hier ook.
  function chatRegel(wie, tekst, tag) {
    const d = document.createElement('p'), b = document.createElement('b'); d.dataset.u = wie; d.dataset.id = tag.id || '';
    b.textContent = (tag['display-name'] || wie) + ': '; b.style.setProperty('--k', /^#[0-9a-f]{6}$/i.test(tag.color) ? tag.color : ['#ff8a1f', '#ffc64a', '#ff6b6b', '#6be0a0', '#7ab8ff', '#d79bff'][[...wie].reduce((a, c) => a + c.charCodeAt(0), 0) % 6]); d.append(b);
    const t = [...tekst.replace(/^\u0001ACTION (.*)\u0001$/, '$1')], em = [];
    for (const x of (tag.emotes || '').split('/')) { const [id, p] = x.split(':'); for (const q of (p || '').split(',')) { const [i, j] = q.split('-').map(Number); if (/^\w+$/.test(id) && j >= i) em.push([i, j, id]); } }
    let n = 0; for (const [i, j, id] of em.sort((a, c) => a[0] - c[0])) { if (i < n) continue; d.append(t.slice(n, i).join('')); const im = new Image(); im.src = `https://static-cdn.jtvnw.net/emoticons/v2/${id}/default/dark/2.0`; im.alt = t.slice(i, j + 1).join(''); d.append(im); n = j + 1; }
    d.append(t.slice(n).join('')); $('chatIn').append(d); while ($('chatIn').children.length > 40) $('chatIn').firstChild.remove();
  }

  // Twitch-chat meelezen (anoniem, alleen lezen)
  function chat() {
    const w = chatWs = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
    w.onopen = () => { w.send('CAP REQ :twitch.tv/tags twitch.tv/commands'); w.send('NICK justinfan' + (10000 + rnd(80000))); w.send('JOIN #' + MILLI.channel); };
    w.onmessage = e => { for (const ruw of String(e.data).split('\r\n')) {
      const sp = ruw[0] === '@' ? ruw.indexOf(' ') : -1, r = ruw.slice(sp + 1), tag = {};
      if (sp > 0) for (const x of ruw.slice(1, sp).split(';')) { const i = x.indexOf('='); tag[x.slice(0, i)] = x.slice(i + 1); }
      if (r.startsWith('PING')) w.send('PONG' + r.slice(4));
      else if (/^\S+ CLEARCHAT /.test(r)) { const u = / :(\w+)$/.exec(r)?.[1]; for (const d of [...$('chatIn').children]) if (!u || d.dataset.u === u) d.remove(); }
      else if (/^\S+ CLEARMSG /.test(r)) { for (const d of [...$('chatIn').children]) if (d.dataset.id === tag['target-msg-id']) d.remove(); }
      else if (/ (366|ROOMSTATE|JOIN) /.test(r) && !r.includes('PRIVMSG')) { w.klaar = true; st('stChat', true, 'Chat verbonden'); }
      else { const m = /^:(\w+)!\S+ PRIVMSG #\S+ :(.*)$/.exec(r); if (m) { stem(m[1], m[2].trim()); chatRegel(m[1], m[2], tag); } }
    } };
    w.onclose = () => { st('stChat', false, 'Chat niet verbonden'); setTimeout(chat, 4000); };
  }

  // Tekenen
  function rij() {
    queue.forEach((x, i) => zend(x.conn, { t: 'queue', pos: i + 1, n: queue.length, cad: cadIs() }));
    $('wTel').textContent = `Klaar om te spelen: ${queue.length}`;
    const uit = spelers.filter(p => p.uid !== act?.uid && !queue.some(x => x.uid === p.uid)).map(p => p.username);
    $('nogUit').textContent = uit.length ? 'Nog geen camera aan: ' + uit.slice(0, 8).join(', ') + (uit.length > 8 ? ` en ${uit.length - 8} anderen` : '') : '';
    $('rijen').hidden = !!G; $('rijen').innerHTML = '';
    const z = $('klaarzone'); z.hidden = !!G || (!queue.length && !stuk); z.innerHTML = '';
    if (!G && !queue.length && stuk) { const h = document.createElement('b'), a = document.createElement('button'); h.textContent = stuk.naam + ' kan geen verbinding maken'; a.type = 'button'; a.className = 'knop'; a.textContent = 'Verbinding instellen'; a.onclick = naarNet; z.append(h, a); }
    if (!G && queue.length) { const h = document.createElement('b'); h.textContent = queue.length === 1 ? queue[0].naam + ' is er klaar voor!' : queue.length + ' spelers zijn er klaar voor!'; z.append(h);
      queue.slice(0, 4).forEach(x => { const a = document.createElement('button'); a.type = 'button'; a.className = 'knop'; a.textContent = 'Verbind met ' + x.naam; a.onclick = () => kies(x); z.append(a); }); }
    queue.forEach(x => { const li = document.createElement('li'), s = document.createElement('span'), d = document.createElement('div'); s.textContent = x.naam;
      const a = document.createElement('button'); a.type = 'button'; a.className = 'knop s'; a.textContent = 'Verbind'; a.onclick = () => kies(x); d.append(a); li.append(s, d); $('rijen').append(li); });
    if (!G) knoppen();
  }
  function teken() {
    if (G?.phase !== 'end') $('cadeau').hidden = true;
    $('nSpeler').textContent = G ? G.naam : 'Speler';
    if (G) drawBoard(beeld(), 'host');
    else { drawBoard({ phase: 'intro', level: 0, right: 0, lives: { ff: true, chat: true, nabil: true, pas: true }, cad: cadIs() }, 'host'); muziek(null); $('vraag').textContent = 'Wie wil een millie'; $('pSpeler').textContent = 'Wie durft?'; $('pSpeler').hidden = false; $('camS').classList.remove('dicht'); }
    $('stVr').textContent = bank.flat().length + ' vragen in het spel. Nieuwe spellen over: ' + Math.min(...bank.map(l => vrijeVragen(l).length));
    knoppen(); if (!$('wTel').textContent) rij();
  }
  // In het hostpaneel staat ook de vraag met wat de speler kiest, zodat Nabil genoeg heeft aan dat ene venster. Het goede antwoord staat er pas na de onthulling.
  function regBeeld() {
    const d = $('regBeeld'), q = G?.q; d.hidden = !q; if (!q) return; const uit = G.phase === 'reveal' || G.phase === 'end';
    const h = document.createElement('b'), l = document.createElement('div'); h.textContent = q.text;
    l.append(...q.opts.map((o, i) => { const x = document.createElement('span'), n = document.createElement('i'); n.textContent = LET[i]; x.append(n, o ?? ''); x.className = [o === null && 'weg', G.sel === i && 'sel', uit && i === q.good && 'ok', uit && G.sel === i && i !== q.good && 'no'].filter(Boolean).join(' '); return x; }));
    d.replaceChildren(h, l);
  }
  function knoppen() {
    const k = $('knoppen'); k.innerHTML = ''; weg = false;
    const b = (t, f, c = '') => { const x = document.createElement('button'); x.type = 'button'; x.className = 'knop s ' + c; x.textContent = t; x.onclick = f; k.append(x); return x; };
    const p = t => { const x = document.createElement('b'); x.textContent = t; k.append(x); };
    regBeeld(); $('regNiv').textContent = !G || G.phase === 'intro' ? 'Hostpaneel van Nabil' : G.phase === 'end' ? G.right + ' van ' + N + ' goed' : 'Vraag ' + (G.level + 1) + ' van ' + N;
    if (!G) return p(queue.length ? 'Klik op Verbind. Jullie kunnen dan eerst praten.' : 'Wachten tot een speler zijn camera en geluid aanzet…');
    if (G.phase === 'intro') b('Start het spel', () => { trek(); speelShow('start'); });
    if (G.phase === 'q') {
      if (G.show) { p(G.show.k === 'start' ? 'De show begint…' : 'De laatste vraag…'); b('Overslaan', naShow, 'licht'); }
      else if (G.riser) p('Spannend…');
      else if (G.flits) p('Hulplijn ingeschakeld…');
      else if (G.op) { p('De tijd is om!'); b(`Geef ${MILLI.extraSeconds} seconden extra`, () => { G.op = false; G.tLeft = MILLI.extraSeconds * 1000; bij(); }); b('Stop het spel', () => einde('tijd'), 'licht'); }
      else if (G.vote?.open) b('Stop stemmen', () => sluitStem());
      else if (G.nabil && G.nabil.pick == null) {
        p('Wat denk jij? Klik, of druk op A, B, C of D.'); LET.forEach((l, i) => { if (G.q.opts[i] === null) return; const x = b(l, () => gok(i), 'kl'); x.style.setProperty('--k', ['var(--a)', 'var(--b2)', 'var(--c)', 'var(--d)'][i]); });
      } else if (G.sel != null) b('Laat antwoord zien', onthul);
      else b(G.pauze ? 'Klok weer aan' : 'Klok op pauze', () => { G.pauze = !G.pauze; bij(); }, 'licht');
    }
    if (G.phase === 'reveal') { p(G.naam + ' kiest nu zelf'); b('Volgende vraag voor hem', volgende, 'licht'); }
    if (G.phase === 'end') { const cv = G.prijs === undefined ? cadVan() : -1; if (geeft) return p('Cadeau opslaan…'); if (cv >= 0) b('Geef ' + cadNaam(cv), () => geefVast(cv));
      if (G.prijs === undefined) b(cv >= 0 ? 'Ander cadeau' : 'Zelf cadeau geven', vraagCadeau, 'licht'); b('Volgende speler', () => klaar(), G.prijs === undefined && cadVan() >= 0 ? 'licht' : ''); }
    if (act?.conn) b(zicht ? 'Verberg speler' : 'Toon speler', wisselZicht, zicht ? 'licht' : '');
    if (G.phase !== 'end') { const x = b('Verwijder speler', () => { if (weg) klaar(true); else { weg = true; x.textContent = 'Zeker weten?'; } }, 'licht'); }
  }

  // Openen: vragen uit de beveiligde instellingen, niks invullen
  const toon = id => { for (const x of ['laden', 'ipKeus', 'klaarK', 'formT', 'formH']) $(x).hidden = x !== id; };
  $('vNabil').muted = true; $('vNabil').classList.add('spiegel');
  const lees = t => { const L = []; for (const r of t.split(/[\n~]/)) { const x = r.trim(); if (!x) continue; if (x[0] === '#') { L.push([]); L.at(-1).leuk = +x.split(' ')[2] || 0; } else { const p = x.split('|'); if (p.length === 5) L.at(-1)?.push(p); } } return L.length === N && L.every(l => l.length) ? L : null; };
  const [vr, geb] = await Promise.all([spel.leesInstelling('milli'), spel.leesInstelling('gebruikt').catch(() => null)]);
  bank = lees(vr?.vragen || ''); (geb?.h || '').split(' ').filter(Boolean).forEach(c => used.add(c));
  if (!bank) {
    toon('formH');
    await new Promise(ok => $('formH').addEventListener('submit', async e => {
      e.preventDefault(); $('foutH').hidden = true; $('meeH').disabled = true;
      try { bank = await open($('pw').value); await spel.zetInstelling('milli', { vragen: bank.map((l, i) => '# ' + (i + 1) + '\n' + l.map(q => q.join('|')).join('\n')).join('\n') }); ok(); }
      catch (err) { console.error(err); $('foutH').textContent = bank ? 'Opslaan lukte niet. Probeer het opnieuw.' : 'Deze regiecode klopt niet.'; $('foutH').hidden = false; }
      $('meeH').disabled = false;
    }));
  }
  // Tussenservers: username en password plakken, testen en veilig opslaan (alleen admins kunnen het lezen)
  const ijs = t => ({ iceServers: [{ urls: t.tu.split(' '), username: t.tn, credential: t.tw }], iceTransportPolicy: 'relay' });
  async function relayOk(config) {
    let ok = false, pc;
    try { pc = new RTCPeerConnection(config); pc.createDataChannel('t');
      await new Promise(async r => { setTimeout(r, 10000); pc.onicecandidate = e => { if (e.candidate?.candidate.includes('typ relay')) { ok = true; r(); } }; await pc.setLocalDescription(await pc.createOffer()); });
    } catch (e) { console.error(e); } pc?.close(); return ok;
  }
  // Alle servers tegelijk testen en de ruimste nemen die werkt
  async function besteTurn(L) { const ok = await Promise.all(L.map(t => relayOk(ijs(t)))); const w = L.filter((t, i) => ok[i]); return w.find(t => !t.krap) || w[0] || null; }
  function stelIn(terug) {
    const f = t => { $('foutT').textContent = t; $('foutT').hidden = !t; };
    vergroot(false); $('zaal').hidden = true; $('start').hidden = false; toon('formT'); f(''); $('plak').value = $('plak2').value = '';
    $('tTerug').onclick = terug;
    $('formT').onsubmit = async e => {
      e.preventDefault(); f(''); const tn = $('plak').value.trim(), tw = $('plak2').value.trim();
      if (!tn || !tw) return f('Vul allebei de vakjes in.');
      $('tOk').disabled = true; $('tOk').textContent = 'Testen…';
      try {
        const nieuw = await besteTurn(MILLI.turn.map(m => ({ naam: m.naam, krap: !!m.krap, tn, tw, tu: m.urls })));
        if (!nieuw) f('Deze gegevens werken niet. Kopieer ze allebei opnieuw en probeer het nog eens.');
        else { await spel.zetInstelling('turn', { lijst: [nieuw, ...turns.filter(t => t.naam !== nieuw.naam)] }); herlaad = true; location.reload(); return; }
      } catch (err) { console.error(err); f('Opslaan lukte niet. Probeer het opnieuw.'); }
      $('tOk').disabled = false; $('tOk').textContent = 'Opslaan en testen';
    };
  }
  const naarNet = () => stelIn(() => { $('start').hidden = true; $('zaal').hidden = false; });
  $('netKnop').onclick = naarNet;
  const inst = await spel.leesInstelling('turn');
  const turns = inst?.lijst || (inst?.tn ? [{ naam: 'Metered', krap: true, tn: inst.tn, tw: inst.tw, tu: inst.tu || MILLI.turn.find(m => m.krap).urls }] : []);
  if (!turns.length && !ls.get('milli.zonderIp')) {
    toon('ipKeus');
    await new Promise(ok => {
      $('ipZo').onclick = () => { ls.set('milli.zonderIp', true); ok(); };
      $('ipDicht').onclick = () => stelIn(() => toon('ipKeus'));
    });
  }
  // De telefoonversie opent vanzelf als pop-ups voor de site aan staan. Anders is er één klik nodig. Na verversen midden in een spel ook, want zonder klik blijft het geluid uit.
  const los1 = matchMedia('(pointer:coarse)').matches; $('telOok').closest('label').hidden = $('telKnop').hidden = los1; $('telOok').checked = !los1 && ls.get('milli.telOok') !== false; $('losKnop').hidden = los1;
  // Het hostpaneel gaat altijd mee open. Laat de browser per klik maar één venster toe, dan blijft dit kaartje staan voor het tweede.
  const vensters = () => los1 || [openRegie(true), !$('telOok').checked || openTel(true)].every(Boolean);
  if (ss.get(SK) || !vensters()) await new Promise(ok => { toon('klaarK'); $('kOpen').focus(); let keer = 0; $('klaarK').onsubmit = e => {
    e.preventDefault(); wakeAudio(); ls.set('milli.telOok', los1 || $('telOok').checked); if (vensters() || ++keer > 2) return ok();
    const w = paneel && !paneel.closed ? 'de verticale versie' : 'je hostpaneel'; $('kUitleg').textContent = `Je browser hield ${w} nog tegen. Klik nog een keer.`; $('kOpen').textContent = `Open ${w}`; }; });
  // Extra vragen (extra.js) toevoegen aan de lijst in de database. De regiecode is één keer nodig en wordt daarna veilig bewaard.
  const X = window.MILLI_EXTRA;
  if (X && vr?.vragen && vr.extra !== X.iv) {
    const norm = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const voegToe = async pw => {
      const E = await open(pw, X); if (E.length !== N) throw Error('Extra vragen kloppen niet');
      const al = new Set(bank.flat().map(q => norm(q[0]))), L = bank.map((l, i) => { const e = E[i].filter(q => !al.has(norm(q[0]))), n = [...e, ...l]; n.leuk = e.length + (l.leuk || 0); return n; });
      const vragen = L.map((l, i) => '# ' + (i + 1) + ' ' + l.leuk + '\n' + l.map(q => q.join('|')).join('\n')).join('\n'); if (!lees(vragen)) throw Error('Samenvoegen mislukt');
      await spel.zetInstelling('milli', { ...vr, vragen, extra: X.iv }); await spel.zetInstelling('sleutel', { code: pw }).catch(console.error);
      const erbij = L.flat().length - bank.flat().length; bank = L; $('extraV').hidden = true; teken(); meld(erbij + ' nieuwe vragen toegevoegd.');
    };
    const vraagCode = () => { $('extraT').textContent = 'Er staan nieuwe vragen klaar!'; $('extraV').hidden = false; $('extraV').onsubmit = async e => { e.preventDefault(); const k = e.target.querySelector('button'); k.disabled = true; try { await voegToe($('extraC').value); } catch (err) { console.error(err); meld(err?.name === 'OperationError' ? 'Deze regiecode klopt niet.' : 'Toevoegen lukte niet. Probeer het opnieuw.'); } k.disabled = false; }; };
    spel.leesInstelling('sleutel').then(s => s?.code ? voegToe(s.code) : vraagCode()).catch(e => { console.error(e); vraagCode(); });
  }
  const kant = () => { koppel(); rij(); };
  spel.spelers(l => { spelers = l; kant(); }); spel.zetten(l => { zetten = l; kant(); });
  $('start').hidden = true; $('zaal').hidden = $('regie').hidden = false; wakeAudio();
  G = ss.get(SK); if (G?.dicht) zicht = false;
  if (G?.vote?.open) sluitStem(true);
  if (G) { act = { uid: G.uid, naam: G.naam }; G.tEnd = null; if (G.phase === 'lock') G.phase = 'q'; G.show = null; if (G.flits) zetHulp(G.flits); if (G.riser) uitslag(); }
  $('stage').classList.add('hst'); $('plekDono').hidden = $('plekChat').hidden = $('modi').hidden = false; tekenCads();
  $('chatAan').checked = ls.get('milli.chat') !== false; const cz = () => { $('plekChat').classList.toggle('leeg', !$('chatAan').checked); ls.set('milli.chat', $('chatAan').checked); }; $('chatAan').onchange = cz; cz();
  $('volBalk').hidden = false; hard(volume.m, volume.e); $('volM').onchange = $('volE').onchange = e => e.target.blur(); $('volM').oninput = $('volE').oninput = () => hard(+$('volM').value, +$('volE').value);
  window.milliRegie = regieIn; teken(); start3d(); chat();
  pakCam().catch(camStuk);
  st('stIp', null, 'IP-bescherming testen…');
  const turn = turns.length ? await besteTurn(turns) : null; krap = !!turn?.krap;
  if (!turns.length) st('stIp', null, 'IP-adres niet verborgen');
  else {
    st('stIp', !!turn, turn ? 'IP-adres verborgen via ' + turn.naam : 'Tussenserver onbereikbaar');
    if (!turn) meld('Spelers kunnen nu niet verbinden. Je gratis data is waarschijnlijk op. Klik op Verbinding instellen.');
    else if (krap) meld('Let op: je speelt op het kleine gratis plan van ' + turn.naam + ' (500 MB per maand). Stel ExpressTURN in bij Verbinding instellen, dan kun je de hele nacht door.');
  }
  start(turn || turns[0] ? ijs(turn || turns[0]) : { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] });
  addEventListener('beforeunload', e => { if (!herlaad && G && G.phase !== 'end') e.preventDefault(); });
}
