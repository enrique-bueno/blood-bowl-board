// Firebase adapter: sign-in, guest list, private team store, online matches. The game only talks to window.BBNET and window.claude.
import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signInWithCredential, onAuthStateChanged, signOut } from 'firebase/auth';
import { initializeFirestore, memoryLocalCache, connectFirestoreEmulator, doc, collection, query, where, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, runTransaction, onSnapshot, serverTimestamp, orderBy, addDoc } from 'firebase/firestore';
const CFG = window.BBCFG, app = initializeApp(CFG.firebase), V = CFG.v;
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
const db = initializeFirestore(app, { localCache: memoryLocalCache(), experimentalAutoDetectLongPolling: true, ignoreUndefinedProperties: true });
if (CFG.emulator) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }
let me = null, admin = false, off = 0, sent = 0;
const TS = t => t ? { s: t.seconds, ns: t.nanoseconds } : null, W = v => v === 'TS' ? serverTimestamp() : v,
  vals = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, W(v)])),
  M = d => { const m = d.data({ serverTimestamps: 'estimate' }), on = {}; for (const k in m.on || {}) on[k] = TS(m.on[k]); return { ...m, id_: d.id, on, upd: TS(m.upd), seed: TS(m.seed) }; },
  E = d => { const e = d.data(); return { ...e, at: TS(e.at) }; }, mref = m => doc(db, 'matches', m), lref = (m, n) => doc(db, 'matches', m, 'log', String(n).padStart(6, '0'));
// a listener that the server closes (sign-in refreshed, line lost for long) is opened again
const watch = (mk, cb) => { let stop = () => { }, dead = false, n = 0; const go = () => { stop = onSnapshot(mk(), { includeMetadataChanges: true }, s => { n = 0; cb(s); }, e => { console.warn('watch', e.code); if (!dead && n++ < 8) setTimeout(go, Math.min(30000, 800 * 2 ** n)); }); }; go(); return () => { dead = true; stop(); }; };
const newer = v => { if (!(v > V)) return; try { if (sessionStorage.getItem('bb-v') === String(v)) return; sessionStorage.setItem('bb-v', v); } catch { return; } location.reload(); };
const entries = s => s.docs.filter(d => !d.metadata.hasPendingWrites).map(E).filter(e => e.at).sort((a, b) => a.n - b.n);
window.BBNET = {
  user: () => me && { uid: me.uid, name: me.displayName || me.email }, get admin() { return admin; }, now: () => Date.now() + off,
  // one write that either lands whole or not at all: the next numbered entry plus the match card
  append(mid, n, e, patch) { const b = writeBatch(db); b.set(lref(mid, n), { ...e, n, by: me.uid, at: serverTimestamp(), v: V }); b.update(mref(mid), { ...vals(patch || {}), seq: n, upd: serverTimestamp() }); return b.commit(); },
  async log(mid, from) { return entries(await getDocs(query(collection(db, 'matches', mid, 'log'), where('n', '>=', from), orderBy('n')))); },
  watchLog(mid, after, cb) { return watch(() => query(collection(db, 'matches', mid, 'log'), where('n', '>', after), orderBy('n')), s => { const L = entries(s); for (const e of L) newer(e.v); if (L.length) cb(L); }); },
  watchMatch: (mid, cb) => watch(() => mref(mid), d => { if (!d.exists()) return; const m = M(d); if (sent && !d.metadata.hasPendingWrites) { const s = me.uid === m.p.h ? 'h' : 'a', t = m.on[s]; if (t) { off = t.s * 1000 - sent; if (Math.abs(off) < 2500) off = 0; sent = 0; } } cb(m); }),
  watchLive: (mid, s, cb) => { let p = ''; return watch(() => doc(db, 'matches', mid, 'live', s), d => { const x = d.data(); if (x && x.n + x.z !== p) { p = x.n + x.z; cb(x); } }); },
  live: (mid, s, o) => setDoc(doc(db, 'matches', mid, 'live', s), { n: o.n, z: o.z }).catch(() => { }),
  patch(mid, o, quiet) { if (Object.values(o).includes('TS')) sent = Date.now(); const p = updateDoc(mref(mid), { ...vals(o), ...(quiet ? {} : { upd: serverTimestamp() }) }); if (quiet) return p.catch(() => { }); return p; },
  async create(o) { const r = await addDoc(collection(db, 'matches'), { st: 'open', p: { h: me.uid, a: '' }, pl: [me.uid], inv: o.inv || '', fr: o.fr || 0, ko: o.ko || 0, t: { h: o.t }, mini: { h: o.mini }, tv: { h: o.tv }, id: { h: o.id }, seq: 0, wait: '', upd: serverTimestamp() }); return r.id; },
  join: (mid, o) => runTransaction(db, async t => { const d = await t.get(mref(mid)), m = d.data(); if (!m || m.st !== 'open' || m.pl.length > 1) throw Error('taken'); t.update(mref(mid), { st: 'pre', pl: [m.pl[0], me.uid], 'p.a': me.uid, 't.a': o.t, 'mini.a': o.mini, 'tv.a': o.tv, 'id.a': o.id, seed: serverTimestamp(), upd: serverTimestamp() }); }),
  watchMine: cb => watch(() => query(collection(db, 'matches'), where('pl', 'array-contains', me.uid)), s => cb(s.docs.map(M))),
  watchOpen: cb => watch(() => query(collection(db, 'matches'), where('st', '==', 'open')), s => cb(s.docs.map(M))),
  watchPeople: cb => watch(() => collection(db, 'people'), s => cb(s.docs.map(d => ({ id: d.id, ...d.data() })))),
  watchGuests: cb => { let A = [], Q = []; const f = () => cb(A, Q); const a = watch(() => collection(db, 'allowed'), s => { A = s.docs.map(d => ({ id: d.id, ...d.data() })); f(); }), b = watch(() => collection(db, 'requests'), s => { Q = s.docs.map(d => ({ id: d.id, ...d.data() })); f(); }); return () => { a(); b(); }; },
  allow: async (mail, name) => { const id = mail.trim().toLowerCase(); await setDoc(doc(db, 'allowed', id), { name: name || '' }); await deleteDoc(doc(db, 'requests', id)).catch(() => { }); },
  deny: id => deleteDoc(doc(db, 'requests', id)), drop: id => deleteDoc(doc(db, 'allowed', id)), signOut: async () => { await signOut(auth); location.reload(); }
};
// teams, season and results of this account. Kept as text, because the database cannot hold lists inside lists
const uref = p => { const [, , uid, id] = p.split('/'); return doc(db, 'users', uid, 'data', id); };
window.claude = { use: async k => k === 'user' ? { id: async () => me.uid } : k === 'db' ? { doc: p => ({ set: o => setDoc(uref(p), { u: o.u || 0, j: JSON.stringify(o) }) }), collection: p => ({ onSnapshot: (cb, er) => watch(() => collection(db, 'users', p.split('/')[2], 'data'), s => { if (s.metadata.hasPendingWrites) return; cb({ metadata: s.metadata, docs: s.docs.map(d => ({ id: d.id, data: () => { try { return JSON.parse(d.data().j); } catch { return null; } } })) }); }) }) } : null };
// two people on one browser keep their own teams: this browser's copy is put away when someone else signs in
const swap = uid => { const L = localStorage, was = L.getItem('bb-uid'); if (was === uid) return; const mine = k => /^bb[a-z]?-/.test(k) && k !== 'bb-uid'; if (was) { const o = {}; for (const k of Object.keys(L)) if (mine(k)) { o[k] = L.getItem(k); L.removeItem(k); } try { L.setItem('keep:' + was, JSON.stringify(o)); } catch { } } const b = L.getItem('keep:' + uid); if (b) { const o = JSON.parse(b); for (const k in o) L.setItem(k, o[k]); L.removeItem('keep:' + uid); } L.setItem('bb-uid', uid); };
// ---- the door
const $ = s => document.querySelector(s), say = (t, sub, btn) => { $('#gt').textContent = t; $('#gs').textContent = sub || ''; $('#gin').hidden = !btn; $('#gin').lastChild.textContent = btn || ''; $('#gout').hidden = !auth.currentUser; };
const enter = () => { $('#gate').remove(); const s = document.createElement('script'); s.textContent = $('#appjs').textContent; document.body.append(s); };
const signIn = async () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); say('Signing in', '', ''); try { await signInWithPopup(auth, p); } catch (e) { if (/popup-blocked|operation-not-supported/.test(e.code)) return signInWithRedirect(auth, p); say('', /closed|cancelled/.test(e.code) ? '' : e.code === 'auth/network-request-failed' ? 'No connection' : 'Sign-in did not work (' + e.code + ')', 'Sign in with Google'); } };
$('#gin').onclick = signIn; $('#gout').onclick = () => signOut(auth);
let inside = false, stopQ = null;
onAuthStateChanged(auth, async u => {
  if (inside) { if (!u || u.uid !== me.uid) location.reload(); return; } stopQ?.(); stopQ = null; if (!u) return say('', '', 'Sign in with Google');
  me = u; say('Opening', '', ''); const mail = (u.email || '').toLowerCase(), kept = localStorage.getItem('bb-ok') === u.uid; let d;
  const ok = x => { if (inside) return; inside = true; stopQ?.(); admin = !!x.admin; try { localStorage.setItem('bb-ok', u.uid); } catch { } swap(u.uid); const n = (x.name || u.displayName || mail.split('@')[0]).split(' ')[0].slice(0, 20); setDoc(doc(db, 'people', u.uid), { name: n }).catch(() => { }); enter(); };
  try { d = await Promise.race([getDoc(doc(db, 'allowed', mail)), new Promise((_, r) => setTimeout(() => r(Error('slow')), 9000))]); } catch (e) { if (kept && e.code !== 'permission-denied') return ok({}); return say('', 'No connection. Reload to try again.', ''); }
  if (d.exists()) return ok(d.data()); localStorage.removeItem('bb-ok');
  setDoc(doc(db, 'requests', mail), { name: u.displayName || '', at: serverTimestamp() }).catch(() => { });
  say('Not on the guest list yet', mail + ' has asked to join. This page opens by itself once you are let in.', '');
  stopQ = watch(() => doc(db, 'allowed', mail), s => { if (s.exists()) ok(s.data()); });
});
if (CFG.emulator) window.__signIn = (mail, name) => signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: mail, email: mail, email_verified: true, name })));
