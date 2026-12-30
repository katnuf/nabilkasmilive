/* ===================== SPELREGELS van De Snitch (geen beeld, draait ook los in Node) =====================
   const spel = maakSnitch({ nu: () => Date.now(), kans: Math.random, wijzig: () => {...} });
   spel.host({ t: 'nieuw', namen: [...] })   acties van de host
   spel.doe(spelerId, { t: ... })            acties van een speler
   spel.tik()                                elke 50 ms aanroepen
   spel.beeld()                              wat de stream en de host zien: alles wat tot nu toe bekend is
   spel.voor(spelerId)                       wat één speler ziet: alleen het openbare deel en zijn eigen geheimen
   spel.geluid()                             wie er nu mag praten en wie elkaar hoort

   Alleen spel.S weet alle rollen. Het spel draait in het venster van Nabil: stuur S nooit naar een speler.
   De stream ziet een rol pas als die speler 's nachts voor het eerst wakker wordt. */
const ROL = { boef: 'Boef', snitch: 'Snitch', advocaat: 'Advocaat', recherche: 'Undercover rechercheur' };
const KLEUREN = ['#ff6a1a', '#3fa7ff', '#ffd23f', '#3ddc84', '#ff6fb1', '#b79cff', '#ff4a3f', '#2ed9d9', '#c4e64f', '#b8743f', '#f3f5ff', '#98a4c4', '#1fa37a', '#ffafcc', '#5a6cff', '#e0b04a'];   // dezelfde kleuren als CREW in basis/figuur.js
// hoeveel snitches bij hoeveel spelers: [tot en met zoveel spelers, zoveel snitches]. Aan te passen in config.js.
const SNITCHES = n => (typeof SNITCH !== 'undefined' && SNITCH.snitches || [[6, 1], [9, 2], [13, 3], [99, 4]]).find(([tot]) => n <= tot)[1];
/* Tijden van de animaties in milliseconden. Beeld (anim.js) en geluid lopen hiermee gelijk. */
const TIJD = {
  introB: 6100,         // intro: tot hier de kluis en de crew die naar binnen rent, dan het feest
  introStil: 10100,     // intro: de camera kruipt naar de stille
  introF: 14100,        // intro: de telefooncel
  introA: 18300,        // intro: einde van de film, dan de mugshots
  mug: 800,             // intro: elke speler als mugshot
  introD: 3800,         // intro: de titel
  inslaap: 5000,        // "iedereen gaat slapen"
  cel: 9500,            // ochtend: iemand gaat achter de tralies
  vrij: 7500,           // ochtend: vrijgesproken
  stem: 900,            // uitslag: elke stem komt apart in beeld
  stemNa: 1600,         // daarna de conclusie
  gumWis: 3600,         // de gum veegt de camera weg
  gum: 8200,            // dan pas staat er of het een snitch was
  spsTel: 2400,         // steen, papier, schaar: aftellen
  spsToon: 6200         // aftellen plus de uitslag bekijken
};
/* De laptop van de rechercheur, in seconden: elke letter van de naam, dan inzoomen, vier sporen en het vergelijken. Beeld (politie.js), geluid (toneel.js) en 3D (scenes/spel.js) volgen dit. */
const ZOEK = { letter: .09, start: .2, zoom: .4, stap: .72, match: 1 }, zoekUit = n => n * ZOEK.letter + ZOEK.start + ZOEK.zoom + 4 * ZOEK.stap + ZOEK.match;
/* Het bureau van de advocaat, in seconden: de foto valt neer, dan schrijft de pen de naam, dan de handtekening en de stempel. */
const AKTE = { schrijf: .5, letter: .11, krabbel: .15, duur: .6, na: .35 }, stempelOp = n => AKTE.schrijf + n * AKTE.letter + AKTE.krabbel + AKTE.duur + AKTE.na;
const introDuur = n => TIJD.introA + n * TIJD.mug + TIJD.introD;
const SPS = ['steen', 'papier', 'schaar'], SPS_WINT = { steen: 'schaar', papier: 'steen', schaar: 'papier' };

function maakSnitch({ nu = () => Date.now(), kans = Math.random, wijzig = () => { }, S = null } = {}) {
  const rn = n => Math.floor(kans() * n), kies = a => a[rn(a.length)];
  const hussel = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rn(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const INST = { verhoor: 120, herstem: 30, sps: 15, snitch: 45, recherche: 30, advocaat: 30, erbij: 30, buit: 1000000, open: true };
  const leeg = inst => ({ fase: 'lobby', seq: 0, spelers: [], nacht: 0, stap: null, tot: null, klaar: [], bekend: {}, log: [], pauze: null, nep: false, keus: {}, doel: null, check: null, red: null, vorigeRed: null, stem: null, kandidaten: null, ochtend: null, uitslag: null, sps: null, weg: null, winnaar: null, winnaars: [], inst: { ...INST, ...inst } });
  S = S || leeg();

  const speler = id => S.spelers.find(p => p.id === id);
  const vrij = () => S.spelers.filter(p => p.staat === 'vrij');
  const vrijeRol = rol => vrij().filter(p => p.rol === rol);
  const isVrij = id => speler(id)?.staat === 'vrij';
  function fase(f, sec) { S.fase = f; S.seq++; S.tot = sec ? nu() + sec * 1000 : null; wijzig(); }
  const eerder = ms => { S.tot = Math.min(S.tot ?? Infinity, nu() + ms); };

  /* ---------- wie wint ---------- */
  function winnaar() {
    const s = vrijeRol('snitch').length, b = vrij().length - s;
    return !s ? 'boeven' : s >= b ? 'snitches' : null;
  }
  function einde(w) {
    S.winnaar = w; S.winnaars = vrij().filter(p => (p.rol === 'snitch') === (w === 'snitches')).map(p => p.id);
    S.deel = S.winnaars.length ? Math.floor(S.inst.buit / S.winnaars.length) : 0; S.stap = null; fase('einde');
  }
  /* na elke ochtend en na elke stemming: is het spel voorbij? */
  function volgende(dan) { const w = winnaar(); if (w) einde(w); else dan(); }

  /* ---------- de nacht: snitches, dan de rechercheur, dan de advocaat ---------- */
  function startNacht() { S.nacht++; S.keus = {}; S.doel = null; S.check = null; S.red = null; S.ochtend = S.uitslag = S.sps = S.weg = null; S.kandidaten = null; S.fase = 'nacht'; stap('in'); }
  function stap(n) {
    S.stap = n; S.seq++; S.nep = false;
    if (n === 'in') S.tot = nu() + TIJD.inslaap;
    else {
      const rol = n, wakker = vrijeRol(rol);
      // is de rol er niet meer, dan duurt zijn beurt toch een tijdje: zo merkt niemand het aan de lengte van de nacht
      if (wakker.length) { S.tot = nu() + S.inst[n] * 1000; for (const p of wakker) S.bekend[p.id] = p.rol; }
      else { S.nep = true; S.tot = nu() + 8000 + rn(9000); }
    }
    wijzig();
  }
  function eindStap() {
    if (S.stap === 'in') return stap('snitch');
    if (S.stap === 'snitch') {
      // de meeste klikken winnen, bij gelijkspel kiest het spel; klikte niemand, dan valt het lot
      const doelen = vrij().filter(p => p.rol !== 'snitch').map(p => p.id), tel = {};
      for (const [wie, d] of Object.entries(S.keus)) if (isVrij(+wie) && doelen.includes(d)) tel[d] = (tel[d] || 0) + 1;
      const max = Math.max(0, ...Object.values(tel)), top = Object.keys(tel).filter(d => tel[d] === max).map(Number);
      S.doel = vrijeRol('snitch').length ? (top.length ? kies(top) : doelen.length ? kies(doelen) : null) : null;
      return stap('recherche');
    }
    if (S.stap === 'recherche') return stap('advocaat');
    // de ochtend: gered door de advocaat, of achter de tralies
    const gered = S.doel !== null && S.red === S.doel; S.vorigeRed = S.red;
    if (S.doel !== null && !gered) speler(S.doel).staat = 'cel';
    S.ochtend = { gered, wie: gered ? null : S.doel, van: nu() }; S.stap = null; fase('ochtend');
  }

  /* ---------- het verhoor: praten en stemmen in één ---------- */
  function startVerhoor() { S.stem = {}; S.kandidaten = null; S.stemRonde = 1; fase('verhoor', S.inst.verhoor); }
  function sluitStem() {
    const tel = {}, stemmen = hussel(Object.entries(S.stem).filter(([w, d]) => isVrij(+w) && isVrij(d)).map(([w, d]) => [+w, d]));
    for (const [, d] of stemmen) tel[d] = (tel[d] || 0) + 1;
    const max = Math.max(0, ...Object.values(tel));
    // bij het herstemmen blijven de kandidaten gelijk staan als niemand stemt
    const top = max ? Object.keys(tel).filter(d => tel[d] === max).map(Number) : S.stemRonde === 2 ? S.kandidaten.filter(isVrij) : [];
    S.uitslag = { van: nu(), stemmen, top, max, ronde: S.stemRonde }; fase('uitslag');
  }
  function naUitslag() {
    const top = S.uitslag.top.filter(isVrij);
    if (top.length === 1) return startGum(top[0]);
    if (!top.length) return volgende(startNacht);
    if (S.uitslag.ronde === 1) { S.kandidaten = top; S.stem = {}; S.stemRonde = 2; return fase('herstem', S.inst.herstem); }
    startSps(top);
  }

  /* ---------- steen, papier, schaar: als het na het herstemmen nog gelijk is ---------- */
  function startSps(wie, ronde = 1) { S.sps = { wie, keus: {}, ronde, uit: null, klaar: null }; fase('sps', S.inst.sps); }
  function eindSps() {
    const x = S.sps; for (const id of x.wie) x.keus[id] ||= kies(SPS);
    const soorten = [...new Set(x.wie.map(id => x.keus[id]))];
    let verliezers = [];
    if (soorten.length === 2) { const verliest = SPS_WINT[soorten[0]] === soorten[1] ? soorten[1] : soorten[0]; verliezers = x.wie.filter(id => x.keus[id] === verliest); }
    if (!verliezers.length && x.ronde >= 6) verliezers = [kies(x.wie)];   // na zes keer gelijk beslist het lot
    x.uit = { keus: { ...x.keus }, verliezers, van: nu() }; S.seq++; S.tot = nu() + TIJD.spsToon; wijzig();
  }
  function naSps() {
    const x = S.sps, v = x.uit.verliezers;
    if (v.length === 1) { x.klaar = v[0]; S.tot = null; S.seq++; return wijzig(); }
    startSps(v.length ? v : x.wie, x.ronde + 1);
  }

  /* ---------- weggegumd ---------- */
  function startGum(id) { speler(id).staat = 'weg'; S.weg = { id, van: nu(), open: false }; fase('gum'); }
  function openGum() { const p = speler(S.weg.id); S.weg.open = true; p.bleek = p.rol === 'snitch' ? 'snitch' : 'onschuldig'; if (p.rol === 'snitch') S.bekend[p.id] = 'snitch'; S.seq++; wijzig(); }

  /* ---------- acties van de host ---------- */
  function host(a) {
    if (a.t === 'inst') { for (const k in INST) if (a.inst?.[k] !== undefined) S.inst[k] = typeof INST[k] === 'boolean' ? !!a.inst[k] : Math.max(1, +a.inst[k] || INST[k]); return wijzig(); }
    if (a.t === 'lobby') { S = Object.assign(S, leeg(S.inst), { seq: S.seq + 1 }); return wijzig(); }
    if (a.t === 'nieuw') {
      if (S.fase !== 'lobby' || !Array.isArray(a.namen)) return;
      const n = a.namen.length; Object.assign(S, leeg(S.inst), { seq: S.seq });
      S.spelers = a.namen.map((naam, i) => ({ id: i + 1, naam: String(naam).slice(0, 20), kleur: KLEUREN[i % KLEUREN.length], rol: 'boef', staat: 'vrij' }));
      const volg = hussel(S.spelers), k = SNITCHES(n);
      volg.slice(0, k).forEach(p => { p.rol = 'snitch'; }); volg[k].rol = 'advocaat'; volg[k + 1].rol = 'recherche';
      // eerst de intro met de mugshots, daarna krijgt iedereen zijn rol te zien
      if (a.intro) { S.intro = { van: nu() }; fase('intro'); S.tot = nu() + introDuur(n); return; }
      return fase('rol');
    }
    if (a.t === 'pauze') {
      if (!!a.aan === !!S.pauze || ['lobby', 'einde'].includes(S.fase)) return;
      if (a.aan) S.pauze = nu(); else { const d = nu() - S.pauze; S.pauze = null; if (S.tot) S.tot += d; for (const x of [S.intro, S.ochtend, S.uitslag, S.weg, S.sps?.uit]) if (x?.van) x.van += d; }
      S.seq++; return wijzig();
    }
    if (S.pauze) return;
    if (a.t === 'tijd') { if (S.tot && ['verhoor', 'herstem'].includes(S.fase)) { S.tot += S.inst.erbij * 1000; wijzig(); } else if (S.tot && S.fase === 'nacht' && !S.nep && S.stap !== 'in') { S.tot += 15000; wijzig(); } return; }
    // een speler die wegvalt of zich misdraagt: hij verdwijnt zonder onthulling
    if (a.t === 'weg') {
      const p = speler(a.id); if (!p || p.staat === 'weg' || ['lobby', 'einde'].includes(S.fase)) return; p.staat = 'weg'; p.gekickt = true; if (S.stem) delete S.stem[p.id]; S.seq++;
      if (S.fase === 'sps' && !S.sps.klaar && S.sps.wie.includes(p.id)) return volgende(startNacht);   // zijn tegenstander blijft dan gewoon in het spel
      return wijzig();
    }
    if (a.t !== 'verder') return;
    if (S.fase === 'intro') return fase('rol');
    if (S.fase === 'rol') return volgende(startNacht);
    if (S.fase === 'nacht') return eindStap();
    if (S.fase === 'ochtend') return volgende(startVerhoor);
    if (S.fase === 'verhoor' || S.fase === 'herstem') return sluitStem();
    if (S.fase === 'uitslag') return naUitslag();
    if (S.fase === 'sps') return S.sps.klaar ? startGum(S.sps.klaar) : S.sps.uit ? naSps() : eindSps();
    if (S.fase === 'gum') return S.weg.open ? volgende(startNacht) : openGum();
  }

  /* ---------- acties van een speler ---------- */
  function doe(id, a) {
    const p = speler(id); if (!p || !a || S.pauze) return;
    if (S.fase === 'rol' && a.t === 'gezien') { if (!S.klaar.includes(id)) { S.klaar.push(id); wijzig(); } return; }
    if (p.staat !== 'vrij') return;
    const d = +a.doel, doel = speler(d);
    if (S.fase === 'nacht' && !S.nep) {
      if (a.t === 'snitch' && S.stap === 'snitch' && p.rol === 'snitch' && doel?.staat === 'vrij' && doel.rol !== 'snitch') {
        S.keus[id] = d; const s = vrijeRol('snitch'); if (s.every(q => S.keus[q.id] === d)) eerder(2600); return wijzig();
      }
      if (a.t === 'check' && S.stap === 'recherche' && p.rol === 'recherche' && !S.check && doel?.staat === 'vrij' && d !== id) {
        S.check = { doel: d, snitch: doel.rol === 'snitch' }; S.log.push({ nacht: S.nacht, doel: d, snitch: S.check.snitch }); eerder(zoekUit(doel.naam.length) * 1000 + 4600); return wijzig();
      }
      if (a.t === 'red' && S.stap === 'advocaat' && p.rol === 'advocaat' && S.red === null && doel?.staat === 'vrij' && d !== S.vorigeRed) {
        S.red = d; eerder(stempelOp(doel.naam.length) * 1000 + 2600); return wijzig();
      }
      return;
    }
    if ((S.fase === 'verhoor' || S.fase === 'herstem') && a.t === 'stem') {
      // één stem, en die is definitief
      if (S.stem[id] || doel?.staat !== 'vrij' || d === id || (S.kandidaten && !S.kandidaten.includes(d))) return;
      S.stem[id] = d; if (vrij().every(q => S.stem[q.id])) eerder(3000); return wijzig();
    }
    if (S.fase === 'sps' && a.t === 'sps' && !S.sps.uit && S.sps.wie.includes(id) && !S.sps.keus[id] && SPS.includes(a.k)) {
      S.sps.keus[id] = a.k; if (S.sps.wie.every(q => S.sps.keus[q])) eerder(700); return wijzig();
    }
  }

  function tik() {
    if (S.pauze) return;
    if (S.fase === 'gum' && !S.weg.open && nu() >= S.weg.van + TIJD.gum) openGum();
    if (!S.tot || nu() < S.tot) return;
    if (S.fase === 'intro') fase('rol');
    else if (S.fase === 'nacht') eindStap();
    else if (S.fase === 'verhoor' || S.fase === 'herstem') sluitStem();
    else if (S.fase === 'sps') S.sps.uit ? naSps() : eindSps();
  }

  /* ---------- wat iedereen mag zien ---------- */
  const wakker = () => S.fase === 'nacht' && !['in', null].includes(S.stap) ? vrijeRol(S.stap).map(p => p.id) : [];
  function beeld(alles = true) {
    const eind = S.fase === 'einde';
    const b = {
      fase: S.fase, seq: S.seq, nu: nu(), tot: S.tot, pauze: !!S.pauze, nacht: S.nacht, klaar: S.klaar,
      inst: { buit: S.inst.buit, verhoor: S.inst.verhoor, erbij: S.inst.erbij },
      spelers: S.spelers.map(p => ({ id: p.id, naam: p.naam, kleur: p.kleur, staat: p.staat, bleek: p.bleek, gekickt: p.gekickt, rol: eind || alles && S.bekend[p.id] ? p.rol : undefined }))
    };
    if (S.fase === 'intro') b.intro = { van: S.intro.van };
    if (S.fase === 'nacht') {
      b.inslaap = S.stap === 'in';
      // welke stap het is en wat er gekozen wordt, ziet alleen de stream
      if (alles) Object.assign(b, { stap: S.stap, wakker: wakker(), nep: S.nep, keus: S.keus, doel: S.doel, check: S.check, red: S.red, log: S.log, verboden: S.vorigeRed ?? null });
      else b.tot = null;
    }
    if (S.fase === 'ochtend') b.ochtend = alles ? { ...S.ochtend, doel: S.doel, red: S.red } : { ...S.ochtend };
    if (S.fase === 'verhoor' || S.fase === 'herstem') { b.gestemd = Object.keys(S.stem).map(Number); b.kandidaten = S.kandidaten; b.stemRonde = S.stemRonde; }
    if (S.fase === 'uitslag') b.uitslag = { ...S.uitslag, stemmen: S.uitslag.stemmen.map(([w, d]) => [S.inst.open ? w : 0, d]) };
    if (S.fase === 'sps') b.sps = { wie: S.sps.wie, ronde: S.sps.ronde, gekozen: Object.keys(S.sps.keus).map(Number), uit: S.sps.uit, klaar: S.sps.klaar };
    if (S.fase === 'gum') b.weg = { id: S.weg.id, van: S.weg.van, snitch: S.weg.open ? speler(S.weg.id).rol === 'snitch' : null };
    if (eind) Object.assign(b, { winnaar: S.winnaar, winnaars: S.winnaars, deel: S.deel });
    return b;
  }
  /* hetzelfde zonder de geheimen, plus wat alleen deze speler mag weten */
  function voor(id) {
    const b = beeld(false), p = speler(id); if (!p) return b;
    const ik = b.ik = { id, rol: p.rol, staat: p.staat };
    if (p.rol === 'snitch') ik.maten = S.spelers.filter(q => q.rol === 'snitch' && q.id !== id).map(q => q.id);
    if (p.rol === 'recherche') ik.log = S.log;
    if (S.fase === 'nacht' && wakker().includes(id)) {
      const doelen = vrij().map(q => q.id);
      b.tot = S.tot;
      b.wakker = S.stap === 'snitch' ? { stap: 'snitch', keus: S.keus, doelen: doelen.filter(d => speler(d).rol !== 'snitch') }
        : S.stap === 'recherche' ? { stap: 'recherche', check: S.check, doelen: doelen.filter(d => d !== id) }
          : { stap: 'advocaat', red: S.red, doelen: doelen.filter(d => d !== S.vorigeRed), verboden: S.vorigeRed ?? null };
    }
    if (S.fase === 'verhoor' || S.fase === 'herstem') ik.stem = S.stem[id] ?? null;
    if (S.fase === 'sps') ik.sps = S.sps.keus[id] ?? null;
    return b;
  }
  /* Wie hoort wie? stil = microfoon dicht. kring = wie elkaar nu hoort (0 is Nabil), null = iedereen hoort iedereen.
     's Nachts horen alleen de spelers die wakker zijn elkaar en Nabil. De rest hoort niets. */
  function geluid() {
    if (S.fase === 'lobby' || S.fase === 'einde') return { stil: [], kring: null };
    const stil = S.spelers.filter(p => p.staat !== 'vrij').map(p => p.id);
    return { stil, kring: S.fase === 'nacht' && S.stap !== 'in' ? [0, ...wakker()] : null };
  }
  return { get S() { return S; }, host, doe, tik, beeld, voor, geluid };
}
if (typeof module !== 'undefined') module.exports = { maakSnitch, ROL, KLEUREN, SNITCHES, TIJD, SPS, introDuur };
