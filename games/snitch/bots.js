/* ===================== TESTSPELERS van De Snitch =====================
   Vullen het spel aan als er te weinig spelers zijn, of om het alleen te proberen. mens() geeft de nummers van echte spelers: die slaan ze over. */
function maakSnitchBots(spel, mens, kans = Math.random, nu = () => Date.now()) {
  let m = {}, sleutel = '';
  const kies = a => a[Math.floor(kans() * a.length)];
  const straks = (k, min, max) => { if (m[k] === undefined) m[k] = nu() + min + kans() * (max - min); return nu() >= m[k]; };
  return function () {
    const S = spel.S, s = [S.seq, S.stap, S.sps?.ronde].join(); if (s !== sleutel) { sleutel = s; m = {}; }
    if (S.pauze) return;
    const echt = mens(), vrij = S.spelers.filter(p => p.staat === 'vrij');
    for (const p of S.spelers) {
      if (echt.includes(p.id)) continue; const id = p.id, doe = a => spel.doe(id, a);
      if (S.fase === 'rol' && !S.klaar.includes(id) && straks('rol' + id, 900, 4500)) doe({ t: 'gezien' });
      if (p.staat !== 'vrij') continue;
      if (S.fase === 'nacht' && !S.nep) {
        const v = spel.voor(id).wakker; if (!v) continue;
        // snitches volgen de keuze van een maat, anders kiezen ze zelf iemand
        if (v.stap === 'snitch' && S.keus[id] === undefined && straks('sn' + id, 2500, 9000)) doe({ t: 'snitch', doel: Object.values(S.keus)[0] ?? kies(v.doelen) });
        if (v.stap === 'recherche' && !v.check && straks('re' + id, 2500, 7000)) { const nieuw = v.doelen.filter(d => !S.log.some(l => l.doel === d)); doe({ t: 'check', doel: kies(nieuw.length ? nieuw : v.doelen) }); }
        if (v.stap === 'advocaat' && v.red === null && straks('ad' + id, 2000, 6000)) doe({ t: 'red', doel: kies(v.doelen) });
      }
      if ((S.fase === 'verhoor' || S.fase === 'herstem') && !S.stem[id] && straks('st' + id, S.fase === 'herstem' ? 2500 : 7000, S.fase === 'herstem' ? 14000 : 45000)) {
        let kan = (S.kandidaten || vrij.map(q => q.id)).filter(d => d !== id && spel.S.spelers.find(q => q.id === d).staat === 'vrij');
        // een snitch stemt liever niet op een andere snitch, de rechercheur stemt op wie hij betrapt heeft
        if (p.rol === 'snitch') { const ander = kan.filter(d => S.spelers.find(q => q.id === d).rol !== 'snitch'); if (ander.length) kan = ander; }
        if (p.rol === 'recherche') { const raak = kan.filter(d => S.log.some(l => l.doel === d && l.snitch)); if (raak.length) kan = raak; }
        if (kan.length) doe({ t: 'stem', doel: kies(kan) });
      }
      if (S.fase === 'sps' && !S.sps.uit && S.sps.wie.includes(id) && !S.sps.keus[id] && straks('sps' + id, 1500, 9000)) doe({ t: 'sps', k: kies(SPS) });
    }
  };
}
if (typeof module !== 'undefined') module.exports = { maakSnitchBots };
