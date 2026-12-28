/* Kant van de kijker: soort verhaal kiezen, opschrijven, verzegelen. */
import { SPELLEN, MAX_TEKENS, MIN_TEKENS } from './config.js?v=2';
import { opslag } from './data.js?v=2';
import { $, el } from './beeld.js?v=2';

const VOLG = ['geheim', 'ruzie', 'storytime'], kast = { get: k => { try { return localStorage.getItem('verhalen.' + k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem('verhalen.' + k, v); } catch { } } };
let cat = null, bezig = false;
const klaarOpslag = opslag(); klaarOpslag.catch(() => { });
const fout = t => { $('fout').hidden = !t; $('fout').textContent = t || ''; }, metNaam = () => !!document.querySelector('input[name=wie]:checked').value;
const beeld = c => `url(decor/kies-${c}.webp)`;

$('deuren').append(...VOLG.map(c => { const b = el('button', { type: 'button', class: 'deur', onclick: () => naar(c) }, el('b', {}, SPELLEN[c].knop), el('span', {}, SPELLEN[c].uitleg)); b.style.backgroundImage = beeld(c); return b; }));
function toon(v) { for (const x of ['kies', 'schrijf', 'klaar']) $(x).hidden = x !== v; scrollTo(0, 0); }
async function naar(c) {
  cat = c; fout(''); const S = SPELLEN[c]; $('fBeeld').style.backgroundImage = beeld(c); $('fVraag').textContent = S.vraag; $('fBlad').textContent = S.blad; $('fTip').textContent = S.tip; $('stuur').textContent = S.stuur; $('form').className = 'blad-in ' + c;
  toon('schrijf'); hoog(); kast.set('cat', c);
  let o; try { o = await klaarOpslag; } catch (e) { console.error(e); $('invul').style.display = 'none'; $('login').hidden = false; $('login').replaceChildren(el('p', { class: 'fout' }, 'De site kon niet laden. Check je internet en ververs de pagina.')); return; }
  const mag = o.ingelogd && o.bevestigd; $('login').hidden = mag; $('invul').style.display = mag ? 'grid' : 'none'; hoog();
}
$('terug').onclick = $('nog').onclick = () => { cat = null; toon('kies'); };

/* Het blad groeit mee met je verhaal. */
const T = $('tekst'); T.maxLength = MAX_TEKENS; T.value = kast.get('concept');
function hoog() { T.style.height = 'auto'; T.style.height = Math.max(306, Math.ceil(T.scrollHeight / 34) * 34) + 'px'; }
function tel() { const n = T.value.trim().length; $('tel').textContent = T.value.length.toLocaleString('nl-NL') + ' / ' + MAX_TEKENS.toLocaleString('nl-NL'); $('telMin').textContent = n && n < MIN_TEKENS ? 'Vertel nog iets meer' : ''; }
T.oninput = () => { fout(''); kast.set('concept', T.value); tel(); hoog(); }; tel(); document.fonts?.ready.then(hoog); addEventListener('resize', hoog);
document.querySelectorAll('input[name=wie]').forEach(i => { i.onchange = () => { const m = metNaam(); $('dNaam').hidden = !m; if (m && !$('naam').value) { try { $('naam').value = JSON.parse(localStorage.getItem('kasmiMe')).username || ''; } catch { } } if (m) $('naam').focus(); }; });

/* De brief gaat in de envelop, de klep gaat dicht en er komt een zegel op. */
const BRIEF = '<i class="rug"></i><i class="vel"></i><i class="voor"></i><i class="onder"></i><i class="klep"></i><svg viewBox="0 0 100 100"><path d="M50 3c9 0 11 6 19 8s15 2 18 10-1 13 2 21 9 10 7 18-9 9-12 16-3 14-11 17-14-2-22 1-13 6-21 2-8-11-14-16S4 71 4 62s6-12 7-20-1-15 5-21 13-5 19-10 7-8 15-8z" fill="#9c2015"/><circle cx="50" cy="50" r="33" fill="#7f160d"/><circle cx="50" cy="50" r="30" fill="#a8261a"/><path d="M50 14c-6-9-18-11-26-4-5 5-9 8-14 6-4-2-4-7 0-8-6-1-10 4-9 10 2 9 13 12 23 9 10-2 19-5 26-11 7 6 16 9 26 11 10 3 21 0 23-9 1-6-3-11-9-10 4 1 4 6 0 8-5 2-9-1-14-6-8-7-20-5-26 4z" fill="#6b0f07" transform="translate(27 42) scale(.46)"/></svg>';
$('form').onsubmit = async e => {
  e.preventDefault(); if (bezig || !cat) return; fout('');
  const tekst = T.value.trim(), naam = metNaam() ? $('naam').value.trim() : '';
  if (tekst.length < MIN_TEKENS) { T.focus(); return fout('Vertel nog iets meer. Een paar zinnen is genoeg.'); }
  if (metNaam() && !naam) { $('naam').focus(); return fout('Vul je naam in, of kies Anoniem.'); }
  bezig = $('stuur').disabled = true; $('stuur').textContent = 'Even verzegelen…';
  try {
    await (await klaarOpslag).stuur({ cat, naam, tekst });
    T.value = ''; kast.set('concept', ''); kast.set('laatst', Date.now()); tel(); $('kKop').textContent = SPELLEN[cat].binnen; toon('klaar'); $('brief').innerHTML = BRIEF; $('kKop').focus({ preventScroll: true });
  } catch (err) {
    console.error(err); fout(err.code === 'permission-denied' ? (Date.now() - kast.get('laatst') < 90000 ? 'Je hebt net al iets ingestuurd. Wacht een minuut en probeer het opnieuw.' : 'Insturen gaat bijna open. Probeer het straks nog een keer. Je verhaal staat hier nog.') : 'Insturen lukte niet. Check je internet en probeer het opnieuw. Je verhaal staat hier nog.');
  } finally { bezig = $('stuur').disabled = false; $('stuur').textContent = SPELLEN[cat]?.stuur || 'Stuur in'; }
};
const q = new URLSearchParams(location.search), c0 = q.get('c') || (q.has('verder') && kast.get('cat')); if (SPELLEN[c0]) naar(c0);
