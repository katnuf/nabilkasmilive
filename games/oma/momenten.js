// Welk geluid er klinkt bij welk moment van het spel. Eén plek, zodat elk geluid maar één keer afgaat, ook als stream en telefoon tegelijk open staan.
import * as k from './klank.js?v=45';
export function maakMomenten() {
  let v = null, was = {}, belT = 0;
  setInterval(() => { if (v?.fase !== 'bel' || v.pauze) return belT = 0; const s = Math.floor((Date.now() - v.van) / 3000) + 1; if (s !== belT) { belT = s; k.snd('bel', { g: .8 }); } }, 60);
  return nieuw => {
    v = nieuw; const f = v.fase, anders = f !== was.fase, op = v.hand?.open && !was.open;
    if (v.wijst && v.wijst !== was.wijst || f === 'bod' && v.samen && v.nee.some(Boolean) && !was.nee) k.snd('kies', { g: .5 });
    if (anders) {
      if (was.fase === 'intro') { k.stil('intro', .6); k.stil('gordijn', .3); } if (was.fase === 'hand' || was.fase === 'slot') k.stil('opbouw', .1); if (was.fase === 'bel') k.stil('bel', .05); if (was.fase === 'bank' || was.fase === 'kijk') k.stil('koekoek', .3); if (was.fase === 'steel') k.stil('slecht', .3); if (was.fase === 'einde') { k.stil('win', .5); k.stil('verlies', .5); }
      if (f === 'intro') { k.snd('intro'); k.snd('gordijn', { van: -2, g: .6 }); }
      if (f === 'gekozen') k.snd('koffer', { g: .7 });
      if (f === 'hand' && !v.hand.open || f === 'slot') { k.snd('klik', { g: .6 }); k.demp(f === 'slot' ? 5 : 4); k.snd('opbouw', { van: v.tot ? 4.25 - (v.tot - v.van) / 1000 : 0, g: f === 'slot' ? 1 : .75 }); }
      if (f === 'bank' || f === 'kijk') k.snd('koekoek', { g: .7 }); if (f === 'geheim') k.snd('koffer', { g: .8 }); if (f === 'steel') { k.snd(v.gestolen ? 'slecht' : 'hamer', { van: -.3, duur: 2.6 }); if (v.gestolen) k.snd('kat', { van: -.6, g: .5 }); }
      if (f === 'bod') { k.snd('hoorn'); k.snd('koffer', { van: -1.45 }); k.demp(2.6); }
      if (f === 'nee') { k.snd('scheur', { van: -.55 }); k.demp(2); }
      if (f === 'deal') { k.snd('hamer', { van: -.2 }); k.snd('win', { van: -.45, duur: 7 }); }
      if (f === 'einde') { k.stil('win', .3); k.snd('klik'); k.snd('open', { van: -.1 }); k.snd((v.twee ? v.sp.some(p => p.win >= 1000) : v.win >= v.inEigen && v.win >= 1000) ? 'win' : 'verlies', { van: -.35 }); }
    }
    if (op) { const h = v.hand; k.stil('opbouw', .08); k.snd('klik'); k.snd('open', { van: -.08 }); k.snd(h.goed ? 'goed' : 'slecht', { van: -.32, g: h.groot ? 1 : .6, duur: h.groot ? 0 : 2 }); if (h.groot && !h.goed) k.snd('kat', { van: -.7, g: .45 }); k.demp(h.groot ? 3 : 1.8); }
    was = { fase: f, open: v.hand?.open, wijst: v.wijst, nee: f === 'bod' && v.nee.some(Boolean) };
  };
}
