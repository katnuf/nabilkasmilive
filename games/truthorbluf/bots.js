// De computer speelt mee op lege plekken: handig als je met 3, 5, 6 of 7 bent, en om het spel alleen te proberen. Hij bluft echt: soms de waarheid, soms niet.
const GELD = ['Er zit geld in mijn koffer. Echt waar.', 'Laat maar staan, die van mij zit vol.', 'Ruilen? Graag. Oh nee, wacht.', 'Ik zou niet ruilen als ik jou was.', 'Zie je mij lachen? Dan weet je genoeg.'];
const LEEG = ['Die van mij is leeg. Jammer hè.', 'Hij woog niks. Neem hem maar.', 'Ik heb niks, jij hebt alles.', 'Er zat alleen een motje in.', 'Je mag hem hebben. Er zit toch niks in.'];
const LUISTER = ['Hmm…', 'Kijk me eens aan.', 'Dat geloof ik niet.', 'Je knippert wel erg veel.', 'Waarom zweet je zo?', 'Zeg dat nog eens.'];
export function maakBot(spel, isBot, { kans = Math.random, vlug = 1 } = {}) {
  let nr = null, plan = []; const kies = l => l[Math.floor(kans() * l.length)], S = spel.S;
  return () => {
    if (S.pauze || !['kijk', 'praat', 'haast'].includes(S.fase)) { nr = null; return; } const v = spel.beeld(), sleutel = S.fase + S.r + '-' + S.d;
    if (nr !== sleutel) {
      nr = sleutel; plan = []; const na = (s, f) => plan.push([S.van + s * 1000 * vlug, f]);
      if (S.fase === 'kijk' && isBot(v.kijker)) na(3 + kans() * 3, () => spel.doe(v.kijker, { t: 'gezien' }));
      if (S.fase === 'praat') {
        if (isBot(v.kijker)) { const w = kans() < .5 ? 'geld' : 'leeg', L = w === 'geld' ? GELD : LEEG, a = kies(L); na(2 + kans() * 2, () => { spel.doe(v.kijker, { t: 'zeg', w }); spel.zin(v.kijker, a); }); na(13 + kans() * 4, () => spel.zin(v.kijker, kies(L.filter(x => x !== a)))); }
        if (isBot(v.kiezer)) { na(7 + kans() * 3, () => spel.zin(v.kiezer, kies(LUISTER))); na(18 + kans() * 14, () => spel.doe(v.kiezer, { t: 'kies', ruil: kans() < .5 })); }
      }
      if (S.fase === 'haast' && isBot(v.kiezer)) na(2 + kans() * 5, () => spel.doe(v.kiezer, { t: 'kies', ruil: kans() < .5 }));
    }
    const nu = Date.now(); for (const p of plan.filter(p => p[0] <= nu)) { plan.splice(plan.indexOf(p), 1); p[1](); }
  };
}
