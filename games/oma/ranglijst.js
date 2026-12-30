// De ranglijst: iedereen die ooit speelde staat er één keer in, met zijn beste potje. Bewaren doet degene die hem maakt (lees en schrijf):
// op de site is dat de database van Nabil, met de familie is het de telefoon zelf.
export function maakRang({ lijst = [], schrijf = () => { } } = {}) {
  let L = (Array.isArray(lijst) ? lijst : []).filter(x => x && x.id && typeof x.w === 'number'); const orden = () => L.sort((a, b) => b.w - a.w || a.d - b.d); orden();
  const plek = id => L.findIndex(x => x.id === id) + 1;
  /* wat er in beeld komt: de top 10, en wie er net speelde met zijn plek */
  const beeld = (nu = []) => ({ totaal: L.length, top: L.slice(0, 10).map(x => ({ n: x.n, w: x.w, nu: nu.some(y => y.id === x.id) })), nu: nu.map(y => ({ n: y.n, w: y.w, best: L[plek(y.id) - 1].w, plek: plek(y.id), nieuw: y.nieuw })) });
  return {
    /* wie: [{ id, n: naam, w: winst }]. Geeft het beeld terug. nieuw = dit was zijn beste potje tot nu toe. */
    voeg(wie, d = Date.now()) { const nu = wie.map(({ id, n, w }) => { const x = L.find(y => y.id === id), nieuw = !x || w > x.w; if (!x) L.push({ id, n, w, d }); else { x.n = n; if (nieuw) { x.w = w; x.d = d; } } return { id, n, w, nieuw }; }); orden(); L = L.slice(0, 5000); schrijf(L); return beeld(nu); },
    weg(id) { L = L.filter(x => x.id !== id); schrijf(L); }, beeld, get lijst() { return L; }
  };
}
