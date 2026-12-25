// Talks to Firebase. What each person may read or change is decided by
// firebase/firestore.rules, not by this file.
import * as fb from '../vendor/firebase-13.5.1.js';

export const config = JSON.parse(document.getElementById('firebase-config')?.textContent || 'null');
export const STATUS = { new: 'Received', accepted: 'Accepted', declined: 'Declined', done: 'Submitted' };
const MAX = 5;  // requests one student can have at a time; the rules enforce it

const app = config && fb.initializeApp(config);
const auth = app && fb.getAuth(app), db = app && fb.getFirestore(app);
if (config?.emulator) {
  fb.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  fb.connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

export const onUser = f => fb.onAuthStateChanged(auth, f);
export const logOut = () => fb.signOut(auth);
export const logInWithGoogle = () => fb.signInWithPopup(auth, new fb.GoogleAuthProvider());
// 'password' is what Firebase calls an email login, with a link or without.
export const isStudent = user => user.providerData.some(p => p.providerId === config.provider || (p.providerId === 'password' && user.emailVerified));

// Firebase checks Telegram's signature on the token, and that it was made for
// this login: the token must carry the hash of the nonce.
export async function logInWithTelegram(idToken, rawNonce) {
  const provider = new fb.OAuthProvider(config.provider);
  await fb.signInWithCredential(auth, provider.credential({ idToken, rawNonce }));
}

// Firebase emails the link, and the link brings the student back to `url`.
export const emailLink = (email, url) => fb.sendSignInLinkToEmail(auth, email, { url, handleCodeInApp: true });
export const isEmailLink = url => fb.isSignInWithEmailLink(auth, url);
export const logInWithLink = (email, url) => fb.signInWithEmailLink(auth, email, url);

const read = snap => snap.docs.map(d => ({ id: d.id, ...d.data() }));
const requests = () => fb.collection(db, 'requests');

export const mine = async user => read(await fb.getDocs(fb.query(requests(), fb.where('uid', '==', user.uid))));
export const all = async () => read(await fb.getDocs(requests()));
export const remove = id => fb.deleteDoc(fb.doc(db, 'requests', id));
export const answer = (id, status, reply) => fb.updateDoc(fb.doc(db, 'requests', id), { status, reply });

export async function send(user, { message, telegram }) {
  const taken = new Set((await mine(user)).map(r => r.id));
  const id = Array.from({ length: MAX }, (_, i) => `${user.uid}_${i}`).find(x => !taken.has(x));
  if (!id) throw Object.assign(new Error('full'), { code: 'full' });
  await fb.setDoc(fb.doc(db, 'requests', id), { uid: user.uid, name: user.displayName || '', email: user.email || '', message, telegram, status: 'new', reply: '', created: fb.serverTimestamp() });
}

// Builds page elements. Text always goes in as text, never as HTML.
export function el(tag, props = {}, ...children) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
}
export const day = stamp => stamp.toDate().toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' });
