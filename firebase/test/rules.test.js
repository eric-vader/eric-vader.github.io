import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds as ok, assertFails as no } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, query, where, serverTimestamp } from 'firebase/firestore';

let env;
const telegram = { firebase: { sign_in_provider: 'oidc.telegram' } }, email = { email: 'e@example.com', email_verified: true, firebase: { sign_in_provider: 'password' } }, google = { firebase: { sign_in_provider: 'google.com' } };
const as = (uid, token = telegram) => env.authenticatedContext(uid, token).firestore();
const sample = (uid, extra) => ({ uid, name: 'A', email: '', message: 'Hi', telegram: 'a_b', status: 'new', reply: '', created: serverTimestamp(), ...extra });
const create = (db, uid, extra, id = `${uid}_0`) => setDoc(doc(db, 'requests', id), sample(uid, extra));

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-site', firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') } }); });
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'admins', 'eric'), {}));
  await create(as('ann'), 'ann');
});

test('a student sees, lists and withdraws only their own', async () => {
  await ok(getDoc(doc(as('ann'), 'requests', 'ann_0')));
  await ok(getDocs(query(collection(as('ann'), 'requests'), where('uid', '==', 'ann'))));
  await no(getDoc(doc(as('bob'), 'requests', 'ann_0')));
  await no(getDocs(collection(as('bob'), 'requests')));
  await no(getDocs(query(collection(as('bob'), 'requests'), where('uid', '==', 'ann'))));
  await no(deleteDoc(doc(as('bob'), 'requests', 'ann_0')));
  await ok(deleteDoc(doc(as('ann'), 'requests', 'ann_0')));
});
test('nobody gets in without the right login', async () => {
  const out = env.unauthenticatedContext().firestore();
  await no(getDoc(doc(out, 'requests', 'ann_0')));
  await no(create(out, 'x'));
  await no(create(as('gus', google), 'gus'));
  await no(getDocs(collection(as('gus', google), 'requests')));
  await no(create(as('eve', { ...email, email_verified: false }), 'eve', { email: 'e@example.com' }));
  await no(create(as('eve', email), 'eve', { email: 'someone@example.com' }));
  await ok(create(as('eve', email), 'eve', { email: 'e@example.com' }));
});
test('a request can’t be forged or oversized', async () => {
  const bob = as('bob');
  await no(create(bob, 'ann', {}, 'bob_0'));
  await no(create(bob, 'bob', {}, 'ann_1'));
  await no(create(bob, 'bob', {}, 'bob_5'));
  await no(create(bob, 'bob', { status: 'accepted' }));
  await no(create(bob, 'bob', { reply: 'yes' }));
  await no(create(bob, 'bob', { extra: 1 }));
  await no(create(bob, 'bob', { message: 'x'.repeat(3001) }));
  await no(create(bob, 'bob', { message: '' }));
  await no(create(bob, 'bob', { email: 'e@example.com' }));
  await no(create(bob, 'bob', { telegram: 'a/../b' }));
  await no(create(bob, 'bob', { created: new Date(0) }));
  await ok(create(bob, 'bob', {}, 'bob_4'));
});
test('a student can’t answer their own request or become Eric', async () => {
  await no(updateDoc(doc(as('ann'), 'requests', 'ann_0'), { status: 'accepted' }));
  await no(setDoc(doc(as('ann'), 'admins', 'ann'), {}));
  await no(getDoc(doc(as('ann'), 'admins', 'eric')));
});
test('Eric reads everything, and changes only the answer', async () => {
  const eric = as('eric', google), r = doc(eric, 'requests', 'ann_0');
  await ok(getDocs(collection(eric, 'requests')));
  await ok(updateDoc(r, { status: 'accepted', reply: 'Happy to.' }));
  await no(updateDoc(r, { message: 'changed' }));
  await no(updateDoc(r, { status: 'whatever' }));
  await no(create(eric, 'eric'));
  await ok(deleteDoc(r));
});
