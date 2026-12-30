// Firebase adapter: sign-in, guest list, private team store, online matches. The game only talks to window.BBNET and window.claude.
import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signInWithCredential, onAuthStateChanged, signOut } from 'firebase/auth';
import { initializeFirestore, memoryLocalCache, connectFirestoreEmulator, doc, collection, query, where, getDoc, getDocs, setDoc, updateDoc, deleteDoc, runTransaction, onSnapshot, serverTimestamp, addDoc, arrayRemove, deleteField } from 'firebase/firestore';
const CFG = window.BBCFG, app = initializeApp(CFG.firebase), V = CFG.v;
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
const db = initializeFirestore(app, { localCache: memoryLocalCache(), experimentalAutoDetectLongPolling: true, ignoreUndefinedProperties: true });
if (CFG.emulator) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }
let me = null, admin = false, off = 0, nick = '';
const TS = t => t ? { s: t.seconds, ns: t.nanoseconds } : null, W = v => v === 'TS' ? serverTimestamp() : v === 'DEL' ? deleteField() : v,
  vals = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && v.t === 'TS' ? { ...v, t: serverTimestamp() } : W(v)])),
  // the whole match is one document: its card, and the numbered steps somebody still has to see
  M = d => { const m = d.data(), sig = {}; for (const k in m.sig || {}) sig[k] = { ...m.sig[k], t: TS(m.sig[k].t) }; return { ...m, id_: d.id, sig, upd: TS(m.upd), seed: TS(m.seed), L: Object.values(m.L || {}).map(e => ({ ...e, at: TS(e.at) })).sort((a, b) => a.n - b.n) }; },
  mref = m => doc(db, 'matches', m);
// a listener that the server closes (sign-in refreshed, line lost for long) is opened again. Only what the server has confirmed is passed on
const watch = (mk, cb) => { let stop = () => { }, dead = false, n = 0; const go = () => { stop = onSnapshot(mk(), { includeMetadataChanges: true }, s => { n = 0; if (!s.metadata.hasPendingWrites && !(s.metadata.fromCache && (s.docs ? !s.docs.length : !s.exists()))) cb(s); }, e => { console.warn('watch', e.code); if (!dead && n++ < 6) setTimeout(go, Math.min(60000, 1500 * 3 ** n)); }); }; go(); return () => { dead = true; stop(); }; };
const newer = v => { if (!(v > V)) return; try { if (sessionStorage.getItem('bb-v') === String(v)) return; sessionStorage.setItem('bb-v', v); } catch { return; } location.reload(); };
const rows = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
let sentAt = 0;
window.BBNET = {
  user: () => me && { uid: me.uid, name: me.displayName || me.email, nick }, get admin() { return admin; }, now: () => Date.now() + off, newer,
  // one write that either lands whole or not at all
  append(mid, L, seq, patch) { const o = {}; for (const e of L) o['L.' + e.n] = { n: e.n, by: e.by, t: e.t, z: e.z, v: V, ...(e.r ? { r: e.r } : {}), at: serverTimestamp() }; sentAt = Date.now(); return updateDoc(mref(mid), { ...vals(patch || {}), ...o, seq, upd: serverTimestamp() }); },
  watchMatch: (mid, cb) => watch(() => mref(mid), d => { if (!d.exists()) return; const m = M(d); for (const e of m.L) newer(e.v); const e = m.L.at(-1); if (sentAt && e && e.by === me.uid) { const x = e.at.s * 1000 - sentAt; off = Math.abs(x) < 3000 ? 0 : x; sentAt = 0; } cb(m); }),
  patch(mid, o, quiet) { const p = updateDoc(mref(mid), { ...vals(o), ...(quiet ? {} : { upd: serverTimestamp() }) }); return quiet ? p.catch(() => { }) : p; },
  async create(o) { const r = await addDoc(collection(db, 'matches'), { st: 'open', p: { h: me.uid, a: '' }, pl: [me.uid], act: o.inv ? [me.uid, o.inv] : [me.uid], nm: o.nm || {}, inv: o.inv || '', fr: o.fr || 0, ko: o.ko || 0, t: { h: o.t }, mini: { h: o.mini }, tv: { h: o.tv }, id: { h: o.id }, seq: 0, wait: '', upd: serverTimestamp() }); return r.id; },
  join: (mid, o) => runTransaction(db, async t => { const d = await t.get(mref(mid)), m = d.data(); if (!m || m.st !== 'open' || m.pl.length > 1) throw Error('taken'); t.update(mref(mid), { st: 'pre', pl: [m.pl[0], me.uid], act: [m.pl[0], me.uid], 'nm.a': o.nm || '', 'p.a': me.uid, 't.a': o.t, 'mini.a': o.mini, 'tv.a': o.tv, 'id.a': o.id, seed: serverTimestamp(), upd: serverTimestamp() }); }),
  // done with a match: the last one out clears it away
  gone(m) { if (!(m.act || []).includes(me.uid)) return; const p = m.act.length === 1 && m.pl.includes(me.uid) ? deleteDoc(mref(m.id_)) : updateDoc(mref(m.id_), { act: arrayRemove(me.uid) }); m.act = m.act.filter(u => u !== me.uid); p.catch(() => { }); },
  watchMine: cb => watch(() => query(collection(db, 'matches'), where('act', 'array-contains', me.uid)), s => cb(s.docs.map(M))),
  watchOpen: cb => watch(() => query(collection(db, 'matches'), where('st', '==', 'open'), where('inv', '==', '')), s => cb(s.docs.map(M))),
  people: async () => rows(await getDocs(collection(db, 'people'))), requests: async () => rows(await getDocs(collection(db, 'requests'))),
  watchGuests: cb => { let A = [], Q = []; const f = () => cb(A, Q); const a = watch(() => collection(db, 'allowed'), s => { A = rows(s); f(); }), b = watch(() => collection(db, 'requests'), s => { Q = rows(s); f(); }); return () => { a(); b(); }; },
  allow: async (mail, name) => { const id = mail.trim().toLowerCase(); await setDoc(doc(db, 'allowed', id), { name: name || '' }); await deleteDoc(doc(db, 'requests', id)).catch(() => { }); },
  deny: id => deleteDoc(doc(db, 'requests', id)), drop: id => deleteDoc(doc(db, 'allowed', id)), signOut: async () => { await box.save(); await signOut(auth); location.reload(); }
};
// teams, season and results of this account: one document, read once when the game opens, saved a few seconds after the last change
const box = { d: null, q: {}, t: 0, cb: null, at: 0,
  ref: () => doc(db, 'users', me.uid, 'data', 'all'),
  async load() { const s = await getDoc(box.ref()); box.at = Date.now(); if (s.exists()) box.d = s.data(); else { box.d = {}; const old = await getDocs(collection(db, 'users', me.uid, 'data')); for (const d of old.docs) if (d.id !== 'all' && d.data().j) box.set(d.id, d.data().j); } box.show(); },
  show() { const D = { ...box.d, ...box.q }; box.cb?.({ metadata: { fromCache: false }, docs: Object.entries(D).filter(([k]) => k.startsWith('t_')).map(([k, j]) => ({ id: k.slice(2), data: () => { try { return JSON.parse(j); } catch { return null; } } })) }); },
  set(id, j) { const k = 't_' + id; if ((box.q[k] ?? box.d?.[k]) === j) return; box.q[k] = j; clearTimeout(box.t); box.t = setTimeout(box.save, 6000); },
  async save() { clearTimeout(box.t); const q = box.q; if (!Object.keys(q).length) return; box.q = {}; box.d = { ...box.d, ...q }; try { await setDoc(box.ref(), q, { merge: true }); } catch (e) { box.q = { ...q, ...box.q }; } } };
window.claude = { use: async k => k === 'user' ? { id: async () => me.uid } : k === 'db' ? { doc: p => ({ set: async o => box.set(p.split('/')[3], JSON.stringify(o)) }), collection: () => ({ onSnapshot: cb => { box.cb = cb; box.load().catch(e => { console.warn('teams', e.code); setTimeout(() => box.load().catch(() => { }), 20000); }); } }) } : null };
document.addEventListener('visibilitychange', () => { if (!box.cb) return; if (document.hidden) box.save(); else if (Date.now() - box.at > 600000) box.load().catch(() => { }); });
addEventListener('pagehide', () => box.save());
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
  me = u; say('Opening', '', ''); const mail = (u.email || '').toLowerCase(), L = localStorage; let kept = null, d; try { kept = JSON.parse(L.getItem('ok:' + u.uid)); } catch { }
  const ok = (x, fresh) => { if (inside) return; inside = true; stopQ?.(); admin = !!x.admin; nick = (x.name || u.displayName || mail.split('@')[0]).split(' ')[0].slice(0, 20); if (fresh) { try { L.setItem('ok:' + u.uid, JSON.stringify({ admin, name: x.name || '', t: Date.now(), n: nick })); } catch { } if (kept?.n !== nick) setDoc(doc(db, 'people', u.uid), { name: nick }).catch(() => { }); } swap(u.uid); enter(); };
  // checked against the guest list once a day; the server checks every request anyway
  if (kept && Date.now() - kept.t < 864e5) return ok(kept);
  try { d = await Promise.race([getDoc(doc(db, 'allowed', mail)), new Promise((_, r) => setTimeout(() => r(Error('slow')), 9000))]); } catch (e) { if (kept && e.code !== 'permission-denied') return ok(kept); return say('', 'No connection. Reload to try again.', ''); }
  if (d.exists()) return ok(d.data(), 1); L.removeItem('ok:' + u.uid);
  setDoc(doc(db, 'requests', mail), { name: u.displayName || '', at: serverTimestamp() }).catch(() => { });
  say('Not on the guest list yet', mail + ' has asked to join. This page opens by itself once you are let in.', '');
  stopQ = watch(() => doc(db, 'allowed', mail), s => { if (s.exists()) ok(s.data(), 1); });
});
if (CFG.emulator) window.__signIn = (mail, name) => signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: mail, email: mail, email_verified: true, name })));
