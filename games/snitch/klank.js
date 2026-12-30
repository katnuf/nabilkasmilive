// Geluid van De Snitch. Elk moment in het spel heeft een eigen plek met een naam, zie GELUID hieronder.
// Alle geluiden zijn eigen werk, gemaakt met vrije opnames van echte instrumenten (VSCO 2 CE en VCSL, CC0), en staan in de map geluid.
// Van sommige momenten zijn er twee versies: A en B. Welke je hoort, staat bij geluid in config.js.
// lus = muziek die rondgaat, met de lengte in seconden per versie. In het bestand zit voor en na de lus een kwart seconde extra, zo hoor je geen naad.
// tel = klinkt ook op de telefoon van een speler. muz = luistert naar de schuif van de muziek, met deze sterkte. met = heeft altijd dezelfde versie als dat andere geluid. vast = Anas heeft deze versie gekozen (30 december 2026), er valt niets meer te kiezen.
const GELUID = {
  // muziek
  wacht: { lus: { A: 18.4615, B: 20.8696 }, wat: 'Wachtkamer, terwijl spelers joinen' },
  intro: { tel: 1, muz: 1.5, vast: 'C', wat: 'Intro: muziek bij de overval' },
  nacht: { lus: { A: 25.2632, B: 25.2632 }, tel: 1, wat: 'Nacht: het wachtmuziekje voor wie slaapt' },
  sluip: { lus: { A: 17.1429, B: 17.1429 }, wat: 'Nacht: spanning op de stream terwijl iemand wakker is' },
  verhoor: { lus: { A: 21.8182, B: 21.8182 }, wat: 'Verhoor, rustig op de achtergrond' },
  haast: { lus: { A: 13.913, B: 13.913 }, wat: 'Laatste 30 seconden van het stemmen' },
  duel: { lus: { A: 18.461538, B: 15.483871 }, wat: 'Steen, papier, schaar: het duel' },
  einde: { lus: { A: 14.5455, B: 14.5455 }, wat: 'Na afloop, onder het napraten' },
  // geluiden
  flits: { tel: 1, wat: 'Intro: cameraflits bij elke mugshot' },
  mugs: { tel: 1, muz: 1.5, met: 'intro', wat: 'Intro: muziek onder de mugshots' },
  logo: { tel: 1, muz: 1.5, met: 'intro', wat: 'Intro: het logo valt in beeld' },
  rol: { tel: 1, wat: 'Je rol draait om' },
  slaap: { tel: 1, wat: 'Iedereen gaat slapen' },
  wakker: { tel: 1, wat: 'Iemand wordt wakker in de nacht' },
  snitch: { tel: 1, wat: 'De snitches verlinken iemand bij de politie' },
  typ: { tel: 1, wat: 'Laptop: de rechercheur typt' },
  enter: { tel: 1, wat: 'Laptop: de rechercheur drukt op enter' },
  zoek: { tel: 1, wat: 'Laptop: het systeem zoekt' },
  groen: { tel: 1, wat: 'Laptop: het is een snitch' },
  rood: { tel: 1, wat: 'Laptop: geen snitch' },
  foto: { tel: 1, wat: 'De foto van de cliënt valt op het dossier' },
  pen: { tel: 1, wat: 'De advocaat schrijft de naam' },
  krabbel: { tel: 1, wat: 'De advocaat zet zijn handtekening' },
  schild: { tel: 1, wat: 'De advocaat kiest wie hij verdedigt' },
  stempel: { tel: 1, wat: 'De advocaat zet zijn stempel op het dossier' },
  ochtend: { tel: 1, wat: 'Het wordt ochtend' },
  sirene: { tel: 1, wat: 'Ochtend: de politie komt eraan' },
  cel: { tel: 1, wat: 'Ochtend: de celdeur slaat dicht' },
  hamer: { tel: 1, wat: 'Ochtend: de hamer van de rechter' },
  vrij: { tel: 1, wat: 'Ochtend: vrijgesproken' },
  stem: { tel: 1, wat: 'Je stem is ingediend' },
  tik: { wat: 'Tikkende klok in de laatste 10 seconden' },
  tel: { tel: 1, wat: 'Uitslag: er komt een stem bij' },
  gelijk: { tel: 1, wat: 'Uitslag: gelijkspel' },
  aangewezen: { tel: 1, wat: 'Uitslag: deze speler moet weg' },
  spsTel: { tel: 1, wat: 'Steen, papier, schaar: aftellen' },
  spsUit: { tel: 1, wat: 'Steen, papier, schaar: de uitslag' },
  gum: { tel: 1, wat: 'De gum veegt iemand weg' },
  opbouw: { tel: 1, wat: 'Opbouw: "… was …"' },
  raak: { tel: 1, wat: 'Het was een snitch (euforisch)' },
  onschuldig: { tel: 1, wat: 'Het was geen snitch (treurig)' },
  winBoeven: { tel: 1, wat: 'De boeven winnen' },
  winSnitch: { tel: 1, wat: 'De snitches winnen' }
};

const KLANK = (() => {
  let ac, uitG, muzG, vol = SNITCH.volume, mvol = SNITCH.muziek, stom = false, opTelefoon = false, geladen = null;
  const buf = {}, loopt = {};
  try { vol = JSON.parse(localStorage.getItem('snitch.vol')) ?? vol; mvol = JSON.parse(localStorage.getItem('snitch.mvol')) ?? mvol; } catch { }

  const welke = n => GELUID[n]?.met ? welke(GELUID[n].met) : GELUID[n]?.vast || SNITCH.geluid[n] || 'A';
  try { Object.assign(SNITCH.geluid, JSON.parse(localStorage.getItem('snitch.versies')) || {}); } catch { }
  // Het geluid wordt al opgehaald en uitgepakt terwijl de pagina laadt. Zo speelt de intro ook als je allereerste klik de startknop is.
  const straks = {}; let uitpak = null;
  async function pak(n) { try { const r = await fetch(`geluid/${n}${welke(n)}.mp3?v=40`); if (!r.ok) throw Error(r.status); uitpak ||= new OfflineAudioContext(2, 1, 44100); buf[n] = await uitpak.decodeAudioData(await r.arrayBuffer()); const w = straks[n]; delete straks[n]; if (w) for (const [t, o] of w) snd(n, { ...o, van: (o.van || 0) + (performance.now() - t) / 1000 }); } catch (e) { console.warn('Geluid:', n, e); } }
  const laad = () => geladen ||= stom ? Promise.resolve() : (async () => { const L = Object.keys(GELUID).filter(mag), eerst = L.filter(n => n === 'intro' || n === 'wacht'); await Promise.all(eerst.map(pak)); await Promise.all(L.filter(n => !eerst.includes(n)).map(pak)); })();
  const mag = n => !stom && (!opTelefoon || GELUID[n]?.tel);
  function wek() {
    try {
      if (!ac) { ac = new AudioContext(); uitG = ac.createGain(); uitG.gain.value = vol / 50; uitG.connect(ac.destination); muzG = ac.createGain(); muzG.gain.value = mvol / 50; muzG.connect(ac.destination); laad(); }
      if (ac.state !== 'running') ac.resume();
    } catch { }
  }
  /* één geluid spelen. van = aantal seconden dat het al bezig had moeten zijn (negatief = straks) */
  function snd(n, { van = 0, g = 1, naar = null, snelheid = 1, duur = 0 } = {}) {
    if (!ac || !mag(n)) return null; if (!buf[n]) { if (geladen) (straks[n] ||= []).push([performance.now(), { van, g, snelheid, duur, naar }]); return null; } if (van >= buf[n].duration) return null;
    const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = snelheid; a.gain.value = g * (naar ? 1 : GELUID[n].muz || 1); s.connect(a).connect(naar || (GELUID[n].muz ? muzG : uitG));
    const eind = ac.currentTime + duur - van; if (duur && eind <= ac.currentTime) return null; s.start(ac.currentTime + Math.max(0, -van), Math.max(0, van)); if (duur) { a.gain.setValueAtTime(a.gain.value, Math.max(ac.currentTime, eind - .03)); a.gain.linearRampToValueAtTime(0, eind); s.stop(eind + .01); } const x = { s, a }; (loopt[n] ||= new Set()).add(x); s.onended = () => loopt[n].delete(x); return x;
  }
  function stil(n, d = .15) { delete straks[n]; if (!ac) return; for (const x of loopt[n] || []) { const t = ac.currentTime; x.a.gain.cancelScheduledValues(t); x.a.gain.setValueAtTime(x.a.gain.value, t); x.a.gain.linearRampToValueAtTime(0, t + d); try { x.s.stop(t + d + .02); } catch { } } }
  /* achtergrondmuziek: de lus begint steeds opnieuw, precies op de maat */
  let muz = null, muzT, vast = null, auto = null;   // vast = zelf gekozen muziek: een naam, '' = stil, null = past bij het moment
  function muziek(n) {
    auto = n; if (vast !== null) n = vast || null; if (!ac || stom) return; if (n && !mag(n)) n = null; if (n === muz) return; clearTimeout(muzT); if (muz) stil(muz, .8); muz = n; if (!n) return;
    const begin = () => { if (muz !== n) return; if (!buf[n]) return muzT = setTimeout(begin, 250); const x = snd(n, { naar: muzG, van: .25 }); if (!x) return; x.s.loop = true; x.s.loopStart = .25; x.s.loopEnd = .25 + GELUID[n].lus[welke(n)]; };
    begin();
  }
  return {
    wek, laad, snd, stil, muziek, versie: welke, bezig: n => loopt[n]?.size || 0,
    /* de host kiest zelf: welke muziek er nu speelt, en per moment versie A of B */
    kiesMuziek(n) { vast = n; muziek(auto); }, get gekozen() { return vast; }, get speelt() { return muz; },
    kiesVersie(n, v) { SNITCH.geluid[n] = v; try { localStorage.setItem('snitch.versies', JSON.stringify(SNITCH.geluid)); } catch { } if (!ac) return; for (const q in GELUID) if (GELUID[q].met === n) pak(q); const speelde = muz === n; pak(n).then(() => { if (speelde) { stil(n, .3); muz = null; muziek(auto); } }); },
    get ac() { return ac; }, get vol() { return vol; }, get mvol() { return mvol; },
    /* de muziek even zacht, zodat een belangrijk geluid goed te horen is. d = seconden */
    demp(d) { if (!muzG) return; const t = ac.currentTime, v = mvol / 50, g = muzG.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v * .2, t + .3); g.setValueAtTime(v * .2, t + d); g.linearRampToValueAtTime(v, t + d + 1.2); },
    zetVolume(v) { vol = v; try { localStorage.setItem('snitch.vol', v); } catch { } if (uitG) uitG.gain.value = v / 50; },
    zetMuziek(v) { mvol = v; try { localStorage.setItem('snitch.mvol', v); } catch { } if (muzG) { muzG.gain.cancelScheduledValues(0); muzG.gain.value = v / 50; } },
    alsTelefoon() { opTelefoon = true; vol = 26; mvol = 14; }, zwijg() { stom = true; },
    alleStil() { for (const n in straks) delete straks[n]; for (const n in loopt) stil(n, .2); muziek(null); }
  };
})();
