// Het beeld van de stream: oma's huis in 3D, met daaroverheen de camera's, de borden met bedragen, het briefje van oma en de titels. Alles in 160 bij 90 stukjes (--u).
import { maak, borden, cheque, titel, rangbord, omaKiest } from './delen.js?v=44';
import { DEAL } from './config.js?v=44';
import { euro, RONDES } from './regels.js?v=44';

// waar staan de camera's: [x, y, breedte] van de speler en van de host, per moment
const PLAN = {
  scene: { rust: [[24, 65, 38], [98, 65, 38]], koffer: [[83, 12, 53], [107, 47, 29]], bod: [[69, 9.5, 42], [113, 9.5, 23]], einde: [[83, 5, 53], [107, 71, 29]], lobby: [[40, 65, 38], [82, 65, 38]] },
  groot: { rust: [[24, 15, 64], [90, 23, 46]], koffer: [[72, 8, 64], [100, 49, 36]], bod: [[66, 3, 45], [112, 9.5, 24]], einde: [[83, 5, 53], [107, 71, 29]], lobby: [[24, 52, 55], [81, 52, 55]] }
};
// met twee spelers: [speler 1, speler 2, host]
const DRIE = {
  scene: { rust: [[24, 66, 35.5], [100.5, 66, 35.5], [62.2, 66, 35.5]], koffer: [[90, 8, 46], [90, 37, 46], [107, 66, 29]], bod: [[66, 5, 34], [102, 5, 34], [70, 28, 28]], einde: [[83, 5, 25.5], [110.5, 5, 25.5], [107, 72, 29]], lobby: [[24, 66, 35.5], [100.5, 66, 35.5], [62.2, 66, 35.5]], duel: [[24, 8, 54.5], [81.5, 8, 54.5], [66, 60, 28]] },
  groot: { rust: [[24, 13, 55], [81, 13, 55], [57, 47, 46]], koffer: [[82, 4, 54], [82, 37, 54], [109, 70, 27]], bod: [[66, 4, 34.5], [102, 4, 34.5], [70, 28, 28]], einde: [[83, 5, 25.5], [110.5, 5, 25.5], [107, 72, 29]], lobby: [[24, 13, 55], [81, 13, 55], [57, 47, 46]], duel: [[24, 8, 54.5], [81.5, 8, 54.5], [66, 60, 28]] }
};
export function maakToneel(box, { cam, host = 'Host' }) {
  const hud = maak('div', 'hud'), B = borden(), C = cheque(), T = titel(), bord = maak('div', 'bord'), kreet = maak('div', 'kreet'), uit = maak('div', 'uitslag'), eerder = maak('div', 'eerder'), lab = [maak('b', 'label'), maak('b', 'label')];
  const tegel = (id, naam) => { const d = maak('div', 'cam ' + id), n = maak('b', '', naam); d.append(...[cam(id)].flat(), n); d.naam = n; return d; }, P = tegel('speler', ''), P2 = tegel('speler2', ''), H = tegel('host', host), rang = rangbord(), kiest = omaKiest(), spelers = [P, P2]; let rangT;
  for (const d of spelers) { d.kof = maak('em', 'camkof'); d.zegt = maak('em', 'camzegt'); d.append(d.kof, d.zegt); } rang.e.classList.add('uit'); kiest.e.classList.add('uit');
  hud.append(B.links, B.rechts, P, P2, H, C.e, eerder, uit, ...lab, bord, kiest.e, T, rang.e, kreet); box.append(hud);
  let v = null, was = {}, stand = { vorm: 'scene', host: 'gewoon' }, th = null;
  const zet = (e, [x, y, b]) => { e.style.setProperty('--x', x); e.style.setProperty('--y', y); e.style.setProperty('--b', b); };
  const moment = f => f === 'lobby' || f === 'intro' ? 'lobby' : ['geheim', 'praat', 'steel'].includes(f) ? 'duel' : ['hand', 'bank', 'bel', 'wissel', 'slot', 'kijk'].includes(f) ? 'koffer' : ['bod', 'nee', 'deal'].includes(f) ? 'bod' : f === 'einde' ? 'einde' : 'rust';
  const roep = (t, k = '') => { kreet.className = 'kreet'; kreet.textContent = t; if (t) { void kreet.offsetWidth; kreet.className = 'kreet aan ' + k; } };

  function teken() {
    if (!v) return; const f = v.fase, m = moment(f), twee = !!v.twee, vorm = stand.vorm === 'groot' ? 'groot' : 'scene', drie = DRIE[vorm][m], plan = twee ? [drie[0], drie[2]] : PLAN[vorm][m]; hud.dataset.fase = f; hud.dataset.vorm = stand.vorm;
    hud.classList.toggle('twee', twee); if (twee) zet(P2, stand.host === 'groot' ? [100, 38, 34] : drie[1]); P2.classList.toggle('top', stand.host === 'groot'); zet(P, stand.host === 'groot' ? [100, 60, 36] : plan[0]); zet(H, stand.host === 'groot' ? [40, 14, 80] : m === 'lobby' && !v.naam ? [(160 - plan[1][2]) / 2, plan[1][1], plan[1][2]] : plan[1]); H.classList.toggle('top', stand.host === 'groot'); P.classList.toggle('top', stand.host === 'groot');
    const zien = stand.vorm !== 'uit'; P.classList.toggle('uit', !zien || !v.naam || f === 'intro'); H.classList.toggle('uit', !zien || stand.host === 'weg' || f === 'intro'); P2.classList.toggle('uit', !zien || !twee || f === 'intro' || f === 'lobby');
    spelers.forEach((d, i) => { const p = v.sp?.[i], b = p && f !== 'lobby'; d.naam.textContent = b ? p.naam : ''; d.classList.toggle('beurt', b && twee && v.beurt === i && ['eigen', 'spel', 'hand', 'wissel', 'praat'].includes(f)); d.classList.toggle('klaar', b && twee && p.weg); d.kof.textContent = b && twee && p.eigen && !['wissel', 'steel', 'einde'].includes(f) ? p.eigen : ''; d.zegt.textContent = !b || !twee ? '' : p.weg && f !== 'einde' ? euro(p.win) : f === 'bod' && v.nee[i] ? 'Nee, oma' : f === 'praat' || f === 'geheim' ? (v.kijker === i ? 'Weet alles' : 'Mag kiezen') : ''; }); hud.classList.toggle('namen', stand.namen !== false);
    const bordAan = !['lobby', 'intro'].includes(f); B.links.classList.toggle('uit', !bordAan); B.rechts.classList.toggle('uit', !bordAan);
    // het bordje bovenin: waar zijn we
    const over = v.nog, nm = i => v.sp?.[i]?.naam, d = 1 - v.kijker, tk = twee ? { eigen: [v.naam, 'kiest een koffer'], gekozen: ['Koffer ' + v.eigen + ' is van ' + v.naam], spel: [v.naam, over === 1 ? 'nog 1' : `nog ${over}`], hand: v.hand && [v.hand.weg ? `Wat zat er in koffer ${v.hand.k}?` : 'Koffer ' + v.hand.k], bank: ['Oma telt haar geld'], bel: ['Oma belt!'], wissel: [v.wsoort === 'weg' ? `${v.naam} mag kiezen` : 'Houden of wisselen?'], slot: [`Wat zit er in koffer ${v.eigen}?`], kijk: ['Wie mag er kijken?'], geheim: [`${nm(v.kijker)} mag in de koffers kijken`], praat: ['Houden of stelen?'], steel: [v.gestolen ? `${nm(d)} steelt de koffer!` : `${nm(d)} houdt koffer ${v.sp?.[d]?.eigen}`] }[f] : { eigen: ['Kies je eigen koffer'], gekozen: ['Koffer ' + v.eigen + ' is van ' + v.naam], spel: ['Ronde ' + (v.ronde + 1), over === 1 ? 'nog 1 koffer' : `nog ${over} koffers`], hand: v.hand && ['Koffer ' + v.hand.k], bank: ['Oma telt haar geld'], bel: ['Oma belt!'], wissel: ['Houden of wisselen?'], slot: [`Wat zit er in koffer ${v.eigen}?`] }[f];
    bord.replaceChildren(...(tk || []).map((t, i) => maak(i ? 'i' : 'span', '', t))); bord.classList.toggle('uit', !tk); bord.classList.toggle('bel', f === 'bel');
    T.classList.toggle('uit', !(f === 'lobby' || f === 'intro')); T.classList.toggle('weg', f === 'intro'); if (f === 'intro') T.style.animationDelay = Math.min(0, (v.van - Date.now()) / 1000) + 's';
    C.e.classList.toggle('uit', !['bod', 'nee', 'deal'].includes(f)); if (m === 'bod') C.toon(v);
    const bd = v.boden || []; eerder.classList.toggle('uit', m !== 'bod' || bd.length < (f === 'bod' ? 1 : 2) || stand.vorm === 'groot'); const ouder = (f === 'bod' ? bd : bd.slice(0, -1)).slice(-3).reverse(); eerder.replaceChildren(maak('span', '', 'Eerder bood oma'), ...ouder.map(b => maak('b', '', euro(b.bedrag))));
    lab.forEach((l, i) => { l.classList.toggle('uit', f !== 'wissel'); if (f === 'wissel') { l.textContent = (v.wsoort === 'weg' && v.beurt === 1 ? !i : i) ? (v.wsoort === 'weg' ? 'Van ' + v.sp[v.vertrok].naam : 'De laatste') : 'Van ' + v.naam; zet(l, stand.vorm === 'uit' ? [i ? 81 : 53, 57, 26] : [i ? 56 : 27, 57, 26]); } });
    uit.classList.toggle('uit', f !== 'einde'); uit.classList.toggle('duo', twee); if (f === 'einde' && twee) { const r = v.sp.flatMap((p, i) => [maak('span', '', p.naam + ' wint'), maak('strong', p.win >= 1000 ? 'groen' : '', euro(p.win)), maak('p', '', p.deal ? 'Luisterde naar oma.' : v.kijker === null ? `Zat in koffer ${p.eigen}.` : v.gestolen ? (v.kijker === i ? `Kreeg koffer ${p.eigen}.` : `Stal koffer ${p.eigen}!`) : `Zat in koffer ${p.eigen}.`)]); uit.replaceChildren(...r); }
    else if (f === 'einde') { const goed = v.win >= v.inEigen, r = [maak('span', '', v.naam + ' wint'), maak('strong', '', euro(v.win)), maak('p', '', v.deal ? `In koffer ${v.eigen} zat ${euro(v.inEigen)}. ${goed ? 'Goed naar oma geluisterd!' : 'Oma lacht.'}` : `Niet naar oma geluisterd, met koffer ${v.eigen}.`)]; r[1].style.setProperty('--n', Math.max(7, euro(v.win).length)); uit.replaceChildren(...r); uit.classList.toggle('goed', goed && v.win >= 1000); }
    // de ranglijst: vanzelf na de uitslag, of als de host hem aanzet
    const g = f === 'einde' ? v.rang : stand.rang; if (g) rang.toon(g); const toonR = () => rang.e.classList.toggle('uit', !(f === 'einde' ? v.rang && Date.now() - v.van > 5200 : stand.rang && f !== 'intro')); clearTimeout(rangT); toonR(); if (f === 'einde' && v.rang) rangT = setTimeout(toonR, Math.max(50, 5300 - (Date.now() - v.van))); hud.classList.toggle('metrang', !!stand.rang && f !== 'einde'); kiest.toon(v);
  }
  function overgang() {
    const f = v.fase; if (f !== was.fase) { roep(''); if (f === 'nee') setTimeout(() => v.fase === 'nee' && roep(DEAL.sorry + '!', 'rood'), 750); if (f === 'steel') setTimeout(() => v.fase === 'steel' && roep(v.gestolen ? 'Gestolen!' : 'Gehouden!', v.gestolen ? 'rood' : ''), 900); if (f === 'deal' && v.twee && v.samen) roep(v.naam + ' was eerst!', 'lang'); }
    was = { fase: f, open: v.hand?.open };
  }
  return {
    hud, toon(nieuw) { v = nieuw; B.toon(v, v.fase === 'hand' && v.hand.open && !was.open ? 900 : 0); teken(); th?.toon(v); overgang(); },
    zetStand(s) { stand = { ...stand, ...s }; if (th) th.vorm_ = stand.vorm; teken(); }, effect(n) { th?.effect(n); }, maten() { th?.maat(box.clientWidth, box.clientHeight); },
    async laad() { await document.fonts.load('40px Kop'); const { default: Theater } = await import('./podium.js?v=44'); const c = maak('canvas'); box.prepend(c); th = new Theater(c); if (box.clientWidth < 700) th.p.pr = Math.min(devicePixelRatio || 1, 2); th.maat(box.clientWidth, box.clientHeight); new ResizeObserver(() => th.maat(box.clientWidth, box.clientHeight)).observe(box); th.vorm_ = stand.vorm; if (v) th.toon(v); th.start(); return th; },
    get th() { return th; }
  };
}
