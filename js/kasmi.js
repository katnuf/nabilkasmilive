/* Gedeelde koppeling met Firebase, voor account.html en voor de spellen in /games. Zie games/README.md. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  getFirestore, doc, collection, getDoc, setDoc, deleteDoc, onSnapshot, query, where, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js?v=29';

export const ready = !!firebaseConfig;
const app = ready ? initializeApp(firebaseConfig) : null;
export const auth = ready ? getAuth(app) : null;
export const db = ready ? getFirestore(app) : null;

/* Alleen admins mogen config/admin lezen; de lijst met admins staat in de Firestore-regels. */
export async function isAdmin() {
  try { await getDoc(doc(db, 'config', 'admin')); return true; }
  catch (e) { if (e.code === 'permission-denied') return false; throw e; }
}

/* Voor spellen: const spel = await openSpel(); */
export async function openSpel() {
  const sid = new URLSearchParams(location.search).get('sid');
  if (!ready || !sid) throw new Error('Open dit spel via je account op nabilkasmilive.nl.');
  const user = await new Promise(ok => { const stop = onAuthStateChanged(auth, u => { stop(); ok(u); }); });
  if (!user) throw new Error('Je bent niet ingelogd.');
  const host = await isAdmin();
  const uid = user.uid, at = (...p) => doc(db, 'sessions', sid, ...p);
  const fout = e => console.error('Spel:', e);
  const lijst = (q, cb) => onSnapshot(q, s => cb(s.docs.map(d => ({ uid: d.id, ...d.data() }))), fout);
  return {
    sid, uid, host,
    /* iedereen die geaccepteerd is: [{uid, username, photo}] */
    spelers: cb => lijst(query(collection(db, 'sessions', sid, 'players'), where('status', '==', 'accepted')), cb),
    /* stand die alle kijkers mogen zien; alleen de host schrijft */
    stand: cb => onSnapshot(at('public', 'stand'), s => cb(s.exists() ? s.data() : null), fout),
    zetStand: data => setDoc(at('public', 'stand'), data),
    /* alleen voor de host, bijvoorbeeld het goede antwoord */
    leesGeheim: async () => { const s = await getDoc(at('secret', 'data')); return s.exists() ? s.data() : null; },
    /* instellingen die voor elk spel blijven staan; alleen admins kunnen ze lezen en schrijven */
    leesInstelling: async naam => { const s = await getDoc(doc(db, 'sessions', 'instellingen', 'secret', naam)); return s.exists() ? s.data() : null; },
    zetInstelling: (naam, data) => setDoc(doc(db, 'sessions', 'instellingen', 'secret', naam), data),
    /* cadeau voor een speler; die kiest daarna zelf ja of nee op zijn accountpagina */
    geefCadeau: (id, uid, username, prize) => setDoc(doc(db, 'prizes', sid + '_' + id), { uid, username, prize, status: 'open', at: serverTimestamp(), statusAt: serverTimestamp() }),
    zetGeheim: data => setDoc(at('secret', 'data'), data),
    /* speler stuurt een zet of antwoord; alleen de speler zelf en de host kunnen die lezen */
    stuurZet: (type, value, n = 0) => setDoc(at('moves', uid), { type, value, n, at: serverTimestamp() }),
    zetten: cb => lijst(collection(db, 'sessions', sid, 'moves'), cb),
    wisZet: id => deleteDoc(at('moves', id))
  };
}
