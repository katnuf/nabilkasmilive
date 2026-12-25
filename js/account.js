import { ready, auth, db, isAdmin } from './kasmi.js?v=5';
import { GAMES } from '../games/games.js?v=5';
import {
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification,
  sendPasswordResetEmail, updateProfile, signOut, deleteUser, reauthenticateWithCredential, EmailAuthProvider
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  doc, collection, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, onSnapshot, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const MIN_LEEFTIJD = 13;
const $ = id => document.getElementById(id);
const VIEWS = ['laden', 'login', 'vergeten', 'nieuw', 'mail', 'profiel', 'kijker', 'admin'];
let profiel = null, admin = false, alsKijker = false, foto = '', bezig = false, poll = 0;
let live = null, spelers = [], mijn = null;
let stopLive = null, stopSpelers = null, spelersSid = null;

/* ---------- hulpjes ---------- */
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k === 'class' ? n.className = v : k in n ? n[k] = v : n.setAttribute(k, v);
  n.append(...kids.filter(k => k != null && k !== false));
  return n;
}
const knop = (tekst, cls, fn) => el('button', { type: 'button', class: 'btn ' + cls, onclick: e => doe(e.currentTarget, fn) }, tekst);
function avatar(p, groot) {
  const a = el('span', { class: 'av' + (groot ? ' big' : '') });
  return vulAvatar(a, p);
}
function vulAvatar(a, p) {
  a.textContent = '';
  if (p?.photo) { const i = el('img', { alt: '' }); i.src = p.photo; i.style.cssText = 'width:100%;height:100%;object-fit:cover'; a.append(i); }
  else a.textContent = (p?.username || '?')[0].toUpperCase();
  return a;
}
function meld(tekst, fout) { const m = $('msg'); m.hidden = !tekst; m.textContent = tekst || ''; m.classList.toggle('err', !!fout); if (tekst) m.scrollIntoView({ block: 'nearest' }); }
function toon(v) {
  for (const x of VIEWS) $('v-' + x).hidden = x !== v;
  $('me').hidden = !auth?.currentUser;
  document.querySelector('#me [data-go]').hidden = !profiel;
  if (v !== 'mail') { clearInterval(poll); poll = 0; }
}
const FOUTEN = {
  'auth/email-already-in-use': 'Dit e-mailadres heeft al een account. Log in of vraag een nieuw wachtwoord aan.',
  'auth/invalid-credential': 'E-mailadres of wachtwoord klopt niet.',
  'auth/wrong-password': 'E-mailadres of wachtwoord klopt niet.',
  'auth/user-not-found': 'E-mailadres of wachtwoord klopt niet.',
  'auth/invalid-email': 'Dit e-mailadres klopt niet.',
  'auth/weak-password': 'Kies een sterker wachtwoord.',
  'auth/password-does-not-meet-requirements': 'Kies een sterker wachtwoord.',
  'auth/too-many-requests': 'Te vaak geprobeerd. Wacht een paar minuten en probeer het opnieuw.',
  'auth/network-request-failed': 'Geen verbinding. Check je internet en probeer het opnieuw.',
  'auth/user-disabled': 'Dit account is geblokkeerd.',
  'permission-denied': 'Dit mag niet of kan nu niet meer. Ververs de pagina en probeer het opnieuw.',
  'unavailable': 'Geen verbinding. Check je internet en probeer het opnieuw.'
};
function foutTekst(e) { console.error(e); return e.nl || FOUTEN[e.code] || 'Er ging iets mis. Probeer het opnieuw. (' + (e.code || e.message) + ')'; }
const nl = t => Object.assign(new Error(t), { nl: t });
async function doe(btn, fn) {
  if (btn) btn.disabled = true;
  meld('');
  try { await fn(); } catch (e) { meld(foutTekst(e), true); } finally { if (btn) btn.disabled = false; }
}
function formulier(id, fn) {
  $(id).addEventListener('submit', e => { e.preventDefault(); const f = e.target; doe(f.querySelector('button.btn:not([type=button])'), () => fn(f.elements, f)); });
}
async function verklein(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url;
    await img.decode().catch(() => { throw nl('Deze foto kan niet geopend worden. Kies een JPG of PNG.'); });
    const c = document.createElement('canvas'), m = Math.min(img.naturalWidth, img.naturalHeight); c.width = c.height = 160;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 160, 160);
    x.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, 160, 160);
    return c.toDataURL('image/jpeg', .8);
  } finally { URL.revokeObjectURL(url); }
}
/* De homepage laat hiermee je naam rechtsboven zien, zonder Firebase te laden. */
function onthoud() {
  try { profiel ? localStorage.setItem('kasmiMe', JSON.stringify({ username: profiel.username, photo: profiel.photo })) : localStorage.removeItem('kasmiMe'); } catch (e) {}
}

/* ---------- account ---------- */
async function stuurMail(user) {
  auth.languageCode = 'nl';
  /* De mail begint met 'Hallo <displayName>'. */
  if (user.displayName !== 'strijder') await updateProfile(user, { displayName: 'strijder' });
  await sendEmailVerification(user);
}
async function maakProfiel(user, f) {
  const username = f.username.value.trim(), lower = username.toLowerCase(), b = writeBatch(db);
  b.set(doc(db, 'usernames', lower), { uid: user.uid });
  b.set(doc(db, 'profiles', user.uid), { username, usernameLower: lower, photo: foto, createdAt: serverTimestamp() });
  b.set(doc(db, 'users', user.uid), { name: f.name.value.trim(), birthdate: f.birth.value, createdAt: serverTimestamp() });
  await b.commit();
}
function checkGegevens(f) {
  if (!f.name.value.trim()) throw nl('Vul je naam in.');
  const [j, m, d] = f.birth.value.split('-').map(Number), nu = new Date();
  let lft = nu.getFullYear() - j; if (nu.getMonth() + 1 < m || (nu.getMonth() + 1 === m && nu.getDate() < d)) lft--;
  if (lft < 0 || lft > 120) throw nl('Check je geboortedatum.');
  if (lft < MIN_LEEFTIJD) throw nl('Je moet minimaal ' + MIN_LEEFTIJD + ' jaar zijn voor een account.');
}
async function checkVrij(naam) {
  if ((await getDoc(doc(db, 'usernames', naam.trim().toLowerCase()))).exists()) throw nl('Deze gebruikersnaam is al bezet. Kies een andere.');
}
formulier('f-nieuw', async (f, form) => {
  checkGegevens(f); await checkVrij(f.username.value);
  bezig = true;
  try {
    let user = auth.currentUser;
    const nieuw = !user;
    if (nieuw) user = (await createUserWithEmailAndPassword(auth, f.email.value.trim(), f.pw.value)).user;
    await maakProfiel(user, f);
    if (nieuw) await stuurMail(user).catch(e => meld(foutTekst(e), true));
    form.reset(); foto = '';
  } finally { bezig = false; }
  await route();
});
formulier('f-login', async (f, form) => { await signInWithEmailAndPassword(auth, f.email.value.trim(), f.pw.value); form.reset(); });
formulier('f-vergeten', async f => {
  auth.languageCode = 'nl';
  await sendPasswordResetEmail(auth, f.email.value.trim()).catch(e => { if (e.code !== 'auth/user-not-found') throw e; });
  meld('Als dit adres een account heeft, staat er zo een mail in je inbox. Kijk ook bij spam.');
});
formulier('f-weg', async (f, form) => {
  const u = auth.currentUser;
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, f.pw.value));
  bezig = true;
  try {
    stopAlles();
    if (mijn && live?.sid && mijn.status !== 'rejected') await deleteDoc(doc(db, 'sessions', live.sid, 'players', u.uid));
    const b = writeBatch(db);
    b.delete(doc(db, 'usernames', profiel.usernameLower)); b.delete(doc(db, 'profiles', u.uid)); b.delete(doc(db, 'users', u.uid));
    await b.commit(); await deleteUser(u);
    form.reset();
  } finally { bezig = false; }
  await route(); meld('Je account is verwijderd.');
});
$('uit').onclick = e => doe(e.currentTarget, () => signOut(auth));
$('opnieuw').onclick = e => doe(e.currentTarget, async () => { await stuurMail(auth.currentUser); meld('De mail is opnieuw verstuurd.'); });
async function checkMail() {
  const u = auth.currentUser; if (!u) return false;
  await u.reload(); if (!auth.currentUser.emailVerified) return false;
  await auth.currentUser.getIdToken(true); await route(); return true;
}
$('bevestigd').onclick = e => doe(e.currentTarget, async () => { if (!await checkMail()) throw nl('Je mail is nog niet bevestigd. Klik eerst op de link in de mail.'); });
$('foto1').onchange = e => e.target.files[0] && doe(null, async () => { foto = await verklein(e.target.files[0]); vulAvatar(document.querySelector('[data-av=nieuw]'), { photo: foto }); });
$('foto2').onchange = e => e.target.files[0] && doe(null, async () => {
  const p = await verklein(e.target.files[0]);
  await updateDoc(doc(db, 'profiles', auth.currentUser.uid), { photo: p });
  profiel.photo = p; onthoud(); toonProfiel();
});
function toonProfiel() { $('pNaam').textContent = profiel.username; vulAvatar(document.querySelector('[data-av=profiel]'), profiel); toon('profiel'); }
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]')?.dataset.go; if (!go) return;
  meld('');
  if (go === 'profiel') toonProfiel();
  else if (go === 'thuis') doe(null, route);
  else { if (go === 'nieuw') nieuwScherm(false); toon(go); }
});
function nieuwScherm(alleenProfiel) {
  $('nieuwKop').textContent = alleenProfiel ? 'Maak je account af' : 'Account aanmaken';
  document.querySelectorAll('.alleen-nieuw').forEach(n => { n.hidden = alleenProfiel; const i = n.querySelector('input'); if (i) i.disabled = alleenProfiel; });
  vulAvatar(document.querySelector('[data-av=nieuw]'), { photo: foto });
}

/* ---------- welk scherm ---------- */
function stopAlles() { stopLive?.(); stopSpelers?.(); stopLive = stopSpelers = null; spelersSid = null; }
async function route() {
  const u = auth.currentUser;
  if (!u) { stopAlles(); profiel = live = mijn = null; admin = alsKijker = false; onthoud(); return toon('login'); }
  const s = await getDoc(doc(db, 'profiles', u.uid));
  profiel = s.exists() ? s.data() : null; onthoud();
  if (!profiel) { nieuwScherm(true); return toon('nieuw'); }
  if (!u.emailVerified) {
    $('mailadres').textContent = u.email; toon('mail');
    if (!poll) poll = setInterval(() => { if (!document.hidden) checkMail().catch(() => {}); }, 5000);
    return;
  }
  if (!(await u.getIdTokenResult()).claims.email_verified) await u.getIdToken(true);
  admin = await isAdmin();
  toon(admin && !alsKijker ? 'admin' : 'kijker');
  stopAlles();
  stopLive = onSnapshot(doc(db, 'state', 'live'), d => { live = d.exists() && d.data().sid ? d.data() : null; volgSpelers(); teken(); }, e => meld(foutTekst(e), true));
}
function volgSpelers() {
  const sid = live?.sid || null; if (sid === spelersSid) return;
  stopSpelers?.(); stopSpelers = null; spelersSid = sid; spelers = []; mijn = null;
  if (!sid) return;
  const fout = e => meld(foutTekst(e), true);
  if (admin && !alsKijker) stopSpelers = onSnapshot(collection(db, 'sessions', sid, 'players'), s => {
    spelers = s.docs.map(d => ({ uid: d.id, ...d.data() })).sort((a, b) => (a.at?.toMillis?.() ?? Infinity) - (b.at?.toMillis?.() ?? Infinity)); teken();
  }, fout);
  else stopSpelers = onSnapshot(doc(db, 'sessions', sid, 'players', auth.currentUser.uid), d => { mijn = d.exists() ? d.data() : null; teken(); }, fout);
}
function teken() { admin && !alsKijker ? tekenAdmin() : tekenKijker(); }

/* Het spel-iframe blijft staan zolang de sessie loopt, zodat een update van de lijst het spel niet herlaadt. */
function frame(host) {
  if (live?.status !== 'playing' || !/^games\/[a-z0-9-]+\/$/.test(live.url || '')) return null;
  const src = live.url + '?sid=' + encodeURIComponent(live.sid) + '&v=5';   /* v ophogen bij elke wijziging, anders gebruikt de browser oude bestanden */
  const f = el('iframe', { title: live.title, allow: 'autoplay; fullscreen; camera; microphone' }); f.src = src; f.dataset.src = src; f.className = 'heel'; return f;
}
function plaatsFrame(plek) {
  const n = frame(), oud = plek.firstElementChild;
  if (n && oud?.dataset.src === n.dataset.src) return;
  plek.replaceChildren(...(n ? [n] : [])); heel(true);
}
/* Het spel vult het hele venster. Het spel zelf kan naarLobby() aanroepen. */
function heel(aan) {
  const f = document.querySelector('iframe'); f?.classList.toggle('heel', aan);
  document.body.classList.toggle('speelt', !!f && aan); $('terugSpel').hidden = !f || aan;
}
window.naarLobby = () => { heel(false); scrollTo(0, 0); };
$('terugSpel').onclick = () => heel(true);
function vakken(v) {
  if (!v.firstElementChild?.dataset.vak) v.replaceChildren(el('div', { class: 'stack' }), el('div', {}));
  v.children[0].dataset.vak = '1';
  return [v.children[0], v.children[1]];
}

const logo = g => /^games\/[a-z0-9-]+\/[a-z0-9-]+\.(webp|png|svg)$/.test(g?.logo || '') ? el('img', { class: 'logo', src: g.logo, alt: g.title }) : null;

/* ---------- kijker ---------- */
function tekenKijker() {
  const [info, spel] = vakken($('v-kijker')), uid = auth.currentUser?.uid; if (!uid) return;
  const uit = [], sid = live?.sid, ref = sid && doc(db, 'sessions', sid, 'players', uid);
  const weg = () => knop('Toch niet meedoen', 'alt s', () => deleteDoc(ref));
  if (!live) uit.push(el('h1', {}, 'Hoi ' + profiel.username + '!'), el('p', {}, 'Er staat nu geen spel klaar. Laat deze pagina open: zodra Nabil een spel start, zie je het hier vanzelf.'), el('div', { class: 'row' }, el('a', { class: 'btn', href: 'https://www.twitch.tv/nabilkasmilive' }, 'Kijk op Twitch')));
  else {
    uit.push(el('span', { class: 'live' }, live.status === 'playing' ? 'Spel is bezig' : 'Nieuw spel'), logo(live) || el('div', { class: 'big' }, live.title));
    if (live.desc) uit.push(el('p', {}, live.desc));
    if (!mijn) uit.push(live.open
      ? el('div', { class: 'row' }, knop('Join game', '', () => setDoc(ref, { username: profiel.username, photo: profiel.photo, status: 'pending', at: serverTimestamp() })))
      : el('p', { class: 'msg' }, 'Je kunt nu niet meer joinen. Kijk mee op Twitch!'));
    else if (mijn.status === 'pending') uit.push(el('p', { class: 'msg' }, 'Je aanvraag is verstuurd. Wachten tot Nabil je accepteert…'), el('div', { class: 'row' }, weg()));
    else if (mijn.status === 'accepted') uit.push(el('p', { class: 'msg', style: 'background:var(--ok)' }, live.status === 'playing' ? 'Je doet mee. Veel succes!' : 'Je bent geaccepteerd! Het spel begint zo.'), live.status !== 'playing' && el('div', { class: 'row' }, weg()));
    else uit.push(el('p', { class: 'msg' }, 'Je zit deze ronde niet in het spel. Kijk mee op Twitch!'));
  }
  if (admin) uit.push(el('div', { class: 'row' }, knop('Terug naar admin', 'alt s', () => { alsKijker = false; return route(); })));
  info.replaceChildren(...uit.filter(Boolean));
  if (mijn?.status === 'accepted') plaatsFrame(spel); else { spel.replaceChildren(); heel(false); }
}

/* ---------- admin ---------- */
const liveRef = () => doc(db, 'state', 'live');
const nieuwSid = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => b.toString(16).padStart(2, '0')).join('');
const launch = g => setDoc(liveRef(), { sid: nieuwSid(), gameId: g.id, title: g.title, desc: g.desc || '', url: g.url || '', logo: g.logo || '', status: 'lobby', open: true, at: serverTimestamp() });
const zet = (p, status) => updateDoc(doc(db, 'sessions', live.sid, 'players', p.uid), { status });
async function iedereen(lijst) {
  for (let i = 0; i < lijst.length; i += 400) { const b = writeBatch(db); lijst.slice(i, i + 400).forEach(p => b.update(doc(db, 'sessions', live.sid, 'players', p.uid), { status: 'accepted' })); await b.commit(); }
}
function lijstje(titel, lijst, leeg, acties) {
  return el('section', {}, el('h2', {}, titel + ' (' + lijst.length + ')'), el('ul', { class: 'pl' },
    ...(lijst.length ? lijst.map(p => el('li', {}, avatar(p), el('b', {}, p.username), ...acties(p))) : [el('li', { class: 'none' }, leeg)])));
}
function tekenAdmin() {
  const v = $('v-admin');
  if (!live) {
    if (v.dataset.mode === 'kies') return; setTimeout(() => heel(false)); /* niet overschrijven terwijl je typt */
    v.dataset.mode = 'kies';
    const naam = el('input', { id: 'eigen', maxLength: 60, placeholder: 'Bijvoorbeeld: Fortnite met kijkers' });
    v.replaceChildren(el('div', { class: 'box' }, el('h1', {}, 'Kies een spel'), el('p', {}, 'Launch een spel en je kijkers zien meteen de knop Join game.'),
      el('div', { class: 'games' },
        ...GAMES.map(g => el('div', { class: 'g' }, el('div', {}, logo(g), el('h3', {}, g.title), el('p', {}, g.desc), !g.url && el('p', { class: 'hint' }, 'Het spelscherm volgt nog. Joinen en accepteren werkt al.')), knop('Launch', '', () => launch(g)))),
        el('div', { class: 'g' }, el('label', {}, el('span', {}, 'Eigen spel'), naam), knop('Launch', 'org', () => { if (!naam.value.trim()) throw nl('Vul eerst een naam in voor je spel.'); return launch({ id: 'eigen', title: naam.value.trim() }); }))),
      el('div', { class: 'row' }, knop('Bekijk als kijker', 'alt s', () => { alsKijker = true; return route(); }))));
    return;
  }
  if (v.dataset.mode !== 'live') { v.dataset.mode = 'live'; v.replaceChildren(el('div', { class: 'box' }), el('div', {}), el('div', { class: 'box' })); }
  const [kop, spel, lijsten] = v.children, wacht = spelers.filter(p => p.status === 'pending'), mee = spelers.filter(p => p.status === 'accepted'), niet = spelers.filter(p => p.status === 'rejected');
  kop.replaceChildren(el('span', { class: 'live' }, live.status === 'playing' ? 'Spel is bezig' : live.open ? 'Kijkers kunnen joinen' : 'Joinen is gesloten'), el('h1', {}, live.title),
    el('div', { class: 'row' },
      live.status !== 'playing' && knop('Start spel', 'ok', () => updateDoc(liveRef(), { status: 'playing', open: false })),
      knop(live.open ? 'Sluit joinen' : 'Open joinen', 'alt', () => updateDoc(liveRef(), { open: !live.open })),
      knop('Stop spel', '', () => deleteDoc(liveRef()))));
  plaatsFrame(spel);
  lijsten.replaceChildren(el('div', { class: 'lists' },
    lijstje('Wil meedoen', wacht, 'Nog geen aanvragen.', p => [knop('Accepteer', 'ok s', () => zet(p, 'accepted')), knop('Weiger', 'alt s', () => zet(p, 'rejected'))]),
    lijstje('Doet mee', mee, 'Nog niemand.', p => [knop('Eruit', 'alt s', () => zet(p, 'rejected'))]),
    niet.length > 0 && lijstje('Geweigerd', niet, '', p => [knop('Toch accepteren', 'alt s', () => zet(p, 'accepted'))])),
    ...(wacht.length > 1 ? [el('div', { class: 'row' }, knop('Accepteer iedereen (' + wacht.length + ')', 'ok', () => iedereen(wacht)))] : []));
}

/* ---------- start ---------- */
if (!ready) { $('v-laden').firstElementChild.textContent = 'Accounts komen er zo aan. Probeer het later nog eens!'; }
else { auth.languageCode = 'nl'; onAuthStateChanged(auth, () => { if (!bezig) { $('v-admin').dataset.mode = ''; route().catch(e => { toon('laden'); meld(foutTekst(e), true); }); } }); }
