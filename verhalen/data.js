/* Opslag. Echt: Firestore. Met ?demo in de link: nepverhalen in het geheugen, zonder inloggen. */
export const DEMO = new URLSearchParams(location.search).has('demo') || !!window.VERHALEN_DEMO;

export async function opslag() {
  if (DEMO) return (await import('./demo.js?v=2')).default();
  const [{ auth, db, isAdmin }, A, F] = await Promise.all([import('../js/kasmi.js?v=34'),
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js'), import('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js')]);
  const { doc, collection, getDoc, getDocs, setDoc, updateDoc, writeBatch, deleteDoc, onSnapshot, query, where, limit, serverTimestamp } = F;
  const user = await new Promise(ok => { const stop = A.onAuthStateChanged(auth, u => { stop(); ok(u); }); });
  const inst = doc(db, 'sessions', 'instellingen', 'secret', 'verhalen');
  const uit = s => s.docs.map(d => ({ id: d.id, ...d.data(), at: d.data().at?.toMillis?.() ?? Date.now() })).sort((a, b) => a.at - b.at);
  return {
    ingelogd: !!user, bevestigd: !!user?.emailVerified, isAdmin,
    /* Bij een verhaal staat nooit een account. Alleen in verhaalLimiet staat wanneer iemand voor het laatst instuurde, tegen spam; dat kan niemand op de site lezen. */
    async stuur({ cat, tekst = '', naam = '' }) {
      if (!(await user.getIdTokenResult()).claims.email_verified) await user.getIdToken(true);
      const id = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''), b = writeBatch(db);
      b.set(doc(db, 'verhalen', id), { cat, tekst, naam, status: 'nieuw', at: serverTimestamp() });
      b.set(doc(db, 'verhaalLimiet', user.uid), { at: serverTimestamp(), id });
      await b.commit();
    },
    volg: (cb, fout) => onSnapshot(query(collection(db, 'verhalen'), where('status', 'in', ['nieuw', 'klaar', 'check']), limit(500)), s => cb(uit(s)), fout),
    gehad: async () => uit(await getDocs(query(collection(db, 'verhalen'), where('status', '==', 'gehad'), limit(200)))).reverse(),
    zet: (id, data) => updateDoc(doc(db, 'verhalen', id), data),
    weg: ids => Promise.all(ids.map(id => deleteDoc(doc(db, 'verhalen', id)))),
    leesInst: async () => { const s = await getDoc(inst); return s.exists() ? s.data() : {}; },
    zetInst: data => setDoc(inst, data, { merge: true }),
    leesTurn: async () => { const s = await getDoc(doc(db, 'sessions', 'instellingen', 'secret', 'turn')); return s.exists() ? s.data() : null; }
  };
}
